import "server-only";
import { DEFAULT_CONSTANTS, type EngineConstants } from "@/lib/engine/engine";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AppConfig {
  engine_constants: Partial<EngineConstants>;
  ai_rate_limit_per_min: number;
  ai_daily_cap: number;
  ai_timeout_ms: number;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  engine_constants: { ...DEFAULT_CONSTANTS },
  ai_rate_limit_per_min: 10,
  ai_daily_cap: 500,
  ai_timeout_ms: 12000,
};

const CACHE_TTL_MS = 60_000;

let cachedConfig: { value: AppConfig; expiresAt: number } | null = null;

function parsePositiveNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export async function getAppConfig(opts?: {
  forceRefresh?: boolean;
}): Promise<AppConfig> {
  const now = Date.now();
  if (!opts?.forceRefresh && cachedConfig && now < cachedConfig.expiresAt) {
    return cachedConfig.value;
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("app_config").select("key, value");

    if (error || !Array.isArray(data)) {
      console.error("[app_config] gagal membaca konfigurasi, memakai bawaan");
      return { ...DEFAULT_APP_CONFIG };
    }

    const byKey = new Map<string, unknown>();
    for (const row of data) {
      if (row && typeof row.key === "string") {
        byKey.set(row.key, row.value);
      }
    }

    const rawConstants = byKey.get("engine_constants");
    const engineConstants: Partial<EngineConstants> =
      rawConstants && typeof rawConstants === "object" && !Array.isArray(rawConstants)
        ? (rawConstants as Partial<EngineConstants>)
        : { ...DEFAULT_CONSTANTS };

    const resolved: AppConfig = {
      engine_constants: engineConstants,
      ai_rate_limit_per_min: parsePositiveNumber(
        byKey.get("ai_rate_limit_per_min"),
        DEFAULT_APP_CONFIG.ai_rate_limit_per_min,
      ),
      ai_daily_cap: parsePositiveNumber(
        byKey.get("ai_daily_cap"),
        DEFAULT_APP_CONFIG.ai_daily_cap,
      ),
      ai_timeout_ms: parsePositiveNumber(
        byKey.get("ai_timeout_ms"),
        DEFAULT_APP_CONFIG.ai_timeout_ms,
      ),
    };

    cachedConfig = { value: resolved, expiresAt: now + CACHE_TTL_MS };
    return resolved;
  } catch (err) {
    console.error(
      "[app_config] exception saat membaca konfigurasi:",
      err instanceof Error ? err.name : "UnknownError",
    );
    return { ...DEFAULT_APP_CONFIG };
  }
}

export function invalidateAppConfigCache(): void {
  cachedConfig = null;
}
