import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type LogCategory = "ai" | "audit" | "error";
export type LogLevel = "INFO" | "WARN" | "ERROR";
export type AiLogStatus = "SUCCESS" | "FALLBACK_LOCAL" | "RATE_LIMITED";
export type AuditLogStatus = "OK" | "DENIED";

export type LogMetadataValue = string | number | boolean | null | string[];
export type LogMetadata = Record<string, LogMetadataValue>;

// Daftar kunci terlarang sebagai pertahanan lapis kedua agar teks bebas / PII tidak masuk log.
const FORBIDDEN_METADATA_KEYS = new Set([
  "title",
  "titles",
  "journal",
  "journalText",
  "journal_text",
  "email",
  "ip",
  "raw_ip",
  "prompt",
  "response",
  "password",
  "token",
  "api_key",
]);

export function sanitizeLogMetadata(metadata?: LogMetadata): LogMetadata {
  if (!metadata) return {};
  const clean: LogMetadata = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (FORBIDDEN_METADATA_KEYS.has(key) || value === undefined) continue;
    clean[key] = value;
  }
  return clean;
}

interface SystemLogRow {
  category: LogCategory;
  level: LogLevel;
  action: string;
  actor_id?: string | null;
  ip_hash?: string | null;
  latency_ms?: number | null;
  status?: string | null;
  metadata?: LogMetadata;
}

async function insertSystemLog(row: SystemLogRow): Promise<void> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("system_logs").insert({
      category: row.category,
      level: row.level,
      action: row.action,
      actor_id: row.actor_id ?? null,
      ip_hash: row.ip_hash ?? null,
      latency_ms:
        typeof row.latency_ms === "number" ? Math.max(0, Math.round(row.latency_ms)) : null,
      status: row.status ?? null,
      metadata: sanitizeLogMetadata(row.metadata),
    });

    if (error) {
      console.error("[system_logs] gagal insert:", error.code ?? "UNKNOWN");
    }
  } catch (err) {
    console.error(
      "[system_logs] exception saat insert:",
      err instanceof Error ? err.name : "UnknownError",
    );
  }
}

export interface LogAiParams {
  action: "ai.schedule" | "ai.insight" | "ai.weekly_pattern";
  status: AiLogStatus;
  level?: LogLevel;
  latency_ms: number;
  ip_hash: string;
  actor_id?: string | null;
  metadata?: LogMetadata;
}

export async function logAi(params: LogAiParams): Promise<void> {
  const level: LogLevel =
    params.level ?? (params.status === "SUCCESS" ? "INFO" : "WARN");

  await insertSystemLog({
    category: "ai",
    level,
    action: params.action,
    actor_id: params.actor_id ?? null,
    ip_hash: params.ip_hash,
    latency_ms: params.latency_ms,
    status: params.status,
    metadata: params.metadata,
  });
}

export interface LogAuditParams {
  action: string;
  status?: AuditLogStatus;
  level?: LogLevel;
  actor_id?: string | null;
  ip_hash?: string | null;
  metadata?: LogMetadata;
}

export async function logAudit(params: LogAuditParams): Promise<void> {
  const status: AuditLogStatus = params.status ?? "OK";
  const level: LogLevel =
    params.level ?? (status === "DENIED" ? "WARN" : "INFO");

  await insertSystemLog({
    category: "audit",
    level,
    action: params.action,
    actor_id: params.actor_id ?? null,
    ip_hash: params.ip_hash ?? null,
    status,
    metadata: params.metadata,
  });
}

export interface LogErrorParams {
  action: string;
  actor_id?: string | null;
  ip_hash?: string | null;
  latency_ms?: number | null;
  metadata?: LogMetadata;
}

export async function logError(params: LogErrorParams): Promise<void> {
  await insertSystemLog({
    category: "error",
    level: "ERROR",
    action: params.action,
    actor_id: params.actor_id ?? null,
    ip_hash: params.ip_hash ?? null,
    latency_ms: params.latency_ms ?? null,
    status: "ERROR",
    metadata: params.metadata,
  });
}

export interface LogSensorWarnParams {
  feature: "fatigue_scan" | "recovery" | "work_mode";
  kind:
    | "insecure"
    | "unsupported"
    | "denied"
    | "busy"
    | "not_found"
    | "model"
    | "unknown";
  ip_hash?: string | null;
}

/** Log ringan WARN untuk kegagalan kamera/model sensor — metadata ketat { feature, kind } tanpa teks bebas. */
export async function logSensorWarn(params: LogSensorWarnParams): Promise<void> {
  await insertSystemLog({
    category: "error",
    level: "WARN",
    action: "sensor.camera_error",
    ip_hash: params.ip_hash ?? null,
    status: params.kind.toUpperCase(),
    metadata: {
      feature: params.feature,
      kind: params.kind,
    },
  });
}
