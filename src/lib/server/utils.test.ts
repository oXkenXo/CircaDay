import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const mockFrom = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: mockFrom,
  }),
}));

import { DEFAULT_APP_CONFIG, getAppConfig, invalidateAppConfigCache } from "./config";
import {
  ApiError,
  apiError,
  handleApiError,
  readJsonBody,
  validationErrorFromZod,
} from "./errors";
import { getClientIp, hashIp } from "./ip";
import { logAi, sanitizeLogMetadata } from "./log";
import { checkDailyCap, checkRateLimit, startOfTodayWibIso } from "./rateLimit";

describe("ip.ts", () => {
  it("mengambil IP pertama dari x-forwarded-for, lalu x-real-ip, lalu unknown", () => {
    const reqXff = new Request("http://localhost/api/test", {
      headers: { "x-forwarded-for": " 203.0.113.10 , 10.0.0.1 " },
    });
    expect(getClientIp(reqXff)).toBe("203.0.113.10");

    const reqReal = new Request("http://localhost/api/test", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(getClientIp(reqReal)).toBe("198.51.100.7");

    const reqNone = new Request("http://localhost/api/test");
    expect(getClientIp(reqNone)).toBe("unknown");
  });

  it("hashIp deterministik dengan salt sama dan menghasilkan hex SHA-256 64 karakter", () => {
    const h1 = hashIp("203.0.113.10", "salt-a");
    const h2 = hashIp("203.0.113.10", "salt-a");
    const h3 = hashIp("203.0.113.10", "salt-b");
    const h4 = hashIp("203.0.113.11", "salt-a");

    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).not.toBe(h3);
    expect(h1).not.toBe(h4);
  });
});

describe("errors.ts", () => {
  it("apiError mengembalikan format seragam sesuai BACKEND.md 6", async () => {
    const res = apiError(429, "RATE_LIMITED", "Terlalu banyak permintaan.", {
      headers: { "Retry-After": "60" },
    });
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
    expect(await res.json()).toEqual({
      error: {
        code: "RATE_LIMITED",
        message: "Terlalu banyak permintaan.",
      },
    });
  });

  it("validationErrorFromZod memetakan issue Zod ke 400 VALIDATION_ERROR", () => {
    const schema = z.object({
      sleepHours: z.number().min(3, "Minimal 3 jam"),
    });
    const parsed = schema.safeParse({ sleepHours: 2 });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const err = validationErrorFromZod(parsed.error);
      expect(err.status).toBe(400);
      expect(err.code).toBe("VALIDATION_ERROR");
      expect(err.details).toEqual([{ path: "sleepHours", message: "Minimal 3 jam" }]);
    }
  });

  it("readJsonBody menolak body > 100 KB dan JSON rusak", async () => {
    const bigPayload = JSON.stringify({ data: "a".repeat(105 * 1024) });
    const reqBig = new Request("http://localhost/api/test", {
      method: "POST",
      body: bigPayload,
    });
    await expect(readJsonBody(reqBig)).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    const reqBad = new Request("http://localhost/api/test", {
      method: "POST",
      body: "{tidak-valid",
    });
    await expect(readJsonBody(reqBad)).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    const reqOk = new Request("http://localhost/api/test", {
      method: "POST",
      body: JSON.stringify({ ok: true }),
    });
    await expect(readJsonBody(reqOk)).resolves.toEqual({ ok: true });
  });

  it("handleApiError tidak pernah membocorkan pesan error mentah ke klien", async () => {
    mockFrom.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ error: null }),
    });

    const res = await handleApiError(new Error("supabase password secret detail"), {
      action: "api.test",
    });
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("INTERNAL");
    expect(body.error.message).not.toContain("supabase");
    expect(body.error.message).not.toContain("secret");

    const apiRes = await handleApiError(
      new ApiError(403, "READ_ONLY", "Akun juri hanya dapat membaca."),
    );
    expect(apiRes.status).toBe(403);
    expect(await apiRes.json()).toEqual({
      error: { code: "READ_ONLY", message: "Akun juri hanya dapat membaca." },
    });
  });
});

describe("log.ts", () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it("sanitizeLogMetadata membuang kunci teks bebas / PII terlarang", () => {
    const clean = sanitizeLogMetadata({
      reason: "TIMEOUT",
      task_count: 5,
      journal_len: 120,
      title: "Rahasia",
      journalText: "Curhatan pribadi",
      email: "user@example.com",
      ip: "1.2.3.4",
      prompt: "system prompt",
    });
    expect(clean).toEqual({
      reason: "TIMEOUT",
      task_count: 5,
      journal_len: 120,
    });
  });

  it("logAi tidak melempar exception walau insert DB gagal", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFrom.mockReturnValue({
      insert: vi.fn().mockRejectedValue(new Error("db down")),
    });

    await expect(
      logAi({
        action: "ai.insight",
        status: "FALLBACK_LOCAL",
        latency_ms: 12,
        ip_hash: "abc",
        metadata: { reason: "NO_API_KEY" },
      }),
    ).resolves.toBeUndefined();

    errSpy.mockRestore();
  });
});

describe("config.ts", () => {
  beforeEach(() => {
    invalidateAppConfigCache();
    mockFrom.mockReset();
  });

  it("membaca app_config dan meng-cache hasilnya selama TTL", async () => {
    const select = vi.fn().mockResolvedValue({
      data: [
        { key: "ai_rate_limit_per_min", value: 15 },
        { key: "ai_daily_cap", value: 300 },
        { key: "ai_timeout_ms", value: 4000 },
      ],
      error: null,
    });
    mockFrom.mockReturnValue({ select });

    const first = await getAppConfig();
    const second = await getAppConfig();

    expect(first.ai_rate_limit_per_min).toBe(15);
    expect(first.ai_daily_cap).toBe(300);
    expect(first.ai_timeout_ms).toBe(4000);
    expect(second).toBe(first);
    expect(select).toHaveBeenCalledTimes(1);
  });

  it("kembali ke DEFAULT_APP_CONFIG saat DB error", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFrom.mockReturnValue({
      select: vi.fn().mockResolvedValue({ data: null, error: { code: "500" } }),
    });

    const cfg = await getAppConfig();
    expect(cfg.ai_rate_limit_per_min).toBe(DEFAULT_APP_CONFIG.ai_rate_limit_per_min);
    expect(cfg.ai_daily_cap).toBe(DEFAULT_APP_CONFIG.ai_daily_cap);
    expect(cfg.ai_timeout_ms).toBe(DEFAULT_APP_CONFIG.ai_timeout_ms);
    errSpy.mockRestore();
  });
});

describe("rateLimit.ts", () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it("startOfTodayWibIso menghitung awal hari WIB (UTC+7) dengan tepat", () => {
    // 2026-12-14 23:59:59 WIB = 2026-12-14T16:59:59Z -> awal hari 14 Des WIB = 13 Des 17:00Z
    expect(startOfTodayWibIso(new Date("2026-12-14T16:59:59.000Z"))).toBe(
      "2026-12-13T17:00:00.000Z",
    );
    // 2026-12-15 00:00:00 WIB = 2026-12-14T17:00:00Z -> awal hari 15 Des WIB = 14 Des 17:00Z
    expect(startOfTodayWibIso(new Date("2026-12-14T17:00:00.000Z"))).toBe(
      "2026-12-14T17:00:00.000Z",
    );
  });

  it("checkRateLimit mengizinkan sampai batas dan menolak permintaan ke-11", async () => {
    const mockChain = (count: number) => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            gt: vi.fn().mockResolvedValue({ count, error: null }),
          }),
        }),
      }),
    });

    mockFrom.mockReturnValueOnce(mockChain(9));
    const ok = await checkRateLimit("hash-ip", { limitPerMin: 10 });
    expect(ok.allowed).toBe(true);
    expect(ok.count).toBe(9);

    mockFrom.mockReturnValueOnce(mockChain(10));
    const blocked = await checkRateLimit("hash-ip", { limitPerMin: 10 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
  });

  it("checkDailyCap mendeteksi saat batas harian global tercapai", async () => {
    const mockChain = (count: number) => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            gte: vi.fn().mockResolvedValue({ count, error: null }),
          }),
        }),
      }),
    });

    mockFrom.mockReturnValueOnce(mockChain(499));
    expect((await checkDailyCap({ dailyCap: 500 })).allowed).toBe(true);

    mockFrom.mockReturnValueOnce(mockChain(500));
    expect((await checkDailyCap({ dailyCap: 500 })).allowed).toBe(false);
  });
});
