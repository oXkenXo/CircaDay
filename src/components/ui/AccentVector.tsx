"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE_OUT, useTabVisible } from "@/lib/motion";

export type AccentVectorVariant =
  | "sirkadian"
  | "skala-jam"
  | "orbit"
  | "sel-terurai"
  | "jejak-bit"
  | "gelombang-suara"
  | "rasi-wajah";

interface AccentVectorProps {
  variant: AccentVectorVariant;
  /** Permukaan tempat vektor duduk: terang (garis `border`) atau gelap (garis `stage-line`). */
  surface?: "light" | "stage";
  /**
   * Mode tata letak khusus:
   * - `default`: SVG standar mengikuti proporsi alami.
   * - `flow-track`: kurva `sirkadian` lebar penuh yang menghubungkan 3 titik langkah alur hero.
   * - `bleed-right`: `gelombang-suara` merapat dari tepi kiri layar membesar menuju tepi panggung kanan.
   */
  layout?: "default" | "flow-track" | "bleed-right";
  className?: string;
}

const SOUND_BARS = [
  14, 22, 18, 34, 48, 30, 56, 72, 44, 86, 62, 78, 46, 60, 34, 48, 28, 36, 20,
  16, 12,
] as const;

// Amplitudo yang membesar perlahan dari tepi kiri layar menuju tepi kiri panggung sensor
const BLEED_SOUND_BARS = [
  12, 18, 16, 26, 22, 34, 46, 32, 54, 68, 48, 76, 60, 86, 70, 92, 64, 80,
] as const;

const DIAL_TICKS = Array.from({ length: 24 }, (_, i) => {
  const deg = -135 + (i / 23) * 270;
  const rad = (deg * Math.PI) / 180;
  const isMajor = i % 6 === 0;
  const rOuter = 94;
  const rInner = isMajor ? 80 : 87;
  return {
    i,
    isMajor,
    x1: Number((110 + Math.cos(rad) * rInner).toFixed(2)),
    y1: Number((110 + Math.sin(rad) * rInner).toFixed(2)),
    x2: Number((110 + Math.cos(rad) * rOuter).toFixed(2)),
    y2: Number((110 + Math.sin(rad) * rOuter).toFixed(2)),
  };
});

const SCATTER_CELLS = [
  { x: 24, y: 74, rot: -11, accent: false },
  { x: 66, y: 42, rot: 7, accent: false },
  { x: 112, y: 66, rot: -6, accent: true },
  { x: 158, y: 34, rot: 12, accent: false },
  { x: 196, y: 76, rot: -9, accent: false },
] as const;

const BIT_TRAIL = Array.from({ length: 18 }, (_, i) => {
  const x = 14 + i * 15;
  const wave = Math.sin(i * 0.45) * 28;
  const y = Number((60 - wave).toFixed(1));
  const opacity = Number((0.28 + Math.sin((i / 17) * Math.PI) * 0.62).toFixed(2));
  return { i, x, y, opacity, accent: i === 4 || i === 12 };
});

// Konstelasi titik landmark wajah (rasi-wajah) — dibuat tangan untuk dunia MediaPipe CircaDay
const FACE_NODES: readonly { id: string; x: number; y: number; accent?: "segar" | "habis" }[] = [
  { id: "top", x: 110, y: 24 },
  { id: "tl", x: 60, y: 44 },
  { id: "tr", x: 160, y: 44 },
  { id: "cl", x: 44, y: 98 },
  { id: "cr", x: 176, y: 98 },
  { id: "jl", x: 66, y: 164 },
  { id: "jr", x: 154, y: 164 },
  { id: "chin", x: 110, y: 196 },
  { id: "el", x: 82, y: 92, accent: "segar" },
  { id: "er", x: 138, y: 92 },
  { id: "nose", x: 110, y: 120 },
  { id: "ml", x: 88, y: 152 },
  { id: "mr", x: 132, y: 152 },
  { id: "mc", x: 110, y: 156, accent: "habis" },
];

const FACE_EDGES: readonly [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 7],
  [1, 8], [2, 9], [3, 8], [4, 9], [8, 10], [9, 10], [0, 10],
  [10, 11], [10, 12], [11, 13], [12, 13], [5, 11], [6, 12], [13, 7],
];

/**
 * Komponen vektor kreatif di ruang sepi (DESIGN.md 4.9):
 * - 7 varian buatan sendiri dari dunia CircaDay, garis 1–1,5px, 100% token CSS.
 * - Maks 2 titik aksen kecil (`cell-segar` / `accent`), harus kalah menonjol dari panggung.
 * - Gerak: tergambar sekali (`pathLength` 1050ms) saat masuk viewport, lalu mengambang sangat pelan
 *   (siklus 10 detik, ≤ 6px / opacity ±8%); berhenti saat offscreen, tab tersembunyi, atau reduced motion.
 * - Hanya diletakkan di ruang kosong di luar kartu/panel/panggung, tidak di belakang teks.
 */
export function AccentVector({
  variant,
  surface = "light",
  layout = "default",
  className = "",
}: AccentVectorProps) {
  const reduced = useReducedMotion();
  const tabVisible = useTabVisible();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    if (reduced || typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => setDrawn(true), 0);
      return () => clearTimeout(t);
    }
    const el = wrapRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInViewport(entry.isIntersecting);
        if (entry.isIntersecting) setDrawn(true);
      },
      { rootMargin: "60px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  const strokeLine =
    surface === "stage"
      ? "var(--stage-line)"
      : "color-mix(in srgb, var(--ink-2) 45%, var(--border))";
  const accentPrimary =
    surface === "stage" ? "var(--stage-segar)" : "var(--cell-segar)";
  const accentWarn = "var(--accent)";
  const isPaused = Boolean(reduced) || !tabVisible || !inViewport || !drawn;

  const drawTransition = reduced
    ? { duration: 0.01 }
    : { duration: 1.05, ease: EASE_OUT };

  const renderSvg = () => {
    switch (variant) {
      case "sirkadian":
        if (layout === "flow-track") {
          return (
            <svg
              viewBox="0 0 1200 44"
              fill="none"
              preserveAspectRatio="none"
              className="w-full h-11 block"
              shapeRendering="geometricPrecision"
            >
              {/* Garis sumbu 24 jam halus */}
              <motion.line
                x1="0"
                y1="22"
                x2="1200"
                y2="22"
                stroke={strokeLine}
                strokeWidth="1"
                strokeDasharray="3 6"
                initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                animate={
                  drawn
                    ? { pathLength: 1, opacity: 0.7 }
                    : { pathLength: 0, opacity: 0 }
                }
                transition={drawTransition}
              />
              {/* Kurva sirkadian lebar penuh menghubungkan 3 langkah: naik pagi → puncak siang → turun malam */}
              <motion.path
                d="M 0 30 C 160 30, 260 12, 420 12 C 580 12, 680 30, 820 30 C 980 30, 1080 18, 1200 20"
                stroke={strokeLine}
                strokeWidth="1.5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                initial={reduced ? false : { pathLength: 0 }}
                animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
                transition={drawTransition}
              />
              {/* Gema gelombang tipis */}
              <motion.path
                d="M 0 35 C 160 35, 260 18, 420 18 C 580 18, 680 35, 820 35 C 980 35, 1080 24, 1200 26"
                stroke={strokeLine}
                strokeWidth="1"
                opacity="0.45"
                vectorEffect="non-scaling-stroke"
                initial={reduced ? false : { pathLength: 0 }}
                animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 1.15, delay: 0.1, ease: EASE_OUT }
                }
              />
            </svg>
          );
        }
        return (
          <svg
            viewBox="0 0 420 132"
            fill="none"
            className="w-full h-auto block"
            shapeRendering="geometricPrecision"
          >
            {/* Garis sumbu 24 jam & 4 tick halus */}
            <motion.line
              x1="8"
              y1="72"
              x2="412"
              y2="72"
              stroke={strokeLine}
              strokeWidth="1"
              strokeDasharray="3 5"
              initial={reduced ? false : { pathLength: 0, opacity: 0 }}
              animate={drawn ? { pathLength: 1, opacity: 0.85 } : { pathLength: 0, opacity: 0 }}
              transition={drawTransition}
            />
            {[42, 146, 250, 354].map((x) => (
              <line
                key={x}
                x1={x}
                y1="67"
                x2={x}
                y2="77"
                stroke={strokeLine}
                strokeWidth="1"
              />
            ))}

            {/* Kurva gelombang sirkadian 24 jam */}
            <motion.path
              d="M 10 86 C 58 86, 86 24, 146 24 C 206 24, 232 108, 298 108 C 350 108, 378 66, 412 62"
              stroke={strokeLine}
              strokeWidth="1.5"
              strokeLinecap="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
              transition={drawTransition}
            />

            {/* Gelombang gema tipis 1px */}
            <motion.path
              d="M 10 96 C 62 96, 90 36, 146 36 C 202 36, 228 116, 298 116 C 348 116, 378 78, 412 74"
              stroke={strokeLine}
              strokeWidth="1"
              opacity="0.6"
              initial={reduced ? false : { pathLength: 0 }}
              animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 1.15, delay: 0.1, ease: EASE_OUT }}
            />

            {/* Titik 1: matahari di puncak siang */}
            <circle cx="146" cy="24" r="9" stroke={strokeLine} strokeWidth="1" />
            <circle cx="146" cy="24" r="3.5" fill={accentPrimary} opacity="0.72" />

            {/* Titik 2: bulan di lembah malam */}
            <circle cx="298" cy="108" r="7.5" stroke={strokeLine} strokeWidth="1" />
            <circle cx="298" cy="108" r="2.8" fill={accentWarn} opacity="0.58" />
          </svg>
        );

      case "skala-jam":
        return (
          <svg
            viewBox="0 0 220 220"
            fill="none"
            className="w-full h-auto block"
            shapeRendering="geometricPrecision"
          >
            <motion.path
              d="M 44 176 A 94 94 0 1 1 176 176"
              stroke={strokeLine}
              strokeWidth="1.25"
              strokeLinecap="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
              transition={drawTransition}
            />
            <motion.circle
              cx="110"
              cy="110"
              r="66"
              stroke={strokeLine}
              strokeWidth="1"
              strokeDasharray="2 6"
              initial={reduced ? false : { pathLength: 0 }}
              animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
              transition={drawTransition}
            />
            {DIAL_TICKS.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={strokeLine}
                strokeWidth={t.isMajor ? "1.4" : "1"}
              />
            ))}
            <circle cx="110" cy="16" r="3.2" fill={accentPrimary} opacity="0.72" />
          </svg>
        );

      case "orbit":
        return (
          <svg
            viewBox="0 0 260 160"
            fill="none"
            className="w-full h-auto block"
            shapeRendering="geometricPrecision"
          >
            <motion.ellipse
              cx="130"
              cy="80"
              rx="108"
              ry="42"
              transform="rotate(-14 130 80)"
              stroke={strokeLine}
              strokeWidth="1.25"
              initial={reduced ? false : { pathLength: 0 }}
              animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
              transition={drawTransition}
            />
            <motion.ellipse
              cx="130"
              cy="80"
              rx="82"
              ry="30"
              transform="rotate(10 130 80)"
              stroke={strokeLine}
              strokeWidth="1"
              strokeDasharray="3 5"
              initial={reduced ? false : { pathLength: 0 }}
              animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
              transition={drawTransition}
            />
            <circle cx="228" cy="56" r="3.5" fill={accentPrimary} opacity="0.72" />
            <circle cx="52" cy="96" r="3" stroke={strokeLine} strokeWidth="1.25" />
          </svg>
        );

      case "sel-terurai":
        return (
          <svg
            viewBox="0 0 248 148"
            fill="none"
            className="w-full h-auto block"
            shapeRendering="geometricPrecision"
          >
            {SCATTER_CELLS.map((cell, idx) => (
              <g
                key={idx}
                transform={`translate(${cell.x} ${cell.y}) rotate(${cell.rot})`}
              >
                <motion.rect
                  x="0"
                  y="0"
                  width="26"
                  height="52"
                  rx="4"
                  stroke={strokeLine}
                  strokeWidth="1.25"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 0.95, delay: idx * 0.06, ease: EASE_OUT }
                  }
                />
                {cell.accent ? (
                  <rect
                    x="10.5"
                    y="38"
                    width="5"
                    height="5"
                    transform="rotate(45 13 40.5)"
                    fill={accentWarn}
                    opacity="0.6"
                  />
                ) : null}
              </g>
            ))}
          </svg>
        );

      case "jejak-bit":
        return (
          <svg
            viewBox="0 0 288 120"
            fill="none"
            className="w-full h-auto block"
            shapeRendering="geometricPrecision"
          >
            <motion.path
              d="M 14 60 Q 76 20 144 60 T 274 60"
              stroke={strokeLine}
              strokeWidth="1"
              strokeDasharray="2 5"
              initial={reduced ? false : { pathLength: 0 }}
              animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
              transition={drawTransition}
            />
            {BIT_TRAIL.map((b) => (
              <rect
                key={b.i}
                x={b.x}
                y={b.y}
                width="6"
                height="6"
                rx="1"
                fill={b.accent ? accentPrimary : "none"}
                stroke={b.accent ? "none" : strokeLine}
                strokeWidth="1.15"
                opacity={b.accent ? 0.68 : b.opacity}
              />
            ))}
          </svg>
        );

      case "gelombang-suara":
        if (layout === "bleed-right") {
          return (
            <svg
              viewBox="0 0 216 116"
              fill="none"
              className="w-full h-auto block"
              shapeRendering="geometricPrecision"
            >
              <line
                x1="0"
                y1="58"
                x2="216"
                y2="58"
                stroke={strokeLine}
                strokeWidth="1"
                opacity="0.55"
              />
              {BLEED_SOUND_BARS.map((h, idx) => {
                const x = 6 + idx * 12;
                const y1 = 58 - h / 2;
                const y2 = 58 + h / 2;
                const isPeak = idx === 15;
                return (
                  <motion.line
                    key={idx}
                    x1={x}
                    y1={y1}
                    x2={x}
                    y2={y2}
                    stroke={isPeak ? accentPrimary : strokeLine}
                    strokeWidth={isPeak ? "1.6" : "1.35"}
                    strokeLinecap="round"
                    opacity={isPeak ? 0.72 : 0.4 + (idx / BLEED_SOUND_BARS.length) * 0.55}
                    initial={reduced ? false : { pathLength: 0 }}
                    animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.9, delay: idx * 0.028, ease: EASE_OUT }
                    }
                  />
                );
              })}
              <circle
                cx={6 + 15 * 12}
                cy={58 - 92 / 2 - 6}
                r="2.6"
                fill={accentPrimary}
                opacity="0.72"
              />
            </svg>
          );
        }
        return (
          <svg
            viewBox="0 0 240 116"
            fill="none"
            className="w-full h-auto block"
            shapeRendering="geometricPrecision"
          >
            <line
              x1="8"
              y1="58"
              x2="232"
              y2="58"
              stroke={strokeLine}
              strokeWidth="1"
              opacity="0.6"
            />
            {SOUND_BARS.map((h, idx) => {
              const x = 16 + idx * 10.4;
              const y1 = 58 - h / 2;
              const y2 = 58 + h / 2;
              return (
                <motion.line
                  key={idx}
                  x1={x}
                  y1={y1}
                  x2={x}
                  y2={y2}
                  stroke={strokeLine}
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 0.9, delay: idx * 0.025, ease: EASE_OUT }
                  }
                />
              );
            })}
            <circle cx={16 + 9 * 10.4} cy={58 - 86 / 2 - 6} r="2.6" fill={accentPrimary} opacity="0.72" />
            <circle cx={16 + 11 * 10.4} cy={58 + 78 / 2 + 6} r="2.4" fill={accentWarn} opacity="0.58" />
          </svg>
        );

      case "rasi-wajah":
        return (
          <svg
            viewBox="0 0 220 220"
            fill="none"
            className="w-full h-auto block"
            shapeRendering="geometricPrecision"
          >
            {FACE_EDGES.map(([a, b], idx) => {
              const na = FACE_NODES[a];
              const nb = FACE_NODES[b];
              return (
                <motion.line
                  key={idx}
                  x1={na.x}
                  y1={na.y}
                  x2={nb.x}
                  y2={nb.y}
                  stroke={strokeLine}
                  strokeWidth="1.15"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={drawn ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 1.0, delay: idx * 0.018, ease: EASE_OUT }
                  }
                />
              );
            })}
            {FACE_NODES.map((n) => (
              <circle
                key={n.id}
                cx={n.x}
                cy={n.y}
                r={n.accent ? 3.2 : 2}
                fill={
                  n.accent === "segar"
                    ? accentPrimary
                    : n.accent === "habis"
                      ? accentWarn
                      : strokeLine
                }
                opacity={n.accent ? 0.7 : 0.95}
              />
            ))}
          </svg>
        );
    }
  };

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-accent-vector={variant}
      data-paused={isPaused ? "true" : undefined}
      className={`pointer-events-none select-none ${className}`.trim()}
    >
      <div className={reduced ? "" : "cd-vector-drift"}>{renderSvg()}</div>
    </div>
  );
}
