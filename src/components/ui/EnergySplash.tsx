"use client";

import { motion, useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { EASE_OUT, useTabVisible } from "@/lib/motion";
import { splashDrops, splashPath, type SplashZone } from "@/lib/splash";

export type { SplashZone };

interface EnergySplashProps {
  /** Zona warna yang memetakan langsung ke token `--cell-*` (tanpa hex). */
  zone: SplashZone;
  /** Seed deterministik untuk siluet percikan dan posisi tetes. */
  seed?: number;
  /** Jumlah simpul kurva tertutup (bawaan 7). */
  points?: number;
  /** Amplitudo gelombang tepi (0–0.45, bawaan 0.28). */
  wobble?: number;
  /** Muncul sekali (`scale 0.9 → 1`, 400ms) lalu bergerak pelan — untuk layar selesai pemulihan. */
  entrance?: boolean;
  className?: string;
}

const ZONE_FILL: Record<SplashZone, string> = {
  segar: "var(--cell-segar)",
  cukup: "var(--cell-cukup)",
  lelah: "var(--cell-lelah)",
  habis: "var(--cell-habis)",
};

/**
 * Aksen organik "Percikan energi" (DESIGN.md §4.9 revisi 17 Des):
 * - Bentuk cair berasal dari air di dalam baterai Betra (bukan blob generik/gradasi pelangi).
 * - Isi 100% token zona (`--cell-*`), opacity lembut (`--splash-opacity`: 0.12 siang / 0.15 malam),
 *   tanpa blur (`filter: none`).
 * - Gerak GPU pelan (siklus 15 detik, skala/rotasi ≤ ±3°, tetes melayang 4–8px); berhenti otomatis
 *   saat di luar viewport (`IntersectionObserver`), tab tersembunyi, atau `prefers-reduced-motion`.
 * - Hanya diletakkan di ruang kosong di luar wadah (maks 2/halaman desktop, maks 1 di < 768px).
 */
export function EnergySplash({
  zone,
  seed = 1,
  points = 7,
  wobble = 0.28,
  entrance = false,
  className = "",
}: EnergySplashProps) {
  const reducedMotionHook = useReducedMotion();
  const [mediaReduced, setMediaReduced] = useState(false);
  const reduced = Boolean(reducedMotionHook) || mediaReduced;
  const tabVisible = useTabVisible();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [inViewport, setInViewport] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMediaReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (reduced || typeof IntersectionObserver === "undefined") return;
    const el = wrapRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInViewport(entry.isIntersecting);
      },
      { rootMargin: "80px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  const { d0, drops } = useMemo(
    () => ({
      d0: splashPath(seed, points, wobble),
      drops: splashDrops(seed),
    }),
    [seed, points, wobble],
  );

  const isPaused = Boolean(reduced) || !tabVisible || !inViewport;
  const fillColor = ZONE_FILL[zone];

  const svgContent = (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      className="w-full h-auto block"
      style={{ opacity: "var(--splash-opacity)" }}
    >
      {/* Badan percikan cair utama — gerak GPU scale/rotate ±2.5° selama 15 detik */}
      <g className={reduced ? "" : "cd-splash-body"}>
        <path d={d0} fill={fillColor} />
      </g>

      {/* 1–3 tetes kecil terlepas, melayang lembut 4–8px */}
      {drops.map((drop, idx) => (
        <g
          key={idx}
          className={reduced ? "" : "cd-splash-drop"}
          style={
            {
              "--drop-y": `${drop.driftPx}px`,
              "--drop-delay": `${drop.delaySec}s`,
            } as CSSProperties
          }
        >
          <ellipse
            cx={drop.cx}
            cy={drop.cy}
            rx={drop.rx}
            ry={drop.ry}
            transform={`rotate(${drop.rot} ${drop.cx} ${drop.cy})`}
            fill={fillColor}
          />
        </g>
      ))}
    </svg>
  );

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-energy-splash={zone}
      data-paused={isPaused ? "true" : undefined}
      className={`pointer-events-none select-none ${className}`.trim()}
    >
      {entrance && !reduced ? (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
        >
          {svgContent}
        </motion.div>
      ) : (
        svgContent
      )}
    </div>
  );
}
