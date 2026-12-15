import type { EngineResult } from "@/lib/engine/engine";

/**
 * Utilitas FR-48 (energi "sekarang" hidup) & FR-36 (jadwal pengingat).
 * Fungsi murni — tidak mengubah rumus engine, hanya membaca kurvanya.
 */

/**
 * Interpolasi linear energi pada jam dinding `clock` (0..23.99) dari kurva 25 titik.
 * Titik `rows[i]` berada di jam dinding `rows[i].clock` dengan energi `rows[i].energy`.
 */
export function energyAtClock(result: EngineResult, clock: number): number {
  const rows = result.rows;
  if (rows.length === 0) return result.E[0] ?? 0;

  // Cari pasangan titik yang mengapit clock (kurva melingkar 24 jam).
  for (let i = 0; i < rows.length; i++) {
    const cur = rows[i];
    const next = rows[(i + 1) % rows.length];
    const nextClock = i + 1 < rows.length ? next.clock : next.clock + 24;
    const curClock = cur.clock;
    let c = clock;
    // Normalisasi clock ke rentang [curClock, nextClock]
    while (c < curClock) c += 24;
    if (c <= nextClock) {
      const span = nextClock - curClock || 1;
      const t = Math.min(1, Math.max(0, (c - curClock) / span));
      return cur.energy + (next.energy - cur.energy) * t;
    }
  }
  return rows[0].energy;
}

/** Zona dari persen energi (memakai zona batas bawaan — untuk tampilan "sekarang"). */
export function zoneAtEnergy(e: number): "Puncak" | "Stabil" | "Rendah" | "Kritis" {
  if (e >= 70) return "Puncak";
  if (e >= 40) return "Stabil";
  if (e >= 25) return "Rendah";
  return "Kritis";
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
