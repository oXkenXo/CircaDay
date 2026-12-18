"use client";

import { useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { scanSweepCycleSec } from "@/lib/ambient";
import { useTabVisible } from "@/lib/motion";

export interface ScanSweepProps {
  /** Seed deterministik untuk jitter siklus ±2 detik di sekitar 9 detik. */
  seed?: string | number;
  className?: string;
}

/**
 * Kilau pindai tipis di Panggung gelap saja (DESIGN.md §4.10):
 * - Satu garis cahaya horizontal 1px + pendar sangat tipis menyapu atas→bawah
 *   dalam ±1,2 detik setiap ±9 detik (jitter ±2 detik).
 * - Opasitas puncak 0,12 dan di-mask agar tidak melintas di atas angka utama.
 * - Berhenti di luar viewport, tab tersembunyi, dan `prefers-reduced-motion`.
 */
export function ScanSweep({ seed = "stage", className = "" }: ScanSweepProps) {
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
      { rootMargin: "40px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced, tabVisible]);

  const cycleSec = useMemo(() => scanSweepCycleSec(seed), [seed]);
  const isPaused = reduced || !tabVisible;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-ambient="scan-sweep"
      data-paused={isPaused ? "true" : undefined}
      className={`cd-ambient-layer pointer-events-none select-none cd-scan-sweep-mask absolute inset-0 overflow-hidden ${className}`.trim()}
    >
      <div
        className="cd-scan-sweep-beam absolute inset-0 will-change-transform"
        style={
          {
            "--sweep-cycle": `${cycleSec}s`,
            "--sweep-delay": "1.6s",
          } as CSSProperties
        }
      >
        <div
          className="absolute inset-x-0 bottom-0 h-6"
          style={{
            background:
              "linear-gradient(to bottom, transparent 0%, var(--stage-segar) 95%, var(--on-stage) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-px"
          style={{ backgroundColor: "var(--on-stage)" }}
        />
      </div>
    </div>
  );
}
