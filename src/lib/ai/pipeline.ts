import "server-only";
import type { ZodType } from "zod";
import { getAppConfig } from "@/lib/server/config";
import { hasGeminiConfig } from "@/lib/server/env";
import {
  ApiError,
  apiError,
  readJsonBody,
  validationErrorFromZod,
} from "@/lib/server/errors";
import { getClientIpHash } from "@/lib/server/ip";
import { validateNoMedicalClaim } from "@/lib/ai/validate";
import { logAi, type LogMetadata } from "@/lib/server/log";
import { checkDailyCap, checkRateLimit } from "@/lib/server/rateLimit";

export type AiAction = "ai.schedule" | "ai.insight" | "ai.weekly_pattern";

export type FallbackReason =
  | "NO_API_KEY"
  | "DAILY_CAP"
  | "TIMEOUT"
  | "QUOTA"
  | "UPSTREAM_ERROR"
  | "INVALID_OUTPUT";

export interface AiPrompt {
  system: string;
  data: unknown;
}

export type AiCallResult =
  | { ok: true; rawText: string; model: string }
  | {
      ok: false;
      reason: "TIMEOUT" | "QUOTA" | "UPSTREAM_ERROR";
      model?: string;
    };

export type AiCaller = (
  prompt: AiPrompt,
  responseSchema: Record<string, unknown>,
  timeoutMs: number,
) => Promise<AiCallResult>;

export interface RunAiEndpointOptions<I, O extends Record<string, unknown>> {
  action: AiAction;
  req: Request;
  inputSchema: ZodType<I>;
  outputSchema: ZodType<O>;
  buildPrompt: (input: I) => AiPrompt;
  responseSchema: Record<string, unknown>;
  validateLogic?: (input: I, output: O) => string | null;
  fallback: (input: I) => O | Promise<O>;
  buildMetadata?: (input: I, output: O) => LogMetadata;
  /** Disuntikkan untuk F7 (callGemini) atau mock saat pengujian. */
  callAi?: AiCaller;
}

/**
 * Pipeline Hybrid AI terpadu (PRD 8.1 & BACKEND.md 8):
 * 1. Rate limit per IP (429 jika lewat)
 * 2. Validasi input Zod (400 jika gagal)
 * 3. Cek daily cap + API key -> panggil Gemini (timeout dari app_config)
 * 4. Validasi output Zod + validateLogic
 * 5. Gagal di langkah 3/4 -> fallback lokal (tidak pernah 5xx)
 * 6. Catat ke system_logs tanpa teks bebas -> 200 { source, ...output }
 */
export async function runAiEndpoint<I, O extends Record<string, unknown>>(
  opts: RunAiEndpointOptions<I, O>,
): Promise<Response> {
  const startedAt = Date.now();

  let ipHash = "unknown";
  try {
    ipHash = getClientIpHash(opts.req);
  } catch {
    ipHash = "unknown";
  }

  // 1. Cek rate limit per IP per menit
  const rateLimit = await checkRateLimit(ipHash, { category: "ai" });
  if (!rateLimit.allowed) {
    await logAi({
      action: opts.action,
      status: "RATE_LIMITED",
      level: "WARN",
      latency_ms: Date.now() - startedAt,
      ip_hash: ipHash,
      metadata: {
        limit: rateLimit.limit,
        count: rateLimit.count,
      },
    });
    return apiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan. Coba lagi sebentar.",
      { headers: { "Retry-After": String(rateLimit.retryAfterSec) } },
    );
  }

  // 2. Baca & validasi input dengan Zod (400 jika gagal, tanpa memanggil AI)
  let rawBody: unknown;
  try {
    rawBody = await readJsonBody(opts.req);
  } catch (err) {
    if (err instanceof ApiError) {
      return apiError(err.status, err.code, err.message, {
        details: err.details,
        headers: err.headers,
      });
    }
    return apiError(400, "VALIDATION_ERROR", "Format JSON tidak valid.");
  }

  const parsedInput = opts.inputSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    const valErr = validationErrorFromZod(parsedInput.error);
    return apiError(valErr.status, valErr.code, valErr.message, {
      details: valErr.details,
    });
  }

  const input = parsedInput.data;

  // 3–5. Cek konfigurasi & daily cap -> panggil AI -> validasi output -> fallback lokal
  const config = await getAppConfig();
  let source: "ai" | "fallback" = "fallback";
  let reason: FallbackReason | null = null;
  let invalidRule: string | null = null;
  let usedModel: string | null = null;
  let output: O | null = null;

  let hasKey = false;
  try {
    hasKey = hasGeminiConfig();
  } catch {
    hasKey = false;
  }

  if (!opts.callAi || !hasKey) {
    reason = "NO_API_KEY";
  } else {
    const dailyCap = await checkDailyCap({ dailyCap: config.ai_daily_cap });
    if (!dailyCap.allowed) {
      reason = "DAILY_CAP";
    } else {
      try {
        const prompt = opts.buildPrompt(input);
        const aiRes = await opts.callAi(
          prompt,
          opts.responseSchema,
          config.ai_timeout_ms,
        );
        usedModel = aiRes.model ?? null;

        if (!aiRes.ok) {
          reason = aiRes.reason;
        } else {
          let parsedJson: unknown;
          try {
            parsedJson = JSON.parse(aiRes.rawText);
          } catch {
            reason = "INVALID_OUTPUT";
            invalidRule = "INVALID_JSON";
          }

          if (reason === null) {
            const parsedOut = opts.outputSchema.safeParse(parsedJson);
            if (!parsedOut.success) {
              reason = "INVALID_OUTPUT";
              invalidRule = "SCHEMA_MISMATCH";
            } else {
              const medicalErr = validateNoMedicalClaim(parsedOut.data);
              const logicErr =
                medicalErr ??
                (opts.validateLogic
                  ? opts.validateLogic(input, parsedOut.data)
                  : null);
              if (logicErr) {
                reason = "INVALID_OUTPUT";
                invalidRule = logicErr;
              } else {
                source = "ai";
                output = parsedOut.data;
              }
            }
          }
        }
      } catch {
        reason = "UPSTREAM_ERROR";
      }
    }
  }

  if (!output) {
    output = await opts.fallback(input);
  }

  // 6. Catat telemetri ke system_logs tanpa teks bebas
  const extraMeta = opts.buildMetadata ? opts.buildMetadata(input, output) : {};
  const metadata: LogMetadata = {
    reason,
    ...(invalidRule ? { rule: invalidRule } : {}),
    ...(usedModel ? { model: usedModel } : {}),
    ...extraMeta,
  };

  await logAi({
    action: opts.action,
    status: source === "ai" ? "SUCCESS" : "FALLBACK_LOCAL",
    level: source === "ai" ? "INFO" : "WARN",
    latency_ms: Date.now() - startedAt,
    ip_hash: ipHash,
    metadata,
  });

  return Response.json(
    {
      source,
      ...output,
    },
    { status: 200 },
  );
}
