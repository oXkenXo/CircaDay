import type { Zone } from "@/lib/engine/engine";
import { shiftIsoDate } from "@/lib/format";

/**
 * Suara & mikro-detail ekspresif Betra (bahasa Indonesia natural, hangat,
 * tanpa tanda seru berlebihan, tanpa kata hiperbolis/slop — DESIGN §14).
 */

export function greetingByWibClock(clock: number | null): string {
  if (clock === null || !Number.isFinite(clock)) return "";
  const h = ((clock % 24) + 24) % 24;
  if (h >= 4 && h < 11) return "Selamat pagi";
  if (h >= 11 && h < 15) return "Selamat siang";
  if (h >= 15 && h < 18) return "Selamat sore";
  return "Selamat malam";
}

const TAP_QUOTES: Record<Zone, readonly string[]> = {
  Puncak: [
    "Baterai masih penuh. Pas buat tugas paling berat.",
    "Ritmemu lagi enak hari ini, manfaatkan jam ini.",
    "Tenaga masih lega. Tetap ingat minum air.",
  ],
  Stabil: [
    "Masih cukup stabil. Jaga tempo pelan-pelan.",
    "Cocok buat tugas sedang atau merapikan daftar.",
    "Ritme aman. Jeda 30 detik nanti bisa bantu jaga fokus.",
  ],
  Rendah: [
    "Energi mulai turun pelan. Regangkan badan sebentar enak nih.",
    "Tarik napas dulu sebentar biar kepala tetap ringan.",
    "Tunda tugas paling berat ke jam lebih segar kalau bisa.",
  ],
  Kritis: [
    "Baterai hampir habis. Waktunya berhenti sebentar.",
    "Jangan dipaksa, istirahat sebentar bikin pulih lebih cepat.",
    "Lepas layar sebentar biar mata dan pikiran dingin lagi.",
  ],
};

export function betraTapQuote(zone: Zone, tapIndex: number): string {
  const list = TAP_QUOTES[zone] ?? TAP_QUOTES.Stabil;
  const safeIdx = ((Math.floor(tapIndex) % list.length) + list.length) % list.length;
  return list[safeIdx];
}

export interface RecoveryCheerInput {
  protocolId: string;
  category: string;
  stepIdx: number;
  totalSteps: number;
  conditionMet: boolean;
  isRepsStep: boolean;
  reps: number;
  targetReps: number;
  justAdvancedStep?: boolean;
}

/**
 * Ucapan singkat menyemangati dari Betra saat sesi pemulihan berlangsung.
 */
export function betraRecoveryCheer(input: RecoveryCheerInput): string {
  if (input.justAdvancedStep) {
    return input.stepIdx >= input.totalSteps - 1
      ? "Bagus, tinggal satu langkah terakhir."
      : "Bagus, lanjut ke gerakan berikutnya.";
  }

  if (input.isRepsStep) {
    if (input.reps <= 0) return "Angkat bahu pelan, aku hitung dari sini.";
    if (input.reps >= input.targetReps - 1) return "Satu kali lagi, hampir selesai.";
    return `Mantap, ${input.reps} dari ${input.targetReps} masuk.`;
  }

  if (!input.conditionMet) {
    if (input.category === "breath") return "Pelan saja, ikuti irama lingkarannya.";
    if (input.category === "eye") return "Gerakkan bola mata pelan, kepala tetap tenang.";
    if (input.protocolId === "rec-4" || input.category === "posture") {
      return "Santai saja, sesuaikan posisi sampai pas.";
    }
    return "Pelan-pelan, cari posisi yang nyaman.";
  }

  if (input.stepIdx >= input.totalSteps - 1) {
    return "Pas sekali. Sebentar lagi beres.";
  }
  if (input.category === "breath") {
    return "Iramamu tenang, teruskan pelan.";
  }
  if (input.category === "eye") {
    return "Pas, tahan sebentar biar otot mata rileks.";
  }
  if (input.protocolId === "rec-4" || input.category === "posture") {
    return "Posisinya pas. Tahan sambil tetap bernapas.";
  }
  return "Pas, tahan sebentar lagi.";
}

export interface RecoveryDoneLineInput {
  protocolId: string;
  category: string;
  boost: number;
  remainingCap: number;
  doneCountToday: number;
}

/**
 * Ucapan semangat personal dari Betra ketika satu sesi pemulihan selesai.
 */
export function betraRecoveryDoneLine(input: RecoveryDoneLineInput): string {
  if (input.remainingCap === 0 && input.doneCountToday >= 3) {
    return "Konsisten banget hari ini. Tubuhmu berterima kasih atas jeda-jeda kecilnya.";
  }
  if (input.protocolId === "rec-1" || input.category === "neck") {
    return "Leher lebih rileks sekarang. Lanjut aktivitas pelan-pelan.";
  }
  if (input.protocolId === "rec-2" || input.category === "eye") {
    return "Mata sudah istirahat sebentar. Layar terasa lebih ringan sekarang.";
  }
  if (input.protocolId === "rec-3" || input.category === "breath") {
    return "Napasmu lebih teratur. Baterai ikut terasa tenang.";
  }
  if (input.protocolId === "rec-4" || input.category === "posture") {
    return "Mantap, badan kembali bangun dan lebih ringan. Siap lanjut.";
  }
  if (input.boost > 0) {
    return "Kerja bagus. Jeda singkat ini ikut menjaga energimu sampai malam.";
  }
  return "Kerja bagus sudah meluangkan jeda. Tetap dengarkan ritme tubuhmu.";
}

/**
 * Menghitung jumlah hari berturut-turut (streak) yang tercatat di riwayat.
 * Dimulai dari `todayIso` (atau kemarin bila hari ini belum tercatat).
 */
export function computeConsecutiveStreak(
  isoDates: string[],
  todayIso: string,
): number {
  if (isoDates.length === 0) return 0;
  const set = new Set(isoDates);
  let cursor = set.has(todayIso) ? todayIso : shiftIsoDate(todayIso, -1);
  if (!set.has(cursor)) return 0;

  let streak = 0;
  while (set.has(cursor) && streak < 365) {
    streak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }
  return streak;
}
