import type { AiScheduleInput, AiScheduleOutput } from "@/lib/ai/schemas";
import { rel } from "@/lib/engine/engine";

/**
 * Mengecek apakah jam dinding bulat `hour` (0–23) berada di fase terjaga
 * antara `wakeHour` dan `bedHour` (sadar wrap tengah malam).
 */
export function isAwakeWallHour(
  hour: number,
  wakeHour: number,
  bedHour: number,
): boolean {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return false;
  const awakeHours = rel(bedHour, wakeHour) || 24;
  return rel(hour, wakeHour) < awakeHours;
}

/**
 * Validasi aturan logika output AI Auto-Scheduler di luar Zod (BACKEND.md 7.1):
 * 1. Setiap ID tugas input muncul tepat sekali di scheduledTasks U deferredTasks; tanpa ID asing.
 * 2. Jam di scheduledTasks berada dalam fase terjaga dan tidak dipakai dua tugas.
 * 3. Tidak ada tugas heavy di jam criticalHours (kriteria FR-25).
 *
 * Mengembalikan `null` jika lolos, atau kode alasan singkat (untuk `metadata.rule`) jika gagal.
 */
export function validateScheduleOutput(
  input: AiScheduleInput,
  output: AiScheduleOutput,
): string | null {
  const inputById = new Map(input.tasks.map((t) => [t.id, t]));
  const seenIds = new Set<string>();
  const usedHours = new Set<number>();
  const criticalSet = new Set(input.energyProfile.criticalHours);

  for (const item of output.scheduledTasks) {
    const task = inputById.get(item.id);
    if (!task) return "UNKNOWN_TASK_ID";
    if (seenIds.has(item.id)) return "DUPLICATE_TASK_ID";
    seenIds.add(item.id);

    if (
      !isAwakeWallHour(
        item.hour,
        input.energyProfile.wakeHour,
        input.energyProfile.bedHour,
      )
    ) {
      return "HOUR_OUTSIDE_AWAKE";
    }

    if (usedHours.has(item.hour)) {
      return "DUPLICATE_HOUR";
    }
    usedHours.add(item.hour);

    if (task.load === "heavy" && criticalSet.has(item.hour)) {
      return "HEAVY_IN_CRITICAL_HOUR";
    }
  }

  for (const item of output.deferredTasks) {
    if (!inputById.has(item.id)) return "UNKNOWN_TASK_ID";
    if (seenIds.has(item.id)) return "DUPLICATE_TASK_ID";
    seenIds.add(item.id);
  }

  if (seenIds.size !== inputById.size) {
    return "MISSING_TASK_ID";
  }

  return null;
}
