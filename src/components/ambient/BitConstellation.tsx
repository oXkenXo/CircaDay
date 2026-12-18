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
  /** Jumlah simpul (12–24, bawaan 16 agar tenang dan tidak ramai). */
  count?: number;
  className?: string;
}

/**
 * Rasi kurva sirkadian 24 jam di ruang kosong luar kartu (DESIGN.md §4.9 & §4.10):
 * - Satu lengkungan sirkadian super samar + titik bundar halus yang berkelip pelan.
 * - Mengambang di atas EnergySplash pada hero landing, keadaan kosong `/history`, dan `404`.
 * - Berhenti otomatis di luar viewport (DOM `data-paused`, 0 re-render), tab tersembunyi, dan reduced motion.
 */
export function BitConstellation({
  zone = "segar",
  seed = 11,
  count = 16,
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

  // Ambil tiap 2 simpul agar titik lebih lapang dan nyaman di mata
  const bits = useMemo(() => {
    const all = circadianConstellationBits(seed, Math.max(20, count));
    return all.filter((_, i) => i % 2 === 0);
  }, [seed, count]);

  const guidePath = useMemo(() => {
    if (bits.length < 2) return "";
    let d = `M ${bits[0].x} ${bits[0].y}`;
    for (let i = 1; i < bits.length - 1; i++) {
      const mx = Number(((bits[i].x + bits[i + 1].x) / 2).toFixed(1));
      const my = Number(((bits[i].y + bits[i + 1].y) / 2).toFixed(1));
      d += ` Q ${bits[i].x} ${bits[i].y} ${mx} ${my}`;
    }
    const last = bits[bits.length - 1];
    d += ` T ${last.x} ${last.y}`;
    return d;
  }, [bits]);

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
        {guidePath ? (
          <path
            d={guidePath}
            stroke={fillColor}
            strokeWidth="1"
            strokeOpacity="0.14"
            strokeLinecap="round"
          />
        ) : null}
        {bits.map((bit) => (
          <circle
            key={bit.id}
            cx={bit.x}
            cy={bit.y}
            r={Number((bit.size * 0.55).toFixed(2))}
            fill={fillColor}
            className={reduced ? "" : "cd-bit-pulse"}
            style={
              {
                opacity: reduced ? Number((bit.baseOpacity * 0.35).toFixed(2)) : undefined,
                "--bit-dur": `${bit.durationSec}s`,
                "--bit-delay": `${bit.delaySec}s`,
                "--bit-peak": String(Number((bit.baseOpacity * 0.42).toFixed(2))),
              } as CSSProperties
            }
          />
        ))}
      </svg>
    </div>
  );
}
