/**
 * Pembangkit bentuk organik "Percikan energi" (DESIGN.md §4.9).
 * Berasal dari air di dalam baterai Betra — tepi cair bergelombang halus
 * lewat kurva Catmull-Rom → kubik Bézier tertutup, deterministik per seed.
 */

export type SplashZone = "segar" | "cukup" | "lelah" | "habis";

export interface SplashDrop {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
  driftPx: number;
  delaySec: number;
}

/** PRNG deterministik (Mulberry32) agar hasil SSR dan klien selalu identik. */
function mulberry32(seed: number): () => number {
  let state = Math.trunc(Number.isFinite(seed) ? seed : 1) >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Menghasilkan path SVG organik tertutup (`M ... C ... Z`) di dalam viewBox `0 0 200 200`.
 * Semua seed dengan jumlah `points` sama menghasilkan jumlah segmen kubik yang sama
 * sehingga aman untuk morf `d` yang halus di Motion.
 */
export function splashPath(
  seed: number,
  points = 7,
  wobble = 0.28,
): string {
  const count = Math.max(4, Math.min(16, Math.round(Number.isFinite(points) ? points : 7)));
  const safeWobble = Math.max(0, Math.min(0.45, Number.isFinite(wobble) ? wobble : 0.28));
  const rand = mulberry32(seed);

  const cx = 100;
  const cy = 100;
  const baseR = 58;
  const phase = rand() * Math.PI * 2;
  const stretchX = 1.06 + (rand() - 0.5) * 0.16;
  const stretchY = 0.94 + (rand() - 0.5) * 0.16;

  const verts: { x: number; y: number }[] = [];
  for (let i = 0; i < count; i++) {
    const theta = phase + (i / count) * Math.PI * 2;
    const jitter = (rand() * 2 - 1) * safeWobble;
    const harmonic = Math.sin(theta * 2 + phase * 0.7) * (safeWobble * 0.35);
    const r = baseR * (1 + jitter + harmonic);
    verts.push({
      x: round2(cx + Math.cos(theta) * r * stretchX),
      y: round2(cy + Math.sin(theta) * r * stretchY),
    });
  }

  const segs: string[] = [`M ${verts[0].x} ${verts[0].y}`];
  for (let i = 0; i < count; i++) {
    const p0 = verts[(i - 1 + count) % count];
    const p1 = verts[i];
    const p2 = verts[(i + 1) % count];
    const p3 = verts[(i + 2) % count];

    const c1x = round2(p1.x + (p2.x - p0.x) / 6);
    const c1y = round2(p1.y + (p2.y - p0.y) / 6);
    const c2x = round2(p2.x - (p3.x - p1.x) / 6);
    const c2y = round2(p2.y - (p3.y - p1.y) / 6);

    segs.push(`C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`);
  }
  segs.push("Z");

  return segs.join(" ");
}

/**
 * Menghasilkan 1–3 tetes air kecil terlepas di sekitar badan percikan utama
 * di dalam viewBox `0 0 200 200`.
 */
export function splashDrops(seed: number, count?: number): SplashDrop[] {
  const rand = mulberry32(Math.trunc(Number.isFinite(seed) ? seed : 1) * 31 + 17);
  const dropCount =
    count !== undefined
      ? Math.max(1, Math.min(3, Math.round(count)))
      : 2 + Math.floor(rand() * 2);

  const baseAngle = rand() * Math.PI * 2;
  const drops: SplashDrop[] = [];
  for (let i = 0; i < dropCount; i++) {
    const angle = baseAngle + i * ((Math.PI * 2) / dropCount) + (rand() - 0.5) * 0.55;
    const dist = 74 + rand() * 14;
    const rx = round2(4.2 + rand() * 4.4);
    const ry = round2(rx * (0.72 + rand() * 0.42));
    drops.push({
      cx: round2(Math.max(14, Math.min(186, 100 + Math.cos(angle) * dist))),
      cy: round2(Math.max(14, Math.min(186, 100 + Math.sin(angle) * dist))),
      rx,
      ry,
      rot: round2((angle * 180) / Math.PI),
      driftPx: round2(4 + rand() * 4),
      delaySec: round2(-(rand() * 6)),
    });
  }
  return drops;
}

