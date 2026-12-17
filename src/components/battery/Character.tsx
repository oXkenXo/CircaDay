"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import type { Zone } from "@/lib/engine/engine";
import { ZONE_LABEL } from "@/lib/format";
import { EASE_IN_OUT, SPRING_BOUNCY, useTabVisible } from "@/lib/motion";

export type CharacterExpression =
  | "Segar"
  | "Cukup"
  | "Lelah"
  | "Habis"
  | "Lega"
  | "Kaget"
  | "Berpikir"
  | "Malu";

interface CharacterProps {
  zone: Zone;
  /** Energi 0–100 */
  fill: number;
  /** Tinggi SVG dalam px (200 hero landing, 144 panggung, 112 kosong, 88 mobile, 24 logo) */
  size?: number;
  /** Paksa ekspresi tertentu (mis. Berpikir saat AI memuat, Malu saat kata sandi difokus, atau galeri) */
  expression?: CharacterExpression;
  /** Aktifkan mata mengikuti kursor (M13, pointer halus desktop >= 64px) */
  followCursor?: boolean;
  /** Aktifkan napas lembut 4 dtk (M11, hanya hero landing & panggung /hari-ini) */
  breathing?: boolean;
  /** Aktifkan kedip acak 4–7 dtk (M10, aktif otomatis di >= 64px) */
  blinking?: boolean;
  /** Kompatibilitas prop lama: menutup mata = ekspresi Malu */
  eyesClosed?: boolean;
  /** Apakah tokoh duduk di atas panggung gelap (memastikan tutup atas kontras di stage) */
  onStage?: boolean;
  /** Aktifkan simulasi air bit-glow 60fps (otomatis nonaktif di ukuran kecil / reduced motion) */
  reactiveLiquid?: boolean;
  className?: string;
}

// Grid padat 20 × 30 = 600 bit menyala penuh edge-to-edge di dalam kanvas baterai (0 beban DOM)
const GRID_COLS = 20;
const GRID_ROWS = 30;

// Matriks Bayer 4×4 untuk gradasi piksel bit yang rapi di puncak ombak
const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

const BAYER_NORM = Array.from({ length: GRID_ROWS }, (_, r) =>
  Array.from({ length: GRID_COLS }, (_, c) => (BAYER_4[r % 4][c % 4] + 0.5) / 16),
);

const ZONE_COLOR_TOKEN: Record<Zone, { light: string; stage: string }> = {
  Puncak: { light: "--cell-segar", stage: "--stage-segar" },
  Stabil: { light: "--cell-cukup", stage: "--stage-cukup" },
  Rendah: { light: "--cell-lelah", stage: "--stage-lelah" },
  Kritis: { light: "--accent", stage: "--accent" },
};

const ZONE_FILL_VAR: Record<Zone, string> = {
  Puncak: "var(--cell-segar)",
  Stabil: "var(--cell-cukup)",
  Rendah: "var(--cell-lelah)",
  Kritis: "var(--accent)",
};

function zoneToExpression(zone: Zone): CharacterExpression {
  switch (zone) {
    case "Puncak":
      return "Segar";
    case "Stabil":
      return "Cukup";
    case "Rendah":
      return "Lelah";
    case "Kritis":
      return "Habis";
  }
}

const MOUTH_PATH: Record<Exclude<CharacterExpression, "Kaget">, string> = {
  Segar: "M 34 67 C 39 77 53 77 58 67",
  Cukup: "M 38 69 C 42 74 50 74 54 69",
  Lelah: "M 39 71 C 43 71 49 71 53 71",
  Habis: "M 40 72 C 43 72 49 72 52 72",
  Lega: "M 33 66 C 38 78 54 78 59 66",
  Berpikir: "M 39 72 C 43 71 49 69 53 68",
  Malu: "M 38 69 C 42 74 50 74 54 69",
};

const CURVE_EYE_LEFT: Partial<Record<CharacterExpression, string>> = {
  Lelah: "M 28 56 Q 34 56 40 56",
  Habis: "M 28 55 Q 34 61 40 55",
  Lega: "M 28 57 Q 34 50 40 57",
  Malu: "M 28 56 Q 34 59 40 56",
};

const CURVE_EYE_RIGHT: Partial<Record<CharacterExpression, string>> = {
  Lelah: "M 52 56 Q 58 56 64 56",
  Habis: "M 52 55 Q 58 61 64 55",
  Lega: "M 52 57 Q 58 50 64 57",
  Malu: "M 52 56 Q 58 59 64 56",
};

function injectSplash(
  colsV: number[],
  centerIdx: number,
  strength: number,
  radius = 3.0,
) {
  for (let i = 0; i < GRID_COLS; i++) {
    const d = Math.abs(i - centerIdx);
    if (d <= radius + 1.5) {
      const w = Math.exp(-(d * d) / (radius * 1.4));
      colsV[i] = Math.max(-280, Math.min(280, colsV[i] + strength * w));
    }
  }
}

function injectSloshMomentum(colsV: number[], impulse: number) {
  for (let i = 0; i < GRID_COLS; i++) {
    const u = (i / (GRID_COLS - 1)) * 2 - 1;
    colsV[i] = Math.max(-280, Math.min(280, colsV[i] - u * impulse));
  }
}

function parseCssColorToRgb(color: string): [number, number, number] | null {
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1];
    if (h.length === 3) {
      return [
        parseInt(h[0] + h[0], 16),
        parseInt(h[1] + h[1], 16),
        parseInt(h[2] + h[2], 16),
      ];
    }
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
  const rgb = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  }
  return null;
}

function readZoneColors(zone: Zone, onStage: boolean) {
  if (typeof window === "undefined") {
    return {
      main: "currentColor",
      highlight: "currentColor",
      rgb: null as [number, number, number] | null,
    };
  }
  const styles = getComputedStyle(document.documentElement);
  const tok = ZONE_COLOR_TOKEN[zone];
  const main =
    styles.getPropertyValue(onStage ? tok.stage : tok.light).trim() ||
    styles.getPropertyValue(tok.light).trim() ||
    "currentColor";
  const highlight =
    styles.getPropertyValue("--on-stage").trim() ||
    styles.getPropertyValue("--surface").trim() ||
    "white";
  return { main, highlight, rgb: parseCssColorToRgb(main) };
}

/**
 * Render 600 bit kotak-kotak menyala (20×30) penuh edge-to-edge di kanvas DPR-tajam.
 * 100% murni kumpulan bit (tanpa blok cairan datar) dengan gradasi Bayer 4×4 + pendar di puncak ombak.
 */
function drawGlowingBitsFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  surfNormByCol: readonly number[], // 0 (atas penuh) .. 1 (dasar kosong) per kolom 0..19
  velByCol: readonly number[],
  phase: number,
  mainColor: string,
  highlightColor: string,
  animateGlow: boolean,
) {
  ctx.clearRect(0, 0, w, h);

  const cellW = w / GRID_COLS;
  const cellH = h / GRID_ROWS;
  const gapX = Math.max(0.75, cellW * 0.2);
  const gapY = Math.max(0.75, cellH * 0.2);
  const bitW = Math.max(1.4, cellW - gapX);
  const bitH = Math.max(1.4, cellH - gapY);
  const offX = gapX * 0.5;
  const offY = gapY * 0.5;

  // Lapisan 1: pendar dasar sangat lembut di belakang kumpulan bit (mengikat matriks jadi bercahaya)
  let avgSurf = 0;
  for (let c = 0; c < GRID_COLS; c++) avgSurf += surfNormByCol[c];
  avgSurf /= GRID_COLS;

  const baseTopY = Math.max(0, Math.min(h, avgSurf * h));
  if (baseTopY < h) {
    const bgGrad = ctx.createLinearGradient(0, Math.max(0, baseTopY - cellH * 2), 0, h);
    bgGrad.addColorStop(0, "transparent");
    bgGrad.addColorStop(0.35, mainColor);
    bgGrad.addColorStop(1, mainColor);
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, Math.max(0, baseTopY - cellH * 2), w, h - Math.max(0, baseTopY - cellH * 2));
    ctx.restore();
  }

  // Lapisan 2: bit inti (tanpa shadowBlur demi 60fps super ringan)
  ctx.fillStyle = mainColor;
  ctx.shadowBlur = 0;

  // Kumpulkan bit puncak & percikan untuk diberi efek pendar glow di Lapisan 3
  const glowList: { x: number; y: number; alpha: number; core: boolean }[] = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    const rowCenterNorm = (r + 0.5) / GRID_ROWS;
    const py = r * cellH + offY;

    for (let c = 0; c < GRID_COLS; c++) {
      const surfNorm = surfNormByCol[c];
      const depth = rowCenterNorm - surfNorm; // > 0 di bawah permukaan ombak
      const splashBoost = animateGlow ? Math.min(0.16, Math.abs(velByCol[c]) / 520) : 0;

      // Terlalu jauh di atas ombak -> kosong
      if (depth < -0.1 - splashBoost) continue;

      const bayer = BAYER_NORM[r][c];
      const px = c * cellW + offX;

      if (depth >= 0.22) {
        // Bagian dalam penuh edge-to-edge: gelombang gradasi berjalan naik secara diagonal (hidup, bukan batu bata kaku!)
        const flowA = animateGlow
          ? Math.sin(r * 0.38 + phase * 1.85 - c * 0.26)
          : Math.sin(r * 0.38 - c * 0.26);
        const flowB = animateGlow
          ? Math.cos(r * 0.24 + phase * 1.15 + c * 0.34)
          : Math.cos(r * 0.24 + c * 0.34);
        const waveGrad = (flowA * 0.65 + flowB * 0.35 + 1) * 0.5; // 0..1 gradasi mengalir ke atas

        // Kolom spark naik halus dari dasar ke permukaan
        const sparkPos = animateGlow
          ? ((GRID_ROWS - 1) - ((phase * 5.5 + (c * 7) % GRID_ROWS) % GRID_ROWS))
          : -99;
        const sparkHit = animateGlow && Math.abs(r - sparkPos) < 1.1 && (c % 3 === 0);

        const alpha = Math.max(
          0.46,
          Math.min(1, 0.52 + waveGrad * 0.44 + (sparkHit ? 0.14 : 0) - bayer * 0.08),
        );
        ctx.globalAlpha = alpha;
        ctx.fillRect(px, py, bitW, bitH);

        // Puncak gelombang gradasi yang berjalan + spark naik diberi inti kilau terang menyala!
        if (sparkHit || (waveGrad > 0.76 && bayer < 0.55)) {
          glowList.push({
            x: px,
            y: py,
            alpha: sparkHit ? 0.92 : (waveGrad - 0.7) * 2.2,
            core: true,
          });
        }
      } else {
        // Zona gradasi permukaan ombak (-0.10 .. +0.22): dither Bayer 4×4 + gelombang hidup + bit percikan glow!
        const surfWave = animateGlow
          ? 0.06 * Math.sin(r * 0.5 + phase * 2.1 - c * 0.3)
          : 0;
        const density = Math.max(
          0,
          Math.min(1, (depth + 0.085 + splashBoost + surfWave) / 0.305),
        );
        if (density <= bayer) continue;

        const strength = Math.min(1, (density - bayer) * 2.5 + 0.34);
        const alpha = Math.min(1, 0.48 + strength * 0.52);
        ctx.globalAlpha = alpha;
        ctx.fillRect(px, py, bitW, bitH);

        // Bit dekat puncak ombak atau melompat saat percikan mendapat pendar glow!
        if (depth < 0.095) {
          glowList.push({
            x: px,
            y: py,
            alpha: Math.min(0.95, 0.48 + strength * 0.45),
            core: depth < 0.04,
          });
        }
      }
    }
  }

  // Lapisan 3: pendar glow terkendali hanya pada bit permukaan/percikan (~30–65 bit → <0.1ms!)
  if (glowList.length > 0) {
    ctx.save();
    ctx.shadowColor = mainColor;
    ctx.shadowBlur = Math.max(3, cellW * 1.45);
    ctx.fillStyle = mainColor;
    for (let i = 0; i < glowList.length; i++) {
      const g = glowList[i];
      ctx.globalAlpha = g.alpha * 0.72;
      ctx.fillRect(g.x, g.y, bitW, bitH);
    }

    // Inti kilau terang 1px di atas bit puncak (gaya LED backlit tajam)
    ctx.shadowBlur = 0;
    ctx.fillStyle = highlightColor;
    for (let i = 0; i < glowList.length; i++) {
      const g = glowList[i];
      if (!g.core) continue;
      ctx.globalAlpha = g.alpha * 0.48;
      ctx.fillRect(g.x + bitW * 0.15, g.y + bitH * 0.12, bitW * 0.7, bitH * 0.45);
    }
    ctx.restore();
  }

  ctx.globalAlpha = 1;
}

/**
 * Tokoh baterai CircaDay v2 (DESIGN.md v2 bagian 8 & 9.2):
 * - Isi 100% kumpulan 600 bit menyala (20×30) di kanvas DPR-tajam penuh edge-to-edge
 * - Fisika air dangkal 1D (20 kolom) + gradasi Bayer 4×4 + pendar puncak ombak
 * - 8 ekspresi dengan morf diam di tempat (tanpa remount SVG), M10 kedip, M11 napas, M12 reaksi, M13 tatapan 60fps.
 */
export function Character({
  zone,
  fill,
  size = 144,
  expression,
  followCursor = false,
  breathing = false,
  blinking = true,
  eyesClosed = false,
  onStage = false,
  reactiveLiquid,
  className = "",
}: CharacterProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const bodyWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const eyesGroupRef = useRef<SVGGElement | null>(null);
  const mouthGroupRef = useRef<SVGGElement | null>(null);
  const clipId = useId();
  const reduced = useReducedMotion();
  const tabVisible = useTabVisible();
  const [isBlinking, setIsBlinking] = useState(false);
  const [perfFallback, setPerfFallback] = useState(false);
  const [inViewport, setInViewport] = useState(true);

  // G6: Jeda rAF & listener kursor saat tokoh berada di luar viewport agar 60fps terjaga
  useEffect(() => {
    if (size <= 24 || typeof IntersectionObserver === "undefined") return;
    const el = wrapRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInViewport(entry.isIntersecting);
      },
      { rootMargin: "140px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [size]);

  // Deteksi perangkat sangat lambat (CPU <= 2 core) untuk fallback otomatis — jangan hentikan karena Data Saver
  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const lowCpu =
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 2;
    if (lowCpu) {
      const t = setTimeout(() => setPerfFallback(true), 0);
      return () => clearTimeout(t);
    }
  }, []);

  // Skala 0..1 penuh (0% = 0.06 agar tetap terlihat, 100% = 1.0 penuh sampai tepi atas)
  const clampedFill = Math.max(0.06, Math.min(1, fill / 100));
  const targetSurfNorm = Number((1 - clampedFill).toFixed(4));
  const useCanvasBits = size >= 48;
  const useLiquidSim =
    (reactiveLiquid ?? size >= 64) &&
    !reduced &&
    !perfFallback &&
    tabVisible &&
    inViewport &&
    useCanvasBits;

  // M12: Deteksi perubahan fill >= 5 poin atau goyangan kursor/ketukan untuk reaksi sesaat Lega / Kaget
  const [reactionState, setReactionState] = useState<{
    prevFill: number;
    tempExpr: "Lega" | "Kaget" | null;
    pulse: number;
  }>({ prevFill: fill, tempExpr: null, pulse: 0 });

  if (Math.abs(fill - reactionState.prevFill) >= 5) {
    const delta = fill - reactionState.prevFill;
    setReactionState({
      prevFill: fill,
      tempExpr: delta >= 5 ? "Lega" : "Kaget",
      pulse: reactionState.pulse + 1,
    });
  } else if (fill !== reactionState.prevFill) {
    setReactionState((prev) => ({ ...prev, prevFill: fill }));
  }

  useEffect(() => {
    if (!reactionState.tempExpr) return;
    const ms = reactionState.tempExpr === "Lega" ? 1200 : 900;
    const timer = setTimeout(() => {
      setReactionState((prev) => ({ ...prev, tempExpr: null }));
    }, ms);
    return () => clearTimeout(timer);
  }, [reactionState.tempExpr, reactionState.pulse]);

  const hideFace = size <= 24;
  const activeExpr: CharacterExpression =
    eyesClosed
      ? "Malu"
      : expression ?? reactionState.tempExpr ?? zoneToExpression(zone);

  const canFollow =
    (followCursor || useLiquidSim) &&
    !reduced &&
    tabVisible &&
    inViewport &&
    size >= 64;

  // Fisika terpadu 60fps: 20 kolom air dangkal 1D + tatapan 60fps + badan condong (0 re-render)
  const physRef = useRef({
    curSurf: targetSurfNorm,
    targetSurf: targetSurfNorm,
    surfVel: 0,
    phase: 0.5,
    colsH: new Array<number>(GRID_COLS).fill(0), // offset dalam satuan px internal (0..102)
    colsV: new Array<number>(GRID_COLS).fill(0),
    prevFill: fill,
    // Warna token tercache + interpolasi RGB mulus 220ms saat ganti zona/ekspresi (DESIGN 9.5)
    mainColor: "currentColor",
    highlightColor: "white",
    curRgb: null as [number, number, number] | null,
    targetRgb: null as [number, number, number] | null,
    // Tatapan mata & mulut
    eyeX: 0,
    eyeY: 0,
    eyeVx: 0,
    eyeVy: 0,
    targetEyeX: 0,
    targetEyeY: 0,
    // Badan (condong, squish di tempat, hover scale)
    bodyRot: 0,
    bodyRotVel: 0,
    targetBodyRot: 0,
    bodyX: 0,
    bodyXVel: 0,
    targetBodyX: 0,
    bodyScale: 1,
    bodyScaleVel: 0,
    hovering: false,
    // Pelacakan kursor untuk percikan lokal & goyang kursor
    lastWinX: null as number | null,
    lastWinY: null as number | null,
    lastDir: 0,
    wiggleEnergy: 0,
    wiggleCooldownUntil: 0,
    activeExprRef: activeExpr,
    allowAutoReact: !eyesClosed && size >= 64,
  });

  // Sinkronkan warna token & picu percikan saat fill / zona / tema berubah
  useEffect(() => {
    const s = physRef.current;
    s.activeExprRef = activeExpr;
    s.allowAutoReact = !eyesClosed && size >= 64;
    s.targetSurf = targetSurfNorm;

    const refreshColors = () => {
      const c = readZoneColors(zone, onStage);
      s.mainColor = c.main;
      s.highlightColor = c.highlight;
      if (c.rgb) {
        s.targetRgb = c.rgb;
        if (!s.curRgb) {
          s.curRgb = [c.rgb[0], c.rgb[1], c.rgb[2]];
        }
      }
    };
    refreshColors();

    const delta = fill - s.prevFill;
    if (Math.abs(delta) >= 1) {
      const dir = delta > 0 ? 1 : -1;
      const mag = Math.min(1, Math.abs(delta) / 22);
      injectSplash(s.colsV, Math.floor(GRID_COLS / 2), -dir * (75 + mag * 95), 4.2);
      injectSloshMomentum(s.colsV, dir * (44 + mag * 56));
      s.bodyScaleVel += dir > 0 ? 0.5 : -0.4;
      s.prevFill = fill;
    }

    // Ikuti perubahan tema Siang ↔ Malam secara langsung pada kanvas
    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        refreshColors();
        // Gambar ulang satu frame statis jika simulasi rAF sedang diam
        if (!useLiquidSim && canvasRef.current) {
          const ctx = canvasRef.current.getContext("2d");
          if (ctx) {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const w = canvasRef.current.width / dpr;
            const h = canvasRef.current.height / dpr;
            const flat = new Array<number>(GRID_COLS).fill(targetSurfNorm);
            const zeroV = new Array<number>(GRID_COLS).fill(0);
            drawGlowingBitsFrame(ctx, w, h, flat, zeroV, 0.5, s.mainColor, s.highlightColor, false);
          }
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    }

    return () => observer?.disconnect();
  }, [activeExpr, eyesClosed, fill, onStage, size, targetSurfNorm, useLiquidSim, zone]);

  // Siapkan ukuran DPR kanvas + gambar frame statis bila rAF tidak aktif (galeri 72px / reduced motion)
  useEffect(() => {
    if (!useCanvasBits) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    const cssW = Math.max(24, Math.round((size * 70) / 128));
    const cssH = Math.max(36, Math.round((size * 102) / 128));
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const s = physRef.current;
    const c = readZoneColors(zone, onStage);
    s.mainColor = c.main;
    s.highlightColor = c.highlight;

    if (!useLiquidSim) {
      const staticSurf = Array.from({ length: GRID_COLS }, (_, i) => {
        if (reduced) return targetSurfNorm;
        const u = (i / (GRID_COLS - 1)) * 2 - 1;
        return Math.max(0, Math.min(1, targetSurfNorm + Math.sin(u * Math.PI * 1.4 + 0.5) * 0.015));
      });
      const zeroV = new Array<number>(GRID_COLS).fill(0);
      drawGlowingBitsFrame(ctx, cssW, cssH, staticSurf, zeroV, 0.5, c.main, c.highlight, false);
    }
  }, [onStage, reduced, size, targetSurfNorm, useCanvasBits, useLiquidSim, zone]);

  // Pendengar kursor global: aduk air tepat di kolom kursor + tatapan 60fps + goyang kursor
  useEffect(() => {
    if (!canFollow || typeof window === "undefined") return;
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    if (!finePointer) return;

    const handleMove = (e: MouseEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;

      const s = physRef.current;
      const proximity = Math.max(0.18, 1 - Math.max(0, dist - 120) / 420);
      const lookRatio = Math.min(1, dist / 150);
      const isSleepy = s.activeExprRef === "Habis";
      const maxEyeX = isSleepy ? 2.6 : 5.2;
      const maxEyeY = isSleepy ? 1.8 : 3.8;

      if (s.activeExprRef === "Berpikir") {
        s.targetEyeX = -2.4 + (dx / dist) * 1.4 * lookRatio;
        s.targetEyeY = -2.4 + (dy / dist) * 1.0 * lookRatio;
      } else {
        s.targetEyeX = (dx / dist) * maxEyeX * lookRatio;
        s.targetEyeY = (dy / dist) * maxEyeY * lookRatio;
      }

      const leanX = Math.max(-1, Math.min(1, dx / 220)) * proximity;
      s.targetBodyRot = leanX * (s.hovering ? 6.0 : 3.8);
      s.targetBodyX = leanX * (s.hovering ? 3.8 : 2.2);

      if (s.lastWinX !== null && s.lastWinY !== null) {
        const vx = e.clientX - s.lastWinX;
        const vy = e.clientY - s.lastWinY;
        const absVx = Math.abs(vx);
        const speed = Math.hypot(vx, vy);

        const insideBox =
          e.clientX >= rect.left - 8 &&
          e.clientX <= rect.right + 8 &&
          e.clientY >= rect.top - 8 &&
          e.clientY <= rect.bottom + 8;

        if (insideBox && speed > 1.2 && rect.width > 0) {
          const fracX = (e.clientX - rect.left) / rect.width;
          const colIdx = Math.max(
            0,
            Math.min(GRID_COLS - 1, Math.round(((fracX - 0.12) / 0.76) * (GRID_COLS - 1))),
          );
          const verticalPush = Math.max(-135, Math.min(135, vy * 4.2));
          const wakeSplash = Math.min(95, absVx * 2.6) * (vy >= 0 ? 1 : -1);
          injectSplash(s.colsV, colIdx, verticalPush + wakeSplash * 0.6, 2.4);
          injectSloshMomentum(s.colsV, Math.max(-80, Math.min(80, vx * 2.1)));
        } else if (absVx > 1.2) {
          injectSloshMomentum(s.colsV, Math.max(-46, Math.min(46, vx * 0.9 * proximity)));
        }

        if (absVx > 1.2) {
          const boost = s.hovering ? 1.35 : proximity;
          s.bodyRotVel = Math.max(-90, Math.min(90, s.bodyRotVel + vx * 0.34 * boost));

          const dir = vx > 0 ? 1 : -1;
          if (s.lastDir !== 0 && dir !== s.lastDir && absVx > 6 && dist < 440) {
            s.wiggleEnergy = Math.min(4.5, s.wiggleEnergy + 1.05 * boost);
            injectSloshMomentum(s.colsV, dir * 64 * boost);
            const now = performance.now();
            if (
              s.wiggleEnergy >= 2.2 &&
              now > s.wiggleCooldownUntil &&
              s.allowAutoReact
            ) {
              s.wiggleCooldownUntil = now + 1500;
              s.wiggleEnergy = 0;
              s.bodyScaleVel += 0.55;
              const nextExpr: "Lega" | "Kaget" =
                s.activeExprRef === "Habis" || s.activeExprRef === "Lelah"
                  ? "Kaget"
                  : "Lega";
              setReactionState((prev) => ({
                ...prev,
                tempExpr: nextExpr,
                pulse: prev.pulse + 1,
              }));
            }
          }
          s.lastDir = dir;
        }
      }
      s.lastWinX = e.clientX;
      s.lastWinY = e.clientY;
    };

    const handleDocLeave = () => {
      const s = physRef.current;
      s.targetEyeX = 0;
      s.targetEyeY = 0;
      s.targetBodyRot = 0;
      s.targetBodyX = 0;
      s.lastWinX = null;
      s.lastWinY = null;
      s.hovering = false;
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleDocLeave);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseleave", handleDocLeave);
    };
  }, [canFollow]);

  // Loop 60fps terpadu: 20 kolom air dangkal 1D + 600 bit menyala di kanvas + wajah + badan
  useEffect(() => {
    if (!useLiquidSim && !canFollow) return;
    let rafId = 0;
    const startTs = performance.now();
    let lastTs = startTs;
    let slowStreak = 0;
    const leftD = new Array<number>(GRID_COLS).fill(0);
    const rightD = new Array<number>(GRID_COLS).fill(0);
    const surfNormByCol = new Array<number>(GRID_COLS).fill(0);

    const step = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      const dt = Math.min(0.04, Math.max(0.004, rawDt));
      lastTs = now;
      const s = physRef.current;

      // Penjaga kinerja aman untuk HP 30Hz (Low Power Mode): baru fallback jika macet berat < 12fps selama 45 frame beruntun setelah pemanasan 2 detik
      if (useLiquidSim && now - startTs > 2000) {
        if (rawDt > 0.085 && rawDt < 0.5) {
          slowStreak += 1;
          if (slowStreak >= 45) {
            setPerfFallback(true);
            return;
          }
        } else if (slowStreak > 0) {
          slowStreak -= 1;
        }
      }

      s.wiggleEnergy = Math.max(0, s.wiggleEnergy - dt * 1.45);

      // 1. Pegas mata & mulut 60fps
      const eyeDamp = Math.pow(0.025, dt);
      s.eyeVx = (s.eyeVx + (s.targetEyeX - s.eyeX) * 165 * dt) * eyeDamp;
      s.eyeVy = (s.eyeVy + (s.targetEyeY - s.eyeY) * 165 * dt) * eyeDamp;
      s.eyeX += s.eyeVx * dt;
      s.eyeY += s.eyeVy * dt;

      if (eyesGroupRef.current) {
        eyesGroupRef.current.setAttribute(
          "transform",
          `translate(${s.eyeX.toFixed(2)}, ${s.eyeY.toFixed(2)})`,
        );
      }
      if (mouthGroupRef.current) {
        mouthGroupRef.current.setAttribute(
          "transform",
          `translate(${(s.eyeX * 0.52).toFixed(2)}, ${(s.eyeY * 0.45).toFixed(2)})`,
        );
      }

      // 2. Pegas badan (diam di tempat secara vertikal, condong & squish halus)
      const rotDamp = Math.pow(0.04, dt);
      s.bodyRotVel = (s.bodyRotVel + (s.targetBodyRot - s.bodyRot) * 140 * dt) * rotDamp;
      s.bodyRot = Math.max(-10, Math.min(10, s.bodyRot + s.bodyRotVel * dt));

      s.bodyXVel = (s.bodyXVel + (s.targetBodyX - s.bodyX) * 120 * dt) * rotDamp;
      s.bodyX = Math.max(-6, Math.min(6, s.bodyX + s.bodyXVel * dt));

      const targetScale = s.hovering ? 1.04 : 1;
      s.bodyScaleVel = (s.bodyScaleVel + (targetScale - s.bodyScale) * 185 * dt) * Math.pow(0.022, dt);
      s.bodyScale = Math.max(0.92, Math.min(1.09, s.bodyScale + s.bodyScaleVel * dt));

      const sx = s.bodyScale;
      const sy = s.bodyScale;
      if (bodyWrapRef.current) {
        bodyWrapRef.current.style.transform = `translate3d(${s.bodyX.toFixed(2)}px, 0, 0) rotate(${s.bodyRot.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      }

      // 3. Solver air dangkal 1D (20 kolom, pantul dinding, konservasi volume) → gambar 600 bit glow
      if (useLiquidSim) {
        const yForce = (s.targetSurf - s.curSurf) * 105;
        s.surfVel = (s.surfVel + yForce * dt) * Math.pow(0.055, dt);
        s.curSurf = Math.max(0, Math.min(0.96, s.curSurf + s.surfVel * dt));
        s.phase += dt * 2.2;

        const gravitySlope = -s.bodyRot * 0.72;
        const subDt = dt * 0.5;
        const tension = 138;
        const damping = 3.0;
        const spread = 0.24;

        for (let sub = 0; sub < 2; sub++) {
          for (let i = 0; i < GRID_COLS; i++) {
            const u = (i / (GRID_COLS - 1)) * 2 - 1;
            const restH = gravitySlope * u;
            const acc = tension * (restH - s.colsH[i]) - damping * s.colsV[i];
            s.colsV[i] += acc * subDt;
            s.colsH[i] += s.colsV[i] * subDt;
          }

          for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < GRID_COLS; i++) {
              if (i > 0) {
                leftD[i] = spread * (s.colsH[i] - s.colsH[i - 1]);
                s.colsV[i - 1] += leftD[i] * 26;
              }
              if (i < GRID_COLS - 1) {
                rightD[i] = spread * (s.colsH[i] - s.colsH[i + 1]);
                s.colsV[i + 1] += rightD[i] * 26;
              }
            }
            for (let i = 0; i < GRID_COLS; i++) {
              if (i > 0) s.colsH[i - 1] += leftD[i];
              if (i < GRID_COLS - 1) s.colsH[i + 1] += rightD[i];
            }
          }
        }

        let meanH = 0;
        for (let i = 0; i < GRID_COLS; i++) meanH += s.colsH[i];
        meanH /= GRID_COLS;

        const edgeDamp = s.curSurf < 0.05 || s.curSurf > 0.92 ? 0.5 : 1;
        for (let i = 0; i < GRID_COLS; i++) {
          s.colsH[i] = Math.max(-16, Math.min(16, s.colsH[i] - meanH * 0.35));
          const u = (i / (GRID_COLS - 1)) * 2 - 1;
          const ambient =
            (Math.sin(u * Math.PI * 1.45 + s.phase) * 1.1 +
              Math.cos(u * Math.PI * 2.4 - s.phase * 0.7) * 0.45) *
            edgeDamp;
          surfNormByCol[i] = Math.max(
            -0.06,
            Math.min(0.98, s.curSurf + (s.colsH[i] * edgeDamp + ambient) / 102),
          );
        }

        // Interpolasi warna bit RGB secara mulus (DESIGN 9.5: tidak ada perpindahan warna seketika)
        let activeMainColor = s.mainColor;
        if (s.curRgb && s.targetRgb) {
          const blend = 1 - Math.pow(0.0018, dt);
          s.curRgb[0] += (s.targetRgb[0] - s.curRgb[0]) * blend;
          s.curRgb[1] += (s.targetRgb[1] - s.curRgb[1]) * blend;
          s.curRgb[2] += (s.targetRgb[2] - s.curRgb[2]) * blend;
          activeMainColor = `rgb(${Math.round(s.curRgb[0])}, ${Math.round(s.curRgb[1])}, ${Math.round(s.curRgb[2])})`;
        }

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const cssW = Math.max(24, Math.round((size * 70) / 128));
            const cssH = Math.max(36, Math.round((size * 102) / 128));
            const targetW = Math.round(cssW * dpr);
            const targetH = Math.round(cssH * dpr);
            if (canvas.width !== targetW || canvas.height !== targetH) {
              canvas.width = targetW;
              canvas.height = targetH;
              ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }
            drawGlowingBitsFrame(
              ctx,
              cssW,
              cssH,
              surfNormByCol,
              s.colsV,
              s.phase,
              activeMainColor,
              s.highlightColor,
              true,
            );
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [canFollow, size, useLiquidSim]);

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!useLiquidSim && !canFollow) return;
    const s = physRef.current;
    s.hovering = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const fracX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const colIdx = Math.max(
      0,
      Math.min(GRID_COLS - 1, Math.round(((fracX - 0.12) / 0.76) * (GRID_COLS - 1))),
    );
    injectSplash(s.colsV, colIdx, 68, 2.8);
  };

  const handlePointerMoveLocal = (e: React.PointerEvent<HTMLDivElement>) => {
    // Dukungan sentuh (touch/pen) di HP agar menggeser jari di atas tokoh langsung mengaduk air & menggerakkan mata
    if (e.pointerType === "mouse" || (!useLiquidSim && !canFollow)) return;
    const s = physRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fracX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const fracY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const colIdx = Math.max(
      0,
      Math.min(GRID_COLS - 1, Math.round(((fracX - 0.12) / 0.76) * (GRID_COLS - 1))),
    );
    injectSplash(s.colsV, colIdx, 95, 2.8);
    injectSloshMomentum(s.colsV, (fracX - 0.5) * 90);
    s.targetEyeX = (fracX - 0.5) * 8;
    s.targetEyeY = (fracY - 0.5) * 6;
    s.targetBodyRot = (fracX - 0.5) * 8;
  };

  const handlePointerDownLocal = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || (!useLiquidSim && !canFollow)) return;
    const s = physRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const fracX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const colIdx = Math.max(
      0,
      Math.min(GRID_COLS - 1, Math.round(((fracX - 0.12) / 0.76) * (GRID_COLS - 1))),
    );
    injectSplash(s.colsV, colIdx, 165, 3.0);
    injectSloshMomentum(s.colsV, (colIdx < GRID_COLS / 2 ? 1 : -1) * 75);
    s.bodyScaleVel -= 0.85;
    s.bodyRotVel += (colIdx < GRID_COLS / 2 ? -1 : 1) * 26;
  };

  const handlePointerUpLocal = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") return;
    const s = physRef.current;
    s.targetEyeX = 0;
    s.targetEyeY = 0;
    s.targetBodyRot = 0;
  };

  const handlePointerLeave = () => {
    const s = physRef.current;
    s.hovering = false;
    s.targetEyeX = 0;
    s.targetEyeY = 0;
    s.targetBodyRot = 0;
  };

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!useLiquidSim && !canFollow) return;
    const s = physRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const fracX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const colIdx = Math.max(
      0,
      Math.min(GRID_COLS - 1, Math.round(((fracX - 0.12) / 0.76) * (GRID_COLS - 1))),
    );
    injectSplash(s.colsV, colIdx, 165, 3.0);
    injectSloshMomentum(s.colsV, (colIdx < GRID_COLS / 2 ? 1 : -1) * 75);
    // Diam di tempat: tekan pegas mikro di posisinya, tanpa loncat keluar sumbu
    s.bodyScaleVel -= 0.85;
    s.bodyRotVel += (colIdx < GRID_COLS / 2 ? -1 : 1) * 26;
    if (s.allowAutoReact) {
      setReactionState((prev) => ({
        ...prev,
        tempExpr: "Lega",
        pulse: prev.pulse + 1,
      }));
    }
  };

  const isDotEyes =
    activeExpr === "Segar" ||
    activeExpr === "Cukup" ||
    activeExpr === "Kaget" ||
    activeExpr === "Berpikir";

  const canBlink =
    blinking &&
    !hideFace &&
    !reduced &&
    tabVisible &&
    inViewport &&
    size >= 64 &&
    (activeExpr === "Segar" || activeExpr === "Cukup" || activeExpr === "Berpikir");

  // M10: Kedip acak tiap 4–7 detik (15% kemungkinan kedip ganda), berhenti saat tab tersembunyi
  useEffect(() => {
    if (!canBlink) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const scheduleNext = () => {
      const waitMs = 4000 + Math.random() * 3000;
      const t1 = setTimeout(() => {
        if (!alive) return;
        setIsBlinking(true);
        const t2 = setTimeout(() => {
          if (!alive) return;
          setIsBlinking(false);
          if (Math.random() < 0.15) {
            const t3 = setTimeout(() => {
              if (!alive) return;
              setIsBlinking(true);
              const t4 = setTimeout(() => {
                if (!alive) return;
                setIsBlinking(false);
                scheduleNext();
              }, 130);
              timers.push(t4);
            }, 120);
            timers.push(t3);
          } else {
            scheduleNext();
          }
        }, 140);
        timers.push(t2);
      }, waitMs);
      timers.push(t1);
    };

    scheduleNext();
    return () => {
      alive = false;
      for (const t of timers) clearTimeout(t);
    };
  }, [canBlink]);

  const strokeW = size <= 32 ? 4 : 2.5;
  const width = Math.round((size * 92) / 128);
  const innerRadiusPx = Number(((11 / 128) * size).toFixed(2));
  const dotRadius = activeExpr === "Kaget" ? 3.9 : activeExpr === "Segar" ? 3.1 : 2.8;

  const canBreathe = breathing && !reduced && tabVisible && size >= 64;
  // Reaksi tetap diam di tempat (tanpa remount & tanpa meloncat ke atas)
  const reactAnim =
    reduced || !reactionState.tempExpr
      ? { scale: 1, x: 0 }
      : reactionState.tempExpr === "Lega"
        ? { scale: [1, 1.03, 1], x: 0 }
        : { x: [0, -2, 2, -1, 0], scale: 1 };

  const reactTransition =
    reduced || !reactionState.tempExpr
      ? { duration: 0.01 }
      : reactionState.tempExpr === "Lega"
        ? { duration: 0.26, ease: EASE_IN_OUT }
        : { duration: 0.24, ease: EASE_IN_OUT };

  return (
    <motion.div
      initial={false}
      animate={reactAnim}
      transition={reactTransition}
      style={{ transformOrigin: "50% 85%" }}
      className={`inline-flex shrink-0 ${className}`.trim()}
    >
      <motion.div
        animate={canBreathe ? { scaleY: [1, 1.015, 1] } : { scaleY: 1 }}
        transition={
          canBreathe
            ? { duration: 4, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.12 }
        }
        style={{ transformOrigin: "50% 100%" }}
        className="inline-flex"
      >
        <div
          ref={(el) => {
            bodyWrapRef.current = el;
            wrapRef.current = el;
          }}
          role="img"
          data-perf-mode={
            reduced
              ? "reduced"
              : perfFallback
                ? "static-fallback"
                : useLiquidSim
                  ? "live"
                  : "static"
          }
          aria-label={`Tokoh baterai, ${ZONE_LABEL[zone].toLowerCase()}, ekspresi ${activeExpr.toLowerCase()}`}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDownLocal}
          onPointerMove={handlePointerMoveLocal}
          onPointerUp={handlePointerUpLocal}
          onPointerCancel={handlePointerUpLocal}
          onClick={handleTap}
          style={{
            width,
            height: size,
            transformOrigin: "50% 82%",
            willChange: useLiquidSim || canFollow ? "transform" : undefined,
          }}
          className={`relative inline-flex shrink-0 ${
            useLiquidSim || canFollow ? "cursor-pointer select-none" : ""
          }`.trim()}
        >
          {/* Lapisan 1: Bodi & tutup baterai + fallback solid untuk ikon mini (<48px) */}
          <svg
            width={width}
            height={size}
            viewBox="0 0 92 128"
            fill="none"
            shapeRendering="geometricPrecision"
            aria-hidden="true"
            className="block shrink-0 pointer-events-none"
          >
            <defs>
              <clipPath id={clipId}>
                <rect x="11" y="17" width="70" height="102" rx="11" />
              </clipPath>
            </defs>

            {/* Tutup baterai atas */}
            <rect
              x="30"
              y="2"
              width="32"
              height="9"
              rx="4.5"
              fill={onStage ? "var(--on-stage-2)" : "var(--ink)"}
            />

            {/* Badan baterai: di panggung gelap selalu pakai stage-well agar menyatu di tema Siang & Malam */}
            <rect
              x="6"
              y="12"
              width="80"
              height="112"
              rx="16"
              fill={onStage ? "var(--stage-well)" : "var(--surface)"}
              stroke={onStage ? "var(--on-stage-2)" : "var(--ink)"}
              strokeWidth={strokeW}
            />

            {/* Fallback isi sederhana hanya untuk ukuran mini (< 48px, mis. logo top bar 24px) */}
            {!useCanvasBits ? (
              <g clipPath={`url(#${clipId})`}>
                <rect
                  x="11"
                  y={Number((119 - 102 * clampedFill).toFixed(2))}
                  width="70"
                  height={Number((102 * clampedFill).toFixed(2))}
                  fill={ZONE_FILL_VAR[zone]}
                />
              </g>
            ) : null}
          </svg>

          {/* Lapisan 2: Kanvas 600 bit menyala (20×30) penuh edge-to-edge di dalam ruang baterai */}
          {useCanvasBits ? (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              style={{
                left: "11.9565%",
                top: "13.28125%",
                width: "76.087%",
                height: "79.6875%",
                borderRadius: `${innerRadiusPx}px`,
              }}
              className="pointer-events-none absolute block"
            />
          ) : null}

          {/* Lapisan 3: Wajah di atas kanvas bit agar mata & mulut selalu tajam */}
          {!hideFace ? (
            <svg
              width={width}
              height={size}
              viewBox="0 0 92 128"
              fill="none"
              shapeRendering="geometricPrecision"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 block"
            >
              <g
                stroke={onStage ? "var(--on-stage)" : "var(--ink)"}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Mata: pegas 60fps + morf diam di tempat */}
                <g ref={eyesGroupRef}>
                  {isDotEyes ? (
                    <>
                      <motion.circle
                        initial={false}
                        cx="34"
                        cy="55"
                        r={dotRadius}
                        fill={onStage ? "var(--on-stage)" : "var(--ink)"}
                        stroke="none"
                        animate={{ scaleY: isBlinking ? 0.12 : 1 }}
                        transition={{ duration: 0.07 }}
                        style={{ transformOrigin: "34px 55px" }}
                      />
                      <motion.circle
                        initial={false}
                        cx="58"
                        cy="55"
                        r={dotRadius}
                        fill={onStage ? "var(--on-stage)" : "var(--ink)"}
                        stroke="none"
                        animate={{ scaleY: isBlinking ? 0.12 : 1 }}
                        transition={{ duration: 0.07 }}
                        style={{ transformOrigin: "58px 55px" }}
                      />
                    </>
                  ) : (
                    <>
                      <motion.path
                        initial={false}
                        d={CURVE_EYE_LEFT[activeExpr] ?? "M 28 56 Q 34 56 40 56"}
                        animate={{ d: CURVE_EYE_LEFT[activeExpr] ?? "M 28 56 Q 34 56 40 56" }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.22, ease: EASE_IN_OUT }
                        }
                        fill="none"
                      />
                      <motion.path
                        initial={false}
                        d={CURVE_EYE_RIGHT[activeExpr] ?? "M 52 56 Q 58 56 64 56"}
                        animate={{ d: CURVE_EYE_RIGHT[activeExpr] ?? "M 52 56 Q 58 56 64 56" }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.22, ease: EASE_IN_OUT }
                        }
                        fill="none"
                      />
                    </>
                  )}
                </g>

                {/* Mulut: paralaks 60fps + morf diam di tempat */}
                <g ref={mouthGroupRef}>
                  {activeExpr === "Kaget" ? (
                    <motion.ellipse
                      initial={false}
                      cx="46"
                      cy="71"
                      rx="4.2"
                      ry="4.8"
                      fill="none"
                      animate={{ scale: 1, opacity: 1 }}
                      transition={reduced ? { duration: 0.01 } : SPRING_BOUNCY}
                      style={{ transformOrigin: "46px 71px" }}
                    />
                  ) : (
                    <motion.path
                      initial={false}
                      d={MOUTH_PATH[activeExpr]}
                      animate={{ d: MOUTH_PATH[activeExpr] }}
                      transition={
                        reduced
                          ? { duration: 0.01 }
                          : { duration: 0.22, ease: EASE_IN_OUT }
                      }
                      fill="none"
                    />
                  )}
                </g>

                {/* Dua huruf "z" kecil hanya pada ekspresi Habis (DESIGN 8.2) */}
                {activeExpr === "Habis" ? (
                  <g strokeWidth={1.8} opacity={0.9}>
                    <path d="M 63 35 H 70 L 63 42 H 70" fill="none" />
                    <path d="M 72 26 H 77 L 72 31 H 77" strokeWidth={1.6} fill="none" />
                  </g>
                ) : null}
              </g>
            </svg>
          ) : null}
        </div>
      </motion.div>
    </motion.div>
  );
}
