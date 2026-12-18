import { caffeineAt, clamp, rel, type Zone } from "@/lib/engine/engine";

/**
 * Utilitas murni "Lapisan Bit" (DESIGN.md §4.10):
 * - Satu bahasa visual ambient turunan matriks LED baterai 24 sel.
 * - Semua fungsi deterministik (PRNG berbasis seed, tanpa Math.random),
 *   sehingga aman dari hydration mismatch dan mudah diuji dengan Vitest.
 */

export type AmbientZone = "segar" | "cukup" | "lelah" | "habis";

export type BitFieldVariant = "idle" | "decay" | "ticks" | "progress";

export interface IdleBitSlot {
  id: number;
  /** Posisi horizontal (%) di dalam kartu, difokuskan pada tepi & ruang kosong. */
  xPct: number;
  /** Posisi vertikal (%) di dalam kartu. */
  yPct: number;
  /** Durasi siklus menyala-padam dalam detik (3–6 detik). */
  durationSec: number;
  /** Jeda awal animasi dalam detik agar tidak menyala serempak. */
  delaySec: number;
  /** Ukuran bit LED dalam piksel (3 atau 4px). */
  sizePx: number;
}

export interface BitColumn {
  index: number;
  /** Intensitas ternormalisasi [0, 1]. */
  intensity: number;
  /** Menandai ujung aktif yang berkedip pelan (dipakai varian `progress`). */
  head?: boolean;
  /** Menandai kolom bermuatan tinggi (mis. tugas berat pada varian `ticks`). */
  heavy?: boolean;
}

export interface ConstellationBit {
  id: number;
  /** Koordinat X dalam viewBox 0..320. */
  x: number;
  /** Koordinat Y dalam viewBox 0..140. */
  y: number;
  /** Ukuran kotak bit dalam satuan viewBox (2.2..3.4). */
  size: number;
  /** Opasitas dasar (0.28..0.68). */
  baseOpacity: number;
  /** Durasi kelip pelan (4.5..8.5 detik). */
  durationSec: number;
  /** Jeda awal animasi (detik). */
  delaySec: number;
}

export type DecayColumnInput = {
  kind: "decay";
  entries: { time: number; mg: number }[];
  wakeHour: number;
  bedTime: number;
  nowClock: number;
  halfLifeEff: number;
  columns?: number;
};

export type TicksColumnInput = {
  kind: "ticks";
  wakeHour: number;
  bedTime: number;
  ticks: { clock: number; weight?: number; heavy?: boolean }[];
  columns?: number;
};

export type ProgressColumnInput = {
  kind: "progress";
  wakeHour: number;
  bedTime: number;
  nowClock: number;
  columns?: number;
};

export type AmbientColumnInput =
  | DecayColumnInput
  | TicksColumnInput
  | ProgressColumnInput;

export function zoneToAmbientZone(
  zone: Zone | null | undefined,
  fallback: AmbientZone = "segar",
): AmbientZone {
  switch (zone) {
    case "Puncak":
      return "segar";
    case "Stabil":
      return "cukup";
    case "Rendah":
      return "lelah";
    case "Kritis":
      return "habis";
    default:
      return fallback;
  }
}

export function ambientZoneVar(zone: AmbientZone): string {
  switch (zone) {
    case "segar":
      return "var(--cell-segar)";
    case "cukup":
      return "var(--cell-cukup)";
    case "lelah":
      return "var(--cell-lelah)";
    case "habis":
      return "var(--cell-habis)";
  }
}

/** Hash deterministik FNV-1a 32-bit dari seed string/angka. */
export function hashSeed(seed: string | number): number {
  const str = String(seed);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Generator pseudo-acak deterministik Mulberry32. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Menghasilkan 5–8 bit menyala deterministik untuk varian `idle`.
 * Posisi diarahkan ke tepi kanan, sudut kanan atas, dan tepi bawah kartu
 * agar selalu tenang dan tidak mengganggu keterbacaan teks di kiri/tengah.
 */
export function idleBitSlots(
  seed: string | number,
  requestedCount?: number,
): IdleBitSlot[] {
  const rand = mulberry32(hashSeed(seed) || 1);
  const count = clamp(
    Math.round(requestedCount ?? 5 + Math.floor(rand() * 4)),
    1,
    8,
  );

  // Zona tepi & pinggiran kartu yang lapang — menghindari teks judul/label di kiri & kanan atas
  const edgeZones: [number, number, number, number][] = [
    [93, 97, 28, 56], // tepi paling kanan tengah
    [92, 97, 62, 86], // tepi paling kanan bawah
    [66, 94, 86, 95], // pita bawah kanan
    [34, 62, 87, 95], // pita bawah tengah
    [6, 30, 87, 95], // pita bawah kiri
    [46, 68, 5, 11], // pita atas tengah-kanan (bebas dari judul & label pojok)
    [74, 92, 88, 95], // sudut bawah kanan
    [93, 97, 42, 74], // pinggir kanan bawah
  ];

  const slots: IdleBitSlot[] = [];
  for (let i = 0; i < count; i++) {
    const [xMin, xMax, yMin, yMax] = edgeZones[i % edgeZones.length];
    const xPct = Number((xMin + rand() * (xMax - xMin)).toFixed(1));
    const yPct = Number((yMin + rand() * (yMax - yMin)).toFixed(1));
    const durationSec = Number((3.2 + rand() * 2.6).toFixed(2)); // 3.2–5.8s
    const delaySec = Number((rand() * 4.2).toFixed(2));
    const sizePx = rand() > 0.55 ? 4 : 3;
    slots.push({ id: i, xPct, yPct, durationSec, delaySec, sizePx });
  }
  return slots;
}

/**
 * Fungsi pemetaan data → kolom bit LED untuk varian pembawa data (`decay`, `ticks`, `progress`).
 * Menggunakan `caffeineAt` dan `rel` langsung dari mesin energi CircaDay tanpa rumus duplikat.
 */
export function dataToColumns(input: AmbientColumnInput): BitColumn[] {
  if (input.kind === "decay") {
    const columns = clamp(Math.round(input.columns ?? 12), 4, 24);
    const awakeSpan = rel(input.bedTime, input.wakeHour) || 16;
    const nowRel = rel(input.nowClock, input.wakeHour);
    const startRel = nowRel < awakeSpan ? nowRel : Math.max(0, awakeSpan - 6);
    const span = Math.max(1, awakeSpan - startRel);
    const halfLife = Math.max(1, input.halfLifeEff);

    const relEntries: [number, number][] = input.entries.map((e) => [
      rel(e.time, input.wakeHour),
      Math.max(0, e.mg),
    ]);

    const rawValues: number[] = [];
    let peak = 0;
    for (let i = 0; i < columns; i++) {
      const frac = columns === 1 ? 0 : i / (columns - 1);
      const h = startRel + frac * span;
      const mg = caffeineAt(h, relEntries, halfLife);
      rawValues.push(mg);
      if (mg > peak) peak = mg;
    }

    if (peak <= 0.01) {
      return rawValues.map((_, index) => ({ index, intensity: 0 }));
    }

    // Skala acuan 120 mg agar 1 cangkir terasa tenang dan tambahan kopi membuat kanan lebih padat
    const normBase = Math.max(120, peak);
    return rawValues.map((mg, index) => ({
      index,
      intensity: Number(clamp(mg / normBase, 0, 1).toFixed(3)),
    }));
  }

  if (input.kind === "ticks") {
    const columns = clamp(Math.round(input.columns ?? 24), 6, 24);
    const awakeSpan = rel(input.bedTime, input.wakeHour) || 16;
    const cols: BitColumn[] = Array.from({ length: columns }, (_, index) => ({
      index,
      intensity: 0,
      heavy: false,
    }));

    for (const tick of input.ticks) {
      if (!Number.isFinite(tick.clock)) continue;
      const r = rel(tick.clock, input.wakeHour);
      // Batasi ke rentang jam bangun→tidur (+toleransi 1 jam sesudah tidur)
      const normalized =
        r <= awakeSpan + 1 ? clamp(r / awakeSpan, 0, 1) : r / 24;
      const idx = clamp(Math.round(normalized * (columns - 1)), 0, columns - 1);
      const w = clamp(tick.weight ?? 0.7, 0.2, 1);
      const prev = cols[idx];
      const nextIntensity =
        prev.intensity === 0 ? w : clamp(Math.max(prev.intensity, w) + 0.15, 0, 1);
      cols[idx] = {
        index: idx,
        intensity: Number(nextIntensity.toFixed(3)),
        heavy: Boolean(prev.heavy || tick.heavy),
      };
    }

    return cols;
  }

  // kind === "progress"
  const columns = clamp(Math.round(input.columns ?? 24), 6, 24);
  const awakeSpan = rel(input.bedTime, input.wakeHour) || 16;
  const nowRel = rel(input.nowClock, input.wakeHour);
  // Jam setelah tidur (lewat awakeSpan tetapi masih < 22 jam dari bangun) = sudah mencapai 100% hari terjaga
  const progressRatio =
    nowRel <= awakeSpan
      ? clamp(nowRel / awakeSpan, 0, 1)
      : nowRel < 22
        ? 1
        : 0;
  const headIdx = clamp(
    Math.floor(progressRatio * (columns - 1)),
    0,
    columns - 1,
  );

  return Array.from({ length: columns }, (_, index) => {
    if (index < headIdx) {
      const ramp = 0.45 + (index / Math.max(1, headIdx)) * 0.35;
      return { index, intensity: Number(ramp.toFixed(3)), head: false };
    }
    if (index === headIdx) {
      return { index, intensity: 1, head: true };
    }
    return { index, intensity: 0.12, head: false };
  });
}

/**
 * Menghasilkan 20–30 titik bit LED membentuk kurva sirkadian 24 jam samar
 * untuk `BitConstellation` di ruang kosong luar kartu.
 */
export function circadianConstellationBits(
  seed: number = 1,
  requestedCount: number = 26,
): ConstellationBit[] {
  const count = clamp(Math.round(requestedCount), 20, 30);
  const rand = mulberry32(hashSeed(`constellation:${seed}`) || 7);
  const bits: ConstellationBit[] = [];

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1); // 0..1 mewakili 24 jam
    // Kurva sirkadian dua harmonik: naik pagi, lekuk siang, bahu sore, turun malam
    const wave =
      0.52 +
      0.3 * Math.sin(t * Math.PI * 2 - 0.55) +
      0.13 * Math.sin(t * Math.PI * 4 + 0.9);
    const jitterX = (rand() - 0.5) * 6;
    const jitterY = (rand() - 0.5) * 14;
    const x = Number(clamp(14 + t * 292 + jitterX, 8, 312).toFixed(1));
    const y = Number(clamp(124 - wave * 102 + jitterY, 10, 130).toFixed(1));
    const size = Number((2.2 + rand() * 1.2).toFixed(1));
    const baseOpacity = Number((0.28 + rand() * 0.38).toFixed(2));
    const durationSec = Number((4.6 + rand() * 3.8).toFixed(2));
    const delaySec = Number((rand() * 5.2).toFixed(2));
    bits.push({ id: i, x, y, size, baseOpacity, durationSec, delaySec });
  }

  return bits;
}

/** Jitter siklus ScanSweep deterministik (±2 detik sekitar 9 detik). */
export function scanSweepCycleSec(seed: string | number = "stage"): number {
  const rand = mulberry32(hashSeed(`sweep:${seed}`) || 3);
  return Number((7 + rand() * 4).toFixed(2)); // 7.0–11.0 detik (9 ± 2s)
}

export type BitDividerVariant = "pulse" | "ruler" | "horizon";

/**
 * Mengubah kolom intensitas kafein (`dataToColumns({ kind: "decay" })`) menjadi
 * path kurva SVG mulus (garis atas + area bawah) tanpa bintik/kotak pecah.
 */
export function decayCurvePaths(
  columns: BitColumn[],
  width: number = 240,
  height: number = 40,
): { linePath: string; areaPath: string; hasData: boolean } {
  if (columns.length < 2) {
    return { linePath: "", areaPath: "", hasData: false };
  }
  const maxVal = Math.max(...columns.map((c) => c.intensity));
  if (maxVal <= 0.01) {
    return { linePath: "", areaPath: "", hasData: false };
  }

  const padBottom = 2;
  const usableH = Math.max(8, height - padBottom - 4);
  const pts = columns.map((col, idx) => {
    const x = (idx / (columns.length - 1)) * width;
    const y = height - padBottom - clamp(col.intensity, 0, 1) * usableH;
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  // Kurva halus dengan midpoint quadratic Bezier
  let linePath = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = Number(((pts[i].x + pts[i + 1].x) / 2).toFixed(1));
    const my = Number(((pts[i].y + pts[i + 1].y) / 2).toFixed(1));
    linePath += ` Q ${pts[i].x} ${pts[i].y} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  linePath += ` T ${last.x} ${last.y}`;

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  return { linePath, areaPath, hasData: true };
}

