"use client";

import { useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type AmbientZone, ambientZoneVar } from "@/lib/ambient";
import { useLiveAmbientZone } from "@/lib/hooks/useLiveAmbientZone";

export interface BitDividerProps {
  /** Override zona warna; bila kosong memakai zona energi SEKARANG (fallback `segar`). */
  zone?: AmbientZone;
  className?: string;
}

const CELL_COUNT = 24;

/**
 * Pemisah antar bagian bertema LED baterai (DESIGN.md §4.8 & §4.10):
 * - 24 sel mini (6×10px, radius 1px, celah 3px) selebar wadah.
 * - Saat masuk viewport: menyala berurutan kiri→kanan (stagger 25ms, total ±600ms)
 *   memakai warna zona sekarang, lalu turun ke kecerahan 40% dan diam (sekali per tampil).
 * - Maks 3 BitDivider per halaman.
 */
export function BitDivider({ zone, className = "" }: BitDividerProps) {
  const liveZone = useLiveAmbientZone("segar");
  const activeZone = zone ?? liveZone;
  const zoneColor = ambientZoneVar(activeZone);
  const reducedHook = useReducedMotion();
  const [mediaReduced, setMediaReduced] = useState(false);
  const reduced = Boolean(reducedHook) || mediaReduced;

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggeredRef = useRef(false);
  const [triggered, setTriggered] = useState(false);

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
    if (reduced || triggeredRef.current) return;
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      triggeredRef.current = true;
      const t = setTimeout(() => setTriggered(true), 0);
      return () => clearTimeout(t);
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !triggeredRef.current) {
          triggeredRef.current = true;
          setTriggered(true);
          obs.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-ambient="bit-divider"
      data-ambient-zone={activeZone}
      data-paused={reduced ? "true" : undefined}
      className={`pointer-events-none select-none w-full max-w-[1200px] mx-auto px-4 md:px-6 lg:px-8 flex items-center gap-3 overflow-hidden ${className}`.trim()}
    >
      <span className="h-px flex-1 bg-border/70" />
      <div className="flex items-center gap-[3px] shrink-0">
        {Array.from({ length: CELL_COUNT }, (_, idx) => {
          const lit = reduced || triggered;
          return (
            <span
              key={idx}
              className={`w-[6px] h-[10px] rounded-[1px] shrink-0 ${
                triggered && !reduced ? "cd-bit-divider-lit" : ""
              }`}
              style={
                {
                  backgroundColor: lit ? zoneColor : "var(--ink-3)",
                  opacity: reduced ? 0.4 : triggered ? undefined : 0.2,
                  "--cell-delay": `${idx * 25}ms`,
                } as CSSProperties
              }
            />
          );
        })}
      </div>
      <span className="h-px flex-1 bg-border/70" />
    </div>
  );
}
