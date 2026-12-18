"use client";

import { useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  type AmbientZone,
  ambientZoneVar,
  type BitDividerVariant,
} from "@/lib/ambient";
import { useLiveAmbientZone } from "@/lib/hooks/useLiveAmbientZone";

export interface BitDividerProps {
  /** Override zona warna; bila kosong memakai zona energi SEKARANG (fallback `segar`). */
  zone?: AmbientZone;
  /** Variasi bentuk pembatas agar tidak monoton: `pulse` (8 kapsul ramping), `ruler` (skala waktu), `horizon` (lengkungan sirkadian). */
  variant?: BitDividerVariant;
  className?: string;
}

const PULSE_SEGMENTS = 8;
const RULER_TICKS = [4, 7, 4, 11, 4, 7, 4];

/**
 * Pemisah antar bagian yang tenang dan bervariatif (DESIGN.md §4.8 & §4.10):
 * - `pulse`   → 8 segmen kapsul ramping di antara garis rambut memudar (menyapu sekali kiri→kanan).
 * - `ruler`   → skala waktu instrumen tipis dengan simpul tengah berwarna zona.
 * - `horizon` → satu lengkungan gelombang sirkadian tipis yang tergambar sekali saat masuk viewport.
 * - Maks 3 per halaman; menghormati `prefers-reduced-motion`.
 */
export function BitDivider({
  zone,
  variant = "pulse",
  className = "",
}: BitDividerProps) {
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
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  const lit = reduced || triggered;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-ambient="bit-divider"
      data-ambient-variant={variant}
      data-ambient-zone={activeZone}
      data-paused={reduced ? "true" : undefined}
      className={`pointer-events-none select-none w-full max-w-[1200px] mx-auto px-4 md:px-6 lg:px-8 flex items-center gap-4 overflow-hidden ${className}`.trim()}
    >
      {/* Garis kiri memudar lembut dari tepi ke tengah */}
      <span
        className="h-px flex-1"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, var(--border) 100%)",
        }}
      />

      {variant === "pulse" ? (
        <div className="flex items-center gap-1.5 shrink-0 py-1">
          {Array.from({ length: PULSE_SEGMENTS }, (_, idx) => (
            <span
              key={idx}
              className={`w-3.5 sm:w-4 h-[3px] rounded-full shrink-0 ${
                triggered && !reduced ? "cd-bit-divider-lit" : ""
              }`}
              style={
                {
                  backgroundColor: lit ? zoneColor : "var(--ink-3)",
                  opacity: reduced ? 0.36 : triggered ? undefined : 0.16,
                  "--cell-delay": `${idx * 45}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : variant === "ruler" ? (
        <div className="flex items-center gap-3 shrink-0 py-0.5">
          {RULER_TICKS.map((h, idx) => {
            const isCenter = idx === 3;
            return (
              <span
                key={idx}
                className={`w-[1.5px] rounded-full ${
                  isCenter && triggered && !reduced ? "cd-bit-divider-lit" : ""
                }`}
                style={
                  {
                    height: `${h}px`,
                    backgroundColor:
                      isCenter && lit ? zoneColor : "var(--ink-3)",
                    opacity: isCenter ? (reduced ? 0.55 : 0.45) : 0.28,
                    "--cell-delay": "120ms",
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
      ) : (
        <svg
          viewBox="0 0 156 18"
          fill="none"
          className="w-[128px] sm:w-[156px] h-[18px] shrink-0"
        >
          <path
            d="M 2 11 C 28 11, 44 3, 78 3 C 112 3, 128 15, 154 11"
            stroke={lit ? zoneColor : "var(--ink-3)"}
            strokeWidth="1.4"
            strokeLinecap="round"
            className={`cd-divider-horizon-path ${
              triggered && !reduced ? "cd-divider-horizon-lit" : ""
            }`}
          />
          <circle
            cx="78"
            cy="3"
            r="2.2"
            fill={zoneColor}
            style={{
              opacity: lit ? 0.55 : 0.18,
              transition: reduced ? "none" : "opacity 420ms var(--ease-out) 260ms",
            }}
          />
        </svg>
      )}

      {/* Garis kanan memudar lembut dari tengah ke tepi */}
      <span
        className="h-px flex-1"
        style={{
          background:
            "linear-gradient(90deg, var(--border) 0%, transparent 100%)",
        }}
      />
    </div>
  );
}
