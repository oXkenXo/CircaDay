/**
 * Utilitas Mode kerja (FR-49, README 5.5) — fungsi murni untuk klasifikasi postur
 * dari hasil FaceLandmarker yang sudah ada. Proksi kasar, bukan penilaian medis.
 */

export interface WorkPostureFrame {
  faceDetected: boolean;
  /** Pitch (derajat) dari extractHeadAngles: > 0 = menunduk. */
  pitchDeg: number;
  /** Lebar wajah (jarak pipi kiri–kanan) dibagi lebar frame (0..1). */
  faceWidthRatio: number;
}

export interface WorkPostureResult {
  /** Median pitch (derajat) dari frame berwajah. */
  medianPitch: number;
  /** Persentase frame berwajah yang menunduk (pitch > 20°). */
  headDownRatio: number;
  /** Persentase frame berwajah yang terlalu dekat (lebar > 45%). */
  tooCloseRatio: number;
  headDown: boolean;
  tooClose: boolean;
  valid: boolean;
}

export const HEAD_DOWN_PITCH_DEG = 20;
export const TOO_CLOSE_WIDTH_RATIO = 0.45;
export const POSTURE_FRAME_THRESHOLD = 0.6;

/** Median array angka (mengembalikan 0 bila kosong). */
export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Klasifikasi postur dari kumpulan frame 10 detik (README 5.5):
 * - menunduk = median pitch > 20° pada ≥ 60% frame;
 * - terlalu dekat = lebar wajah > 45% lebar frame pada ≥ 60% frame.
 */
export function classifyWorkPosture(
  frames: WorkPostureFrame[],
): WorkPostureResult {
  const detected = frames.filter((f) => f.faceDetected);
  if (frames.length === 0 || detected.length / frames.length < 0.7) {
    return {
      medianPitch: 0,
      headDownRatio: 0,
      tooCloseRatio: 0,
      headDown: false,
      tooClose: false,
      valid: false,
    };
  }

  const pitches = detected.map((f) => f.pitchDeg);
  const med = median(pitches);
  const downFrames = detected.filter((f) => f.pitchDeg > HEAD_DOWN_PITCH_DEG).length;
  const closeFrames = detected.filter(
    (f) => f.faceWidthRatio > TOO_CLOSE_WIDTH_RATIO,
  ).length;
  const headDownRatio = downFrames / detected.length;
  const tooCloseRatio = closeFrames / detected.length;

  return {
    medianPitch: Number(med.toFixed(1)),
    headDownRatio: Number(headDownRatio.toFixed(2)),
    tooCloseRatio: Number(tooCloseRatio.toFixed(2)),
    headDown:
      med > HEAD_DOWN_PITCH_DEG && headDownRatio >= POSTURE_FRAME_THRESHOLD,
    tooClose: tooCloseRatio >= POSTURE_FRAME_THRESHOLD,
    valid: true,
  };
}

export type WorkTriggerReason = "fatigue" | "head_down" | "too_close";

/** Pemicu jeda (README 5.5): F ≥ 60, atau menunduk, atau terlalu dekat. Maks satu per cek. */
export function detectWorkTrigger(input: {
  fatigueScore: number | null;
  posture: WorkPostureResult | null;
}): WorkTriggerReason | null {
  if (input.fatigueScore !== null && input.fatigueScore >= 60) return "fatigue";
  if (input.posture?.headDown) return "head_down";
  if (input.posture?.tooClose) return "too_close";
  return null;
}

/** Pesan notifikasi/toast untuk tiap pemicu. */
export function workTriggerMessage(reason: WorkTriggerReason): string {
  switch (reason) {
    case "fatigue":
      return "Matamu tampak lelah. Jeda 30 detik?";
    case "head_down":
      return "Kepalamu menunduk 10 menit terakhir. Jeda 30 detik?";
    case "too_close":
      return "Kamu terlalu dekat dengan layar. Jeda 30 detik?";
  }
}

export const WORK_INTERVALS = [15, 25] as const;
export const WORK_SESSIONS = [25, 50] as const;

export interface WorkSchedule {
  /** Waktu absolut (ms) cek berikutnya. */
  nextCheckAt: number;
  /** Waktu absolut (ms) sesi berakhir. */
  endsAt: number;
}

/** Cek penutup dijalankan 1 menit sebelum sesi habis agar tidak bertabrakan dengan akhir sesi. */
export const CLOSING_CHECK_LEAD_MS = 60 * 1000;
/** Cek penutup hanya diadakan bila berjarak minimal 5 menit dari cek sebelumnya. */
export const MIN_CHECK_GAP_MS = 5 * 60 * 1000;

/**
 * Jadwal sesi: cek pertama setelah interval, tetapi tidak pernah lewat dari 1 menit sebelum akhir sesi
 * (sesi 25 menit + jarak 25 menit → cek di menit 24, bukan tepat saat sesi berakhir).
 */
export function computeWorkSchedule(
  nowMs: number,
  intervalMin: number,
  sessionMin: number,
): WorkSchedule {
  const endsAt = nowMs + sessionMin * 60 * 1000;
  return {
    nextCheckAt: Math.min(nowMs + intervalMin * 60 * 1000, endsAt - CLOSING_CHECK_LEAD_MS),
    endsAt,
  };
}

/**
 * Cek berikutnya setelah cek selesai. Bila interval berikutnya melewati akhir sesi, dijadwalkan satu
 * cek penutup 1 menit sebelum akhir (asal ≥ 5 menit dari sekarang); selain itu null.
 */
export function nextWorkCheck(
  schedule: WorkSchedule,
  nowMs: number,
  intervalMin: number,
): number | null {
  const closingAt = schedule.endsAt - CLOSING_CHECK_LEAD_MS;
  if (nowMs >= closingAt) return null;
  const next = nowMs + intervalMin * 60 * 1000;
  if (next < closingAt) return next;
  return closingAt - nowMs >= MIN_CHECK_GAP_MS ? closingAt : null;
}

/** Format sisa waktu "38 menit" atau "12.40" untuk pita Mode kerja. */
export function formatRemainingMinutes(ms: number): string {
  const m = Math.max(0, Math.ceil(ms / 60000));
  return `${m} menit`;
}

export function formatClockFromMs(ms: number): string {
  const wib = new Date(ms + 7 * 60 * 60 * 1000);
  const hh = wib.getUTCHours();
  const mm = wib.getUTCMinutes();
  return `${String(hh).padStart(2, "0")}.${String(mm).padStart(2, "0")}`;
}
