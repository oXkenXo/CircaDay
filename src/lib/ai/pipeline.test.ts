import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCheckRateLimit,
  mockCheckDailyCap,
  mockLogAi,
  mockGetAppConfig,
  mockGenerateContent,
} = vi.hoisted(() => ({
  mockCheckRateLimit: vi.fn(),
  mockCheckDailyCap: vi.fn(),
  mockLogAi: vi.fn(),
  mockGetAppConfig: vi.fn(),
  mockGenerateContent: vi.fn(),
}));

vi.mock("@/lib/server/rateLimit", () => ({
  checkRateLimit: mockCheckRateLimit,
  checkDailyCap: mockCheckDailyCap,
}));

vi.mock("@/lib/server/log", () => ({
  logAi: mockLogAi,
}));

vi.mock("@/lib/server/config", () => ({
  getAppConfig: mockGetAppConfig,
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: {
      generateContent: mockGenerateContent,
    },
  })),
}));

import { fallbackInsight } from "@/lib/ai/fallback/insight";
import { fallbackSchedule } from "@/lib/ai/fallback/schedule";
import { callGemini } from "@/lib/ai/gemini";
import { runAiEndpoint } from "@/lib/ai/pipeline";
import { buildInsightPrompt, buildSchedulePrompt } from "@/lib/ai/prompts";
import {
  AI_INSIGHT_RESPONSE_SCHEMA,
  AI_SCHEDULE_RESPONSE_SCHEMA,
  aiInsightInputSchema,
  aiInsightOutputSchema,
  aiScheduleInputSchema,
  aiScheduleOutputSchema,
} from "@/lib/ai/schemas";
import { validateScheduleOutput } from "@/lib/ai/validate";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import { resetServerEnvCache } from "@/lib/server/env";

const BASE_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "service-role",
  IP_HASH_SALT: "test-salt",
};

const VALID_SCHEDULE_BODY = {
  energyProfile: {
    wakeHour: 7,
    bedHour: 23,
    curve: Array.from({ length: 25 }, (_, i) => Math.max(15, 85 - i * 3)),
    peakHours: [7, 8, 9, 10],
    criticalHours: [21, 22],
  },
  tasks: [
    { id: "t1", title: "Susun laporan akhir", load: "heavy" as const },
    { id: "t2", title: "Balas email tim", load: "light" as const },
  ],
};

const VALID_INSIGHT_BODY = {
  zone: "Kritis" as const,
  metrics: {
    sleepHours: 5,
    targetSleepHours: 8,
    screenHours: 10,
    caffeineAtBed: 66,
    caffeineCutoff: 19,
    sleepReadiness: 70,
    avgEnergy: 35,
    energyAtBed: 4.3,
    heavyTaskCount: 2,
    factorTotals: { dasar: 40, layar: 15, tugas: 19, bising: 4.5, lelah: 5.1 },
  },
  journalText: "RAHASIA_JURNAL_TIDAK_BOLEH_MASUK_LOG",
};

function makeReq(body: unknown): Request {
  return new Request("http://localhost/api/ai/schedule", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.5",
    },
    body: JSON.stringify(body),
  });
}

describe("runAiEndpoint() + callGemini() (F5 & F7)", () => {
  beforeEach(() => {
    resetServerEnvCache();
    Object.assign(process.env, BASE_ENV, {
      GEMINI_API_KEY: "test-gemini-key",
      GEMINI_MODEL: "gemini-2.5-flash",
    });

    mockCheckRateLimit.mockReset();
    mockCheckDailyCap.mockReset();
    mockLogAi.mockReset();
    mockGetAppConfig.mockReset();
    mockGenerateContent.mockReset();

    mockCheckRateLimit.mockResolvedValue({
      allowed: true,
      count: 0,
      limit: 10,
      retryAfterSec: 60,
    });
    mockCheckDailyCap.mockResolvedValue({
      allowed: true,
      count: 0,
      limit: 500,
    });
    mockGetAppConfig.mockResolvedValue({
      engine_constants: DEFAULT_CONSTANTS,
      ai_rate_limit_per_min: 10,
      ai_daily_cap: 500,
      ai_timeout_ms: 200,
    });
    mockLogAi.mockResolvedValue(undefined);
  });

  afterEach(() => {
    resetServerEnvCache();
  });

  it("sukses memanggil Gemini dan membalas 200 source=ai serta log SUCCESS", async () => {
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        scheduledTasks: [
          { id: "t1", hour: 8, reason: "Energi puncak pagi hari" },
          { id: "t2", hour: 11, reason: "Tugas ringan setelah fokus utama" },
        ],
        deferredTasks: [],
        note: "Jaga jeda istirahat siang.",
      }),
    });

    const res = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });

    expect(res.status).toBe(200);
    const json = (await res.json()) as { source: string; scheduledTasks: unknown[] };
    expect(json.source).toBe("ai");
    expect(json.scheduledTasks).toHaveLength(2);
    expect(mockLogAi).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ai.schedule",
        status: "SUCCESS",
        metadata: expect.objectContaining({
          reason: null,
          model: "gemini-2.5-flash",
        }),
      }),
    );

    // Pastikan systemInstruction terpisah dari DATA_PENGGUNA
    const callArgs = mockGenerateContent.mock.calls[0][0];
    expect(callArgs.contents).toContain("DATA_PENGGUNA");
    expect(callArgs.config.systemInstruction).not.toContain("Susun laporan akhir");
  });

  it("fallback NO_API_KEY saat GEMINI_API_KEY kosong tanpa memanggil Gemini", async () => {
    process.env.GEMINI_API_KEY = "";
    resetServerEnvCache();

    const res = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });

    expect(res.status).toBe(200);
    const json = (await res.json()) as { source: string };
    expect(json.source).toBe("fallback");
    expect(mockGenerateContent).not.toHaveBeenCalled();
    expect(mockLogAi).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "FALLBACK_LOCAL",
        metadata: expect.objectContaining({ reason: "NO_API_KEY" }),
      }),
    );
  });

  it("fallback DAILY_CAP saat batas harian global tercapai (bukan 429)", async () => {
    mockCheckDailyCap.mockResolvedValue({ allowed: false, count: 500, limit: 500 });

    const res = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });

    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("fallback");
    expect(mockGenerateContent).not.toHaveBeenCalled();
    expect(mockLogAi).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "FALLBACK_LOCAL",
        metadata: expect.objectContaining({ reason: "DAILY_CAP" }),
      }),
    );
  });

  it("fallback TIMEOUT saat Gemini melewati ai_timeout_ms", async () => {
    mockGetAppConfig.mockResolvedValue({
      engine_constants: DEFAULT_CONSTANTS,
      ai_rate_limit_per_min: 10,
      ai_daily_cap: 500,
      ai_timeout_ms: 25,
    });
    mockGenerateContent.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ text: "{}" }), 200)),
    );

    const res = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });

    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("fallback");
    expect(mockLogAi).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "FALLBACK_LOCAL",
        metadata: expect.objectContaining({ reason: "TIMEOUT" }),
      }),
    );
  });

  it("fallback QUOTA saat Gemini membalas 429 / RESOURCE_EXHAUSTED", async () => {
    const quotaErr = Object.assign(new Error("RESOURCE_EXHAUSTED"), { status: 429 });
    mockGenerateContent.mockRejectedValue(quotaErr);

    const res = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });

    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("fallback");
    expect(mockLogAi).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "FALLBACK_LOCAL",
        metadata: expect.objectContaining({ reason: "QUOTA" }),
      }),
    );
  });

  it("fallback INVALID_OUTPUT saat output Gemini rusak atau melanggar validateLogic (heavy di Kritis)", async () => {
    // 1. JSON rusak
    mockGenerateContent.mockResolvedValueOnce({ text: "{bukan-json" });
    const res1 = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });
    expect(res1.status).toBe(200);
    expect(((await res1.json()) as { source: string }).source).toBe("fallback");
    expect(mockLogAi).toHaveBeenLastCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          reason: "INVALID_OUTPUT",
          rule: "INVALID_JSON",
        }),
      }),
    );

    // 2. Melanggar validateLogic: tugas heavy ditempatkan di criticalHours (21)
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        scheduledTasks: [
          { id: "t1", hour: 21, reason: "Ditaruh di jam kritis" },
          { id: "t2", hour: 10, reason: "Ringan" },
        ],
        deferredTasks: [],
      }),
    });
    const res2 = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });
    expect(res2.status).toBe(200);
    expect(((await res2.json()) as { source: string }).source).toBe("fallback");
    expect(mockLogAi).toHaveBeenLastCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          reason: "INVALID_OUTPUT",
          rule: "HEAVY_IN_CRITICAL_HOUR",
        }),
      }),
    );
  });

  it("membalas 429 RATE_LIMITED + Retry-After: 60 saat rate limit terlampaui", async () => {
    mockCheckRateLimit.mockResolvedValue({
      allowed: false,
      count: 10,
      limit: 10,
      retryAfterSec: 60,
    });

    const res = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq(VALID_SCHEDULE_BODY),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      validateLogic: validateScheduleOutput,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
    expect(await res.json()).toEqual({
      error: {
        code: "RATE_LIMITED",
        message: "Terlalu banyak permintaan. Coba lagi sebentar.",
      },
    });
    expect(mockLogAi).toHaveBeenCalledWith(
      expect.objectContaining({ status: "RATE_LIMITED" }),
    );
  });

  it("membalas 400 VALIDATION_ERROR untuk input tidak valid dan tidak mencatat journalText di log", async () => {
    const badRes = await runAiEndpoint({
      action: "ai.schedule",
      req: makeReq({ ...VALID_SCHEDULE_BODY, tasks: [] }),
      inputSchema: aiScheduleInputSchema,
      outputSchema: aiScheduleOutputSchema,
      buildPrompt: buildSchedulePrompt,
      responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
      callAi: callGemini,
      fallback: (inp) => fallbackSchedule(inp),
    });
    expect(badRes.status).toBe(400);
    expect(mockGenerateContent).not.toHaveBeenCalled();

    // Uji insight: journalText tidak pernah masuk metadata log
    process.env.GEMINI_API_KEY = "";
    resetServerEnvCache();
    const insightRes = await runAiEndpoint({
      action: "ai.insight",
      req: makeReq(VALID_INSIGHT_BODY),
      inputSchema: aiInsightInputSchema,
      outputSchema: aiInsightOutputSchema,
      buildPrompt: buildInsightPrompt,
      responseSchema: AI_INSIGHT_RESPONSE_SCHEMA,
      callAi: callGemini,
      fallback: (inp) => fallbackInsight(inp),
      buildMetadata: (inp) => ({
        zone: inp.zone,
        journal_included: Boolean(inp.journalText),
        journal_len: inp.journalText?.length ?? 0,
      }),
    });
    expect(insightRes.status).toBe(200);
    const loggedCall = mockLogAi.mock.calls.at(-1)?.[0];
    expect(JSON.stringify(loggedCall)).not.toContain("RAHASIA_JURNAL");
    expect(loggedCall.metadata.journal_len).toBe(VALID_INSIGHT_BODY.journalText.length);
  });

  it("beralih ke fallback jika output Gemini valid secara skema namun mengandung klaim medis", async () => {
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        headline: "Perbaiki jam tidur malam",
        recommendation:
          "Kamu mengalami insomnia, coba minum melatonin sebelum tidur agar cepat pulih.",
        suggestedAction: "screen_off",
      }),
    });

    const res = await runAiEndpoint({
      action: "ai.insight",
      req: makeReq(VALID_INSIGHT_BODY),
      inputSchema: aiInsightInputSchema,
      outputSchema: aiInsightOutputSchema,
      buildPrompt: buildInsightPrompt,
      responseSchema: AI_INSIGHT_RESPONSE_SCHEMA,
      callAi: callGemini,
      fallback: (inp) => fallbackInsight(inp),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { source: string; recommendation: string };
    expect(body.source).toBe("fallback");
    expect(body.recommendation).not.toMatch(/melatonin|insomnia/i);
    expect(mockLogAi).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: "ai.insight",
        status: "FALLBACK_LOCAL",
        metadata: expect.objectContaining({
          reason: "INVALID_OUTPUT",
          rule: "MEDICAL_CLAIM_DETECTED",
        }),
      }),
    );
  });
});
