import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  rel,
} from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";
import type { DailyLogRecord, RecoveryEntryKind } from "@/lib/schemas/dailyLog";

export type ActivityKind = Extract<RecoveryEntryKind, "nap" | "walk">;
export type RecoveryEntryRecord = DailyLogRecord["recovery_entries"][number];

/** Pilihan durasi tidur siang (menit) untuk SegmentedControl di Kalimat hari ini. */
export const NAP_DURATION_OPTIONS = [10, 20, 30, 45, 60] as const;

/** Pilihan durasi jalan kaki / olahraga ringan (menit) untuk SegmentedControl. */
export const WALK_DURATION_OPTIONS = [10, 15, 20, 30] as const;

/** Di atas 30 menit, tampilkan catatan sleep inertia (Brooks & Lack 2006) tanpa mengubah nilai boost. */
export const NAP_INERTIA_NOTE_THRESHOLD_MIN = 30;

/**
 * Konstanta lokal bonus jalan kaki / olahraga ringan (dicatat di docs/DECISIONS.md):
 * 10 menit -> +3%, 15-20 menit -> +4%, >= 30 menit -> +5%.
 */
export const WALK_BOOST_TIERS = {
  shortMin: 10,
  shortBoost: 3,
  mediumMin: 15,
  mediumBoost: 4,
  longMin: 30,
  longBoost: 5,
} as const;

/**
 * Bonus tidur siang: min(K.R_nap_max, K.R_nap * minutes), identik dengan applyWhatIf di engine.ts.
 */
export function napBoost(
  minutes: number,
  K: Pick<EngineConstants, "R_nap" | "R_nap_max"> = DEFAULT_CONSTANTS,
): number {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return Math.round(Math.min(K.R_nap_max, K.R_nap * minutes) * 10) / 10;
}

/**
 * Bonus jalan kaki / olahraga ringan berdasarkan konstanta lokal WALK_BOOST_TIERS.
 */
export function walkBoost(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes < WALK_BOOST_TIERS.shortMin) return 0;
  if (minutes >= WALK_BOOST_TIERS.longMin) return WALK_BOOST_TIERS.longBoost;
  if (minutes >= WALK_BOOST_TIERS.mediumMin) return WALK_BOOST_TIERS.mediumBoost;
  return WALK_BOOST_TIERS.shortBoost;
}

/**
 * Mengecek apakah jam dinding berada di dalam rentang jam bangun [wakeHour, bedTime).
 * Mendukung jadwal yang melewati tengah malam (mis. bangun 07.00, tidur 00.00 / 01.00).
 */
export function isWithinAwakeWindow(
  clock: number,
  wakeHour: number,
  bedTime: number,
): boolean {
  if (!Number.isFinite(clock) || clock < 0 || clock >= 24) return false;
  const awakeHours = rel(bedTime, wakeHour) || 24;
  const relClock = rel(clock, wakeHour);
  return relClock < awakeHours - 1e-9;
}

/**
 * Menentukan jam bawaan yang selalu berada di dalam jam bangun saat pengguna baru menambah
 * tidur siang (utama 13.00) atau jalan kaki (utama 16.00).
 */
export function defaultActivityClock(
  kind: ActivityKind,
  wakeHour: number,
  bedTime: number,
): number {
  const preferred = kind === "nap" ? 13 : 16;
  if (isWithinAwakeWindow(preferred, wakeHour, bedTime)) {
    return preferred;
  }
  const awakeHours = rel(bedTime, wakeHour) || 24;
  const offset =
    kind === "nap"
      ? Math.max(1, Math.floor(awakeHours * 0.45))
      : Math.max(1, Math.floor(awakeHours * 0.65));
  return (Math.floor(wakeHour) + Math.min(offset, Math.max(1, Math.floor(awakeHours) - 1))) % 24;
}

export function findActivityEntry(
  entries: RecoveryEntryRecord[],
  kind: ActivityKind,
): RecoveryEntryRecord | null {
  return entries.find((e) => e.kind === kind) ?? null;
}

export type UpsertActivityResult =
  | {
      ok: true;
      entries: RecoveryEntryRecord[];
      entry: RecoveryEntryRecord;
      rawBoost: number;
      effectiveBoost: number;
      capped: boolean;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Menyimpan atau mengganti entri tidur siang / jalan kaki pada daftar `recovery_entries`.
 * - Maks 1 `nap` dan 1 `walk` per hari (tambah lagi = mengganti yang lama).
 * - Jam di luar jam bangun ditolak dengan pesan berbahasa Indonesia.
 * - Boost dijepit sisa kuota `K.R_harian_max` agar total harian konsisten di mesin & sinkronisasi server.
 */
export function upsertActivityRecovery(
  entries: RecoveryEntryRecord[],
  params: {
    kind: ActivityKind;
    time: number;
    minutes: number;
    wakeHour: number;
    bedTime: number;
    K?: Pick<EngineConstants, "R_nap" | "R_nap_max" | "R_harian_max">;
  },
): UpsertActivityResult {
  const { kind, time, minutes, wakeHour, bedTime, K = DEFAULT_CONSTANTS } = params;

  if (!isWithinAwakeWindow(time, wakeHour, bedTime)) {
    const label = kind === "nap" ? "Tidur siang" : "Jalan kaki";
    return {
      ok: false,
      error: `${label} harus di dalam jam bangun (${formatHour(wakeHour)}–${formatHour(bedTime)}).`,
    };
  }

  const others = entries.filter((e) => e.kind !== kind);
  const usedByOthers = others.reduce((sum, e) => sum + Math.max(0, e.boost), 0);
  const remainingCap = Math.max(0, K.R_harian_max - usedByOthers);
  const rawBoost = kind === "nap" ? napBoost(minutes, K) : walkBoost(minutes);
  const effectiveBoost = Math.round(Math.min(rawBoost, remainingCap) * 10) / 10;

  const entry: RecoveryEntryRecord = {
    time,
    boost: effectiveBoost,
    verified: true,
    kind,
    minutes: Math.round(minutes),
  };

  return {
    ok: true,
    entries: [...others, entry],
    entry,
    rawBoost,
    effectiveBoost,
    capped: effectiveBoost < rawBoost,
  };
}

export function removeActivityRecovery(
  entries: RecoveryEntryRecord[],
  kind: ActivityKind,
): RecoveryEntryRecord[] {
  return entries.filter((e) => e.kind !== kind);
}
