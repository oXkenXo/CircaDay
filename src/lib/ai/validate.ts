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

const MEDICAL_CLAIM_PATTERNS: RegExp[] = [
  /\b(?:diagnosis|mendiagnosis|terdiagnosis|diagnosa|mendiagnosa)\b/i,
  /\b(?:insomnia|depresi|depresif|skizofrenia|bipolar|adhd|ptsd|ocd|hipertensi|hipotensi|anemia|diabetes|hipotiroid|hipertiroid|migrain\s+kronis|sleep\s+apnea|gangguan\s+(?:kecemasan|tidur\s+kronis|mental|jiwa|psikiatris|hormon)|penyakit\s+(?:jantung|kronis|saraf)|clinical\s+depression|anxiety\s+disorder|chronic\s+fatigue\s+syndrome)\b/i,
  /\b(?:resep\s+obat|minum\s+obat|konsumsi\s+obat|obat\s+tidur|obat\s+penenang|antidepresan|antihistamin|benzodiazepin|parasetamol|paracetamol|ibuprofen|melatonin|suplemen\s+(?:tidur|energi|vitamin|magnesium|zat\s+besi)|dosis\s+(?:obat|suplemen|melatonin|vitamin)|pil\s+tidur|terapi\s+(?:klinis|medis|farmakologi|obat)|pengobatan\s+medis)\b/i,
];

/**
 * Memeriksa apakah teks mengandung klaim diagnosis, nama gangguan klinis,
 * atau anjuran obat/suplemen/terapi medis.
 */
export function containsMedicalClaim(text: string): boolean {
  return MEDICAL_CLAIM_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Memeriksa seluruh string pada payload output AI secara rekursif
 * agar bebas dari klaim diagnosis, gangguan klinis, atau saran obat/suplemen.
 * Mengembalikan `"MEDICAL_CLAIM_DETECTED"` jika terdeteksi, atau `null` jika aman.
 */
export function validateNoMedicalClaim(payload: unknown): string | null {
  if (typeof payload === "string") {
    return containsMedicalClaim(payload) ? "MEDICAL_CLAIM_DETECTED" : null;
  }

  if (Array.isArray(payload)) {
    for (const item of payload) {
      const err = validateNoMedicalClaim(item);
      if (err) return err;
    }
    return null;
  }

  if (payload && typeof payload === "object") {
    for (const value of Object.values(payload)) {
      const err = validateNoMedicalClaim(value);
      if (err) return err;
    }
  }

  return null;
}
