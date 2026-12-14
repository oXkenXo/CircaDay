import {
  fallbackInsight,
  type EnergyTipTemplate,
} from "@/lib/ai/fallback/insight";
import { fallbackSchedule } from "@/lib/ai/fallback/schedule";
import { fallbackWeeklyPattern } from "@/lib/ai/fallback/weeklyPattern";
import type {
  AiInsightInput,
  AiInsightOutput,
  AiScheduleInput,
  AiScheduleOutput,
  AiWeeklyPatternInput,
  AiWeeklyPatternOutput,
} from "@/lib/ai/schemas";
import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  withConstants,
} from "@/lib/engine/engine";

export type AiSource = "ai" | "fallback";

export type AiClientResponse<T> =
  | { ok: true; source: AiSource; data: T; cached?: boolean }
  | { ok: false; rateLimited: true; retryAfterSec: number; message: string };

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 menit (FRONTEND.md 11)
const CLIENT_TIMEOUT_MS = 8000;

interface CacheEnvelope<T> {
  source: AiSource;
  data: T;
  expiresAt: number;
}

/** Hash deterministik ringan (FNV-1a 32-bit) untuk kunci cache sessionStorage. */
export function hashRequestPayload(prefix: string, payload: unknown): string {
  const str = JSON.stringify(payload);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `circaday:ai:${prefix}:${(h >>> 0).toString(16)}`;
}

function readCache<T>(key: string): CacheEnvelope<T> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.expiresAt !== "number") return null;
    if (Date.now() > parsed.expiresAt) {
      window.sessionStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, source: AiSource, data: T): void {
  if (typeof window === "undefined") return;
  try {
    const envelope: CacheEnvelope<T> = {
      source,
      data,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
    window.sessionStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Abaikan jika storage penuh / mode privat terbatas
  }
}

async function postAiWithFallback<I, O>(opts: {
  endpoint: string;
  cachePrefix: string;
  payload: I;
  bypassCache?: boolean;
  localFallback: (input: I) => O;
}): Promise<AiClientResponse<O>> {
  const cacheKey = hashRequestPayload(opts.cachePrefix, opts.payload);
  if (!opts.bypassCache) {
    const hit = readCache<O>(cacheKey);
    if (hit) {
      return { ok: true, source: hit.source, data: hit.data, cached: true };
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    const res = await fetch(opts.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(opts.payload),
      signal: controller.signal,
    });

    if (res.status === 429) {
      const retry = Number(res.headers.get("Retry-After") ?? "60");
      return {
        ok: false,
        rateLimited: true,
        retryAfterSec: Number.isFinite(retry) && retry > 0 ? retry : 60,
        message: "Terlalu banyak permintaan. Coba lagi sebentar lagi.",
      };
    }

    if (!res.ok) {
      const fb = opts.localFallback(opts.payload);
      return { ok: true, source: "fallback", data: fb };
    }

    const json = (await res.json()) as { source?: AiSource } & O;
    const source: AiSource = json.source === "ai" ? "ai" : "fallback";
    const { source: _ignored, ...rest } = json as { source?: AiSource } & Record<string, unknown>;
    void _ignored;
    const data = rest as O;
    writeCache(cacheKey, source, data);
    return { ok: true, source, data };
  } catch {
    // Jaringan offline atau timeout sisi klien -> jalankan fallback lokal murni
    const fb = opts.localFallback(opts.payload);
    return { ok: true, source: "fallback", data: fb };
  } finally {
    clearTimeout(timer);
  }
}

export async function requestAiSchedule(
  payload: AiScheduleInput,
  constants?: Partial<EngineConstants>,
  bypassCache = false,
): Promise<AiClientResponse<AiScheduleOutput>> {
  return postAiWithFallback({
    endpoint: "/api/ai/schedule",
    cachePrefix: "schedule",
    payload,
    bypassCache,
    localFallback: (inp) =>
      fallbackSchedule(inp, withConstants(constants ?? DEFAULT_CONSTANTS)),
  });
}

export async function requestAiInsight(
  payload: AiInsightInput,
  tips?: EnergyTipTemplate[],
  bypassCache = false,
): Promise<AiClientResponse<AiInsightOutput>> {
  return postAiWithFallback({
    endpoint: "/api/ai/insight",
    cachePrefix: "insight",
    payload,
    bypassCache,
    localFallback: (inp) => fallbackInsight(inp, tips),
  });
}

export async function requestAiWeeklyPattern(
  payload: AiWeeklyPatternInput,
  bypassCache = false,
): Promise<AiClientResponse<AiWeeklyPatternOutput>> {
  return postAiWithFallback({
    endpoint: "/api/ai/weekly-pattern",
    cachePrefix: "weekly",
    payload,
    bypassCache,
    localFallback: (inp) => fallbackWeeklyPattern(inp),
  });
}
