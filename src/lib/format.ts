import type { EngineResult, HourRow, Load, Zone } from "@/lib/engine/engine";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export type UiZoneLabel = "Segar" | "Cukup" | "Mulai lelah" | "Kehabisan";

export const ZONE_LABEL: Record<Zone, UiZoneLabel> = {
  Puncak: "Segar",
  Stabil: "Cukup",
  Rendah: "Mulai lelah",
  Kritis: "Kehabisan",
};

export const LOAD_LABEL: Record<Load, string> = {
  light: "Ringan",
  medium: "Sedang",
  heavy: "Berat",
};

export const SCREEN_INTENSITY_LABEL = {
  rendah: "rendah",
  sedang: "sedang",
  tinggi: "tinggi",
} as const;

export const MENTAL_STATE_LABEL = {
  baik: "baik",
  biasa: "biasa",
  tertekan: "tertekan",
} as const;

/** Format jam desimal ke format Indonesia dengan titik, mis. 16.5 -> "16.30", 0 -> "00.00". */
export function formatHour(clock: number): string {
  const norm = ((clock % 24) + 24) % 24;
  let h = Math.floor(norm);
  let m = Math.round((norm - h) * 60);
  if (m === 60) {
    h = (h + 1) % 24;
    m = 0;
  }
  return `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

/** Format jam singkat untuk kalimat santai, mis. 13.0 -> "13.00", 7 -> "07.00". */
export function formatNumberId(value: number, maxDecimals = 1): string {
  const rounded =
    maxDecimals === 0
      ? Math.round(value)
      : Number(value.toFixed(maxDecimals));
  return String(rounded).replace(".", ",");
}

export function formatPct(value: number, maxDecimals = 0): string {
  return `${formatNumberId(value, maxDecimals)}%`;
}

export function formatMg(value: number): string {
  return `${Math.round(value)} mg`;
}

/** Tanggal hari ini YYYY-MM-DD pada zona Asia/Jakarta (WIB). */
export function todayIsoWib(now: Date = new Date()): string {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`) + deltaDays * 86_400_000;
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const DAY_NAMES_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** Contoh: "2026-12-14" -> "Sen, 14 Des". */
export function formatShortDateId(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return `${DAY_NAMES_SHORT[dt.getUTCDay()]}, ${dt.getUTCDate()} ${MONTH_NAMES_SHORT[dt.getUTCMonth()]}`;
}

export function formatDayShortId(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return DAY_NAMES_SHORT[dt.getUTCDay()];
}

/** Jam desimal saat ini di WIB (0..23.99). */
export function currentClockWib(now: Date = new Date()): number {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  return wib.getUTCHours() + wib.getUTCMinutes() / 60;
}

/**
 * Membangkitkan ringkasan teks satu kalimat dari rentang zona berurutan
 * untuk aksesibilitas Battery24 (FRONTEND.md 9.1).
 */
export function summarizeBattery(result: EngineResult, bedTime: number): string {
  const awakeRows = result.rows.filter((r) => r.phase === "awake");
  if (awakeRows.length === 0) {
    return `Tidur mulai ${formatHour(bedTime)}.`;
  }

  type Span = { zone: Zone; startClock: number; endClock: number };
  const spans: Span[] = [];

  for (const row of awakeRows) {
    const prev = spans[spans.length - 1];
    const nextClock = (row.clock + 1) % 24;
    if (prev && prev.zone === row.zone) {
      prev.endClock = nextClock;
    } else {
      spans.push({ zone: row.zone, startClock: row.clock, endClock: nextClock });
    }
  }

  const parts = spans.map((span, idx) => {
    const label = ZONE_LABEL[span.zone];
    if (idx === 0) {
      return `${label} ${formatHour(span.startClock)}–${formatHour(span.endClock)}`;
    }
    if (idx === spans.length - 1) {
      return `${label.toLowerCase()} mulai ${formatHour(span.startClock)}`;
    }
    return `${label.toLowerCase()} sampai ${formatHour(span.endClock)}`;
  });

  parts.push(`tidur ${formatHour(bedTime)}`);
  return `${parts.join(", ")}.`;
}

export function topRowDrains(row: HourRow): { label: string; value: number }[] {
  if (!row.factors) return [];
  const entries: { label: string; value: number }[] = [
    { label: "Layar", value: row.factors.layar },
    { label: "Tugas", value: row.factors.tugas },
    { label: "Bising", value: row.factors.bising },
    { label: "Lelah", value: row.factors.lelah },
    { label: "Dasar tubuh", value: row.factors.dasar },
  ];
  return entries
    .filter((e) => e.value >= 0.3)
    .sort((a, b) => b.value - a.value)
    .slice(0, 2);
}

/** Jam kelipatan 15 menit (0, 0.25, ..., 23.75) untuk TimeInput. */
export const QUARTER_HOUR_OPTIONS: number[] = Array.from(
  { length: 96 },
  (_, i) => i * 0.25,
);
