import "server-only";
import { getAppConfig } from "@/lib/server/config";
import type { LogCategory } from "@/lib/server/log";
import { createAdminClient } from "@/lib/supabase/admin";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Jakarta = UTC+7 (tanpa DST)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RETRY_AFTER_SECONDS = 60;

/**
 * Mengembalikan timestamp ISO UTC untuk pukul 00:00:00.000 hari ini di zona WIB (Asia/Jakarta).
 */
export function startOfTodayWibIso(now: Date = new Date()): string {
  const wibTime = new Date(now.getTime() + WIB_OFFSET_MS);
  const startWibAsUtc = Date.UTC(
    wibTime.getUTCFullYear(),
    wibTime.getUTCMonth(),
    wibTime.getUTCDate(),
    0,
    0,
    0,
    0,
  );
  return new Date(startWibAsUtc - WIB_OFFSET_MS).toISOString();
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  retryAfterSec: number;
}

export async function checkRateLimit(
  ipHash: string,
  opts?: {
    category?: LogCategory;
    action?: string;
    limitPerMin?: number;
    now?: Date;
  },
): Promise<RateLimitResult> {
  const category = opts?.category ?? "ai";
  const limit =
    opts?.limitPerMin ?? (await getAppConfig()).ai_rate_limit_per_min;
  const now = opts?.now ?? new Date();
  const windowStartIso = new Date(now.getTime() - RATE_LIMIT_WINDOW_MS).toISOString();

  try {
    const admin = createAdminClient();
    let query = admin
      .from("system_logs")
      .select("id", { count: "exact", head: true })
      .eq("category", category)
      .eq("ip_hash", ipHash)
      .gt("created_at", windowStartIso);

    if (opts?.action) {
      query = query.eq("action", opts.action);
    }

    const { count, error } = await query;
    if (error) {
      console.error("[rateLimit] gagal cek rate limit:", error.code ?? "UNKNOWN");
      return { allowed: true, count: 0, limit, retryAfterSec: RETRY_AFTER_SECONDS };
    }

    const used = count ?? 0;
    return {
      allowed: used < limit,
      count: used,
      limit,
      retryAfterSec: RETRY_AFTER_SECONDS,
    };
  } catch (err) {
    console.error(
      "[rateLimit] exception saat cek rate limit:",
      err instanceof Error ? err.name : "UnknownError",
    );
    return { allowed: true, count: 0, limit, retryAfterSec: RETRY_AFTER_SECONDS };
  }
}

export interface DailyCapResult {
  allowed: boolean;
  count: number;
  limit: number;
}

export async function checkDailyCap(opts?: {
  dailyCap?: number;
  now?: Date;
}): Promise<DailyCapResult> {
  const limit = opts?.dailyCap ?? (await getAppConfig()).ai_daily_cap;
  const startOfDayIso = startOfTodayWibIso(opts?.now);

  try {
    const admin = createAdminClient();
    const { count, error } = await admin
      .from("system_logs")
      .select("id", { count: "exact", head: true })
      .eq("category", "ai")
      .eq("status", "SUCCESS")
      .gte("created_at", startOfDayIso);

    if (error) {
      console.error("[rateLimit] gagal cek daily cap:", error.code ?? "UNKNOWN");
      return { allowed: true, count: 0, limit };
    }

    const used = count ?? 0;
    return {
      allowed: used < limit,
      count: used,
      limit,
    };
  } catch (err) {
    console.error(
      "[rateLimit] exception saat cek daily cap:",
      err instanceof Error ? err.name : "UnknownError",
    );
    return { allowed: true, count: 0, limit };
  }
}
