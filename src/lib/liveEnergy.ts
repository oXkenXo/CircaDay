import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type EngineResult,
  type Zone,
  zoneOf,
} from "@/lib/engine/engine";

/**
 * Utilitas FR-48 (energi "sekarang" hidup) & FR-36 (jadwal pengingat).
 * Fungsi murni — tidak mengubah rumus engine, hanya membaca kurvanya.
 */

/**
 * Interpolasi linear energi pada jam dinding `clock` (0..23.99) dari kurva 25 titik.
 * Memakai jam relatif terhadap jam bangun (`rel = (clock - wake + 24) % 24`)
 * sehingga jam lewat tengah malam (mis. 23.50 → 00.10 → 00.30 → 01.00) selalu
 * berada berurutan di kurva yang sama tanpa melompat ke fase tidur pagi.
 */
export function energyAtClock(result: EngineResult, clock: number): number {
  const rows = result.rows;
  if (rows.length === 0) return result.E[0] ?? 0;

  const wake = rows[0].clock;
  const rel = (((clock - wake) % 24) + 24) % 24;
  const h0 = Math.floor(rel) % rows.length;
  const frac = rel - Math.floor(rel);
  const e0 = result.E[h0] ?? rows[h0]?.energy ?? 0;
  const e1 =
    result.E[h0 + 1] ??
    rows[(h0 + 1) % rows.length]?.energy ??
    e0;
  return e0 + (e1 - e0) * frac;
}

/** Zona dari persen energi menggunakan konstanta K (default: DEFAULT_CONSTANTS). */
export function zoneAtEnergy(
  e: number,
  K: EngineConstants = DEFAULT_CONSTANTS,
): Zone {
  return zoneOf(e, K);
}

export interface ReminderTargets {
  /** Jam batas kopi (t_cut) dari mesin, atau null bila tidak ada kopi. */
  caffeineCutoff: number | null;
  /** Jam pertama masuk zona Kehabisan (Rendah/Kritis < 25) saat terjaga, atau null. */
  criticalHour: number | null;
  /** Jam HP off dari log. */
  screenOffTime: number;
}

export interface ReminderKind {
  id: "coffee" | "critical" | "screenOff";
  label: (t: ReminderTargets) => string;
}

export const REMINDER_KINDS: ReminderKind[] = [
  {
    id: "coffee",
    label: (t) => `Batas kopi (${fmtClock(t.caffeineCutoff)})`,
  },
  { id: "critical", label: () => "30 menit sebelum Kehabisan" },
  {
    id: "screenOff",
    label: (t) => `Waktunya lepas layar (${fmtClock(t.screenOffTime)})`,
  },
];

function fmtClock(h: number | null): string {
  if (h === null || Number.isNaN(h)) return "—";
  const hh = Math.floor(((h % 24) + 24) % 24);
  const mm = Math.round((h - Math.floor(h)) * 60);
  return `${String(hh).padStart(2, "0")}.${String(Math.min(59, mm)).padStart(2, "0")}`;
}

/**
 * Hitung delay (ms) sampai waktu pemicu berikutnya dari sekarang.
 * - coffee: tepat di caffeineCutoff.
 * - critical: 30 menit sebelum criticalHour.
 * - screenOff: tepat di screenOffTime.
 * Mengembalikan null bila target tidak valid atau sudah lewat > 1 menit
 * (jadwal dihitung ulang tiap hasil mesin berubah).
 */
export function reminderDelayMs(
  kind: ReminderKind["id"],
  targets: ReminderTargets,
  nowClock: number,
  nowMs: number = Date.now(),
): number | null {
  let triggerHour: number | null = null;
  if (kind === "coffee") triggerHour = targets.caffeineCutoff;
  else if (kind === "screenOff") triggerHour = targets.screenOffTime;
  else if (kind === "critical" && targets.criticalHour !== null) {
    triggerHour = targets.criticalHour - 0.5;
  }
  if (triggerHour === null || Number.isNaN(triggerHour)) return null;

  // Selisih melingkar ke pemicu berikutnya (jam dinding 0..24)
  let diff = ((triggerHour - nowClock) % 24 + 24) % 24;
  if (diff > 23.983) diff -= 24; // ~lewat < 1 menit → anggap lewat
  if (diff <= 0 || diff >= 24) return null;
  return Math.round(diff * 60 * 60 * 1000) + (nowMs % 60000);
}
