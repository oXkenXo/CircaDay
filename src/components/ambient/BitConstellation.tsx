"use client";

import { useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import {
  type AmbientZone,
  ambientZoneVar,
  circadianConstellationBits,
} from "@/lib/ambient";
import { useTabVisible } from "@/lib/motion";

export interface BitConstellationProps {
  /** Zona warna token `--cell-*`. */
  zone?: AmbientZone;
  /** Seed deterministik kurva sirkadian 24 jam. */
  seed?: number;
  /** Jumlah bit (20–30, bawaan 26). */
  count?: number;
  className?: string;
}

/**
 * Rasi bit sirkadian 24 jam di ruang kosong luar kartu (DESIGN.md §4.9 & §4.10):
 * - 20–30 bit LED jarang membentuk kurva sirkadian samar, berkelip pelan acak.
 * - Dipakai di hero landing (mengambang di atas EnergySplash), keadaan kosong `/history`, dan `404`.
 * - Berhenti otomatis di luar viewport, tab tersembunyi, dan `prefers-reduced-motion`.
 */
export function BitConstellation({
  zone = "segar",
  seed = 11,
  count = 26,
  className = "",
}: BitConstellationProps) {
  const reducedHook = useReducedMotion();
  const [mediaReduced, setMediaReduced] = useState(false);
  const reduced = Boolean(reducedHook) || mediaReduced;
  const tabVisible = useTabVisible();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inViewportRef = useRef(true);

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
    const el = wrapRef.current;
    if (!el) return;
    const applyPaused = () => {
      if (reduced || !tabVisible || !inViewportRef.current) {
        el.dataset.paused = "true";
      } else {
        delete el.dataset.paused;
      }
    };
    applyPaused();

    if (reduced || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inViewportRef.current = entry.isIntersecting;
        applyPaused();
      },
      { rootMargin: "80px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced, tabVisible]);

  const bits = useMemo(
    () => circadianConstellationBits(seed, count),
    [seed, count],
  );
  const isPaused = reduced || !tabVisible;
  const fillColor = ambientZoneVar(zone);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-ambient="bit-constellation"
      data-ambient-zone={zone}
      data-paused={isPaused ? "true" : undefined}
      className={`cd-ambient-layer pointer-events-none select-none ${className}`.trim()}
    >
      <svg viewBox="0 0 320 140" fill="none" className="w-full h-auto block">
        {bits.map((bit) => (
          <rect
            key={bit.id}
            x={bit.x}
            y={bit.y}
            width={bit.size}
            height={bit.size}
            rx={0.6}
            fill={fillColor}
            className={reduced ? "" : "cd-bit-pulse"}
            style={
              {
                opacity: reduced ? Number((bit.baseOpacity * 0.55).toFixed(2)) : undefined,
                "--bit-dur": `${bit.durationSec}s`,
                "--bit-delay": `${bit.delaySec}s`,
                "--bit-peak": String(Number((bit.baseOpacity * 0.62).toFixed(2))),
              } as CSSProperties
            }
          />
        ))}
      </svg>
    </div>
  );
}
