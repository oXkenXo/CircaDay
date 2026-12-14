import "server-only";
import type { DailyLogRecord, DailyLogsSyncInput } from "@/lib/schemas/dailyLog";
import type { TaskRecord } from "@/lib/schemas/task";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Aturan last-write-wins (BACKEND.md 12):
 * terima data kiriman hanya jika belum ada di server atau updated_at kiriman lebih baru.
 */
export function shouldAcceptIncoming(
  incomingUpdatedAt: string,
  existingUpdatedAt: string | null | undefined,
): boolean {
  if (!existingUpdatedAt) return true;
  const incomingMs = Date.parse(incomingUpdatedAt);
  const existingMs = Date.parse(existingUpdatedAt);
  if (Number.isNaN(incomingMs)) return false;
  if (Number.isNaN(existingMs)) return true;
  return incomingMs > existingMs;
}

export async function getUserDailyData(
  userId: string,
  from: string,
  to: string,
) {
  const supabase = await createClient();

  const [logsRes, tasksRes] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", userId)
      .gte("log_date", from)
      .lte("log_date", to)
      .order("log_date", { ascending: true }),
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .gte("log_date", from)
      .lte("log_date", to)
      .order("log_date", { ascending: true })
      .order("scheduled_hour", { ascending: true, nullsFirst: false }),
  ]);

  if (logsRes.error || tasksRes.error) {
    throw new Error("DAILY_LOGS_FETCH_FAILED");
  }

  return {
    logs: logsRes.data ?? [],
    tasks: tasksRes.data ?? [],
  };
}

export async function syncUserDailyData(
  userId: string,
  payload: DailyLogsSyncInput,
) {
  const supabase = await createClient();

  // Deduplikasi kiriman per log_date & per task id (ambil yang updated_at terbaru).
  const incomingLogsMap = new Map<string, DailyLogRecord>();
  for (const log of payload.logs) {
    const prev = incomingLogsMap.get(log.log_date);
    if (!prev || shouldAcceptIncoming(log.updated_at, prev.updated_at)) {
      incomingLogsMap.set(log.log_date, log);
    }
  }

  const incomingTasksMap = new Map<string, TaskRecord>();
  for (const task of payload.tasks) {
    const prev = incomingTasksMap.get(task.id);
    if (!prev || shouldAcceptIncoming(task.updated_at, prev.updated_at)) {
      incomingTasksMap.set(task.id, task);
    }
  }

  const logDates = [...incomingLogsMap.keys()];
  const taskIds = [...incomingTasksMap.keys()];
  const allDates = new Set<string>(logDates);
  for (const task of incomingTasksMap.values()) allDates.add(task.log_date);

  // 1. Cek existing updated_at lalu upsert hanya yang menang (last-write-wins).
  let logsWritten = 0;
  if (logDates.length > 0) {
    const { data: existingLogs, error: fetchLogErr } = await supabase
      .from("daily_logs")
      .select("log_date, updated_at")
      .eq("user_id", userId)
      .in("log_date", logDates);

    if (fetchLogErr) throw new Error("DAILY_LOGS_SYNC_CHECK_FAILED");

    const existingByDate = new Map(
      (existingLogs ?? []).map((r) => [r.log_date as string, r.updated_at as string]),
    );

    const logsToUpsert = [...incomingLogsMap.values()]
      .filter((log) => shouldAcceptIncoming(log.updated_at, existingByDate.get(log.log_date)))
      .map((log) => {
        const rest = { ...log };
        delete rest.id; // Hindari bentrok PK saat upsert berdasarkan (user_id, log_date)
        return {
          ...rest,
          user_id: userId, // Selalu dari sesi, tidak pernah dari body
        } as Database["public"]["Tables"]["daily_logs"]["Insert"];
      });

    if (logsToUpsert.length > 0) {
      const { error: upsertLogErr } = await supabase
        .from("daily_logs")
        .upsert(logsToUpsert, { onConflict: "user_id,log_date" });

      if (upsertLogErr) throw new Error("DAILY_LOGS_UPSERT_FAILED");
      logsWritten = logsToUpsert.length;
    }
  }

  let tasksWritten = 0;
  if (taskIds.length > 0) {
    const { data: existingTasks, error: fetchTaskErr } = await supabase
      .from("tasks")
      .select("id, updated_at")
      .eq("user_id", userId)
      .in("id", taskIds);

    if (fetchTaskErr) throw new Error("TASKS_SYNC_CHECK_FAILED");

    const existingById = new Map(
      (existingTasks ?? []).map((r) => [r.id as string, r.updated_at as string]),
    );

    const tasksToUpsert = [...incomingTasksMap.values()]
      .filter((task) => shouldAcceptIncoming(task.updated_at, existingById.get(task.id)))
      .map((task) => ({
        ...task,
        user_id: userId, // Selalu dari sesi, tidak pernah dari body
      }));

    if (tasksToUpsert.length > 0) {
      const { error: upsertTaskErr } = await supabase
        .from("tasks")
        .upsert(tasksToUpsert, { onConflict: "id" });

      if (upsertTaskErr) throw new Error("TASKS_UPSERT_FAILED");
      tasksWritten = tasksToUpsert.length;
    }
  }

  // 2. Kembalikan data gabungan terbaru agar klien menimpa store lokal.
  const dateList = [...allDates].sort();
  if (dateList.length === 0) {
    return {
      logs: [],
      tasks: [],
      synced: { logsWritten: 0, tasksWritten: 0 },
    };
  }

  const [mergedLogsRes, mergedTasksRes] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", userId)
      .in("log_date", dateList)
      .order("log_date", { ascending: true }),
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .in("log_date", dateList)
      .order("log_date", { ascending: true }),
  ]);

  if (mergedLogsRes.error || mergedTasksRes.error) {
    throw new Error("DAILY_LOGS_MERGE_READ_FAILED");
  }

  return {
    logs: mergedLogsRes.data ?? [],
    tasks: mergedTasksRes.data ?? [],
    synced: { logsWritten, tasksWritten },
  };
}
