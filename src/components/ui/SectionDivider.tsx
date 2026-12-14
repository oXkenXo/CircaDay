"use client";

import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/motion";

export type SectionDividerVariant = "ticks" | "wave" | "notch";

export interface SectionDividerProps {
  /** Motif pembatas khas CircaDay: skala jam (`ticks`), kontur sirkadian (`wave`), atau sambungan sel baterai (`notch`). */
  variant?: SectionDividerVariant;
  /** Keterangan singkat opsional (sentence case, 14px, bukan label kapital). */
  label?: string;
  /** Menyalakan titik aksen kecil di pusat motif (gunakan hemat, maks 1 per halaman). */
  accentDot?: boolean;
  className?: string;
}

const TICK_HEIGHTS = [5, 7, 5, 11, 5, 7, 15, 7, 5, 11, 5, 7, 5] as const;

/**
 * Pembatas antar bagian (section divider) khas CircaDay — DESIGN.md v2.
 * Selaras dengan bahasa instrumen: garis rambut 1px `border` + motif presisi tanpa gradien, glow, atau emoji.
 */
export function SectionDivider({
  variant = "ticks",
  label,
  accentDot = false,
  className = "",
}: SectionDividerProps) {
  const reduced = useReducedMotion();

  if (variant === "wave") {
    return (
      <motion.div
        role="separator"
        aria-orientation="horizontal"
        aria-label={label}
        initial={reduced ? false : { opacity: 0.4 }}
        animate={{ opacity: 1 }}
        transition={reduced ? { duration: 0.01 } : { duration: 0.35, ease: EASE_OUT }}
        className={`relative w-full flex flex-col items-center select-none ${className}`.trim()}
      >
        <div className="w-full flex items-center">
          <span aria-hidden="true" className="h-px flex-1 bg-border translate-y-[4px]" />
          <svg
            width="220"
            height="36"
            viewBox="0 0 220 36"
            fill="none"
            aria-hidden="true"
            className="w-[180px] sm:w-[220px] h-9 block shrink-0 overflow-visible"
          >
            {/* Kontur kurva sirkadian tipis 1.25px — selaras dengan kurva energi & lanskap bukit DESIGN 4.2 */}
            <path
              d="M 0 22 C 26 22, 42 7, 78 7 C 114 7, 126 30, 162 30 C 190 30, 200 22, 220 22"
              stroke="var(--border)"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            {/* Titik puncak & lembah sirkadian (geometri bulat sempurna di semua lebar layar) */}
            <circle
              cx="78"
              cy="7"
              r="3.2"
              fill="var(--canvas)"
              stroke={accentDot ? "var(--accent)" : "var(--ink-2)"}
              strokeWidth="1.5"
            />
            <circle
              cx="162"
              cy="30"
              r="2.4"
              fill="var(--band)"
              stroke="var(--border)"
              strokeWidth="1.25"
            />
          </svg>
          <span aria-hidden="true" className="h-px flex-1 bg-border translate-y-[4px]" />
        </div>
        {label ? (
          <span className="mt-1 text-[14px] text-ink-2 leading-none">{label}</span>
        ) : null}
      </motion.div>
    );
  }

  if (variant === "notch") {
    return (
      <motion.div
        role="separator"
        aria-orientation="horizontal"
        aria-label={label}
        initial={reduced ? false : { opacity: 0.4 }}
        animate={{ opacity: 1 }}
        transition={reduced ? { duration: 0.01 } : { duration: 0.35, ease: EASE_OUT }}
        className={`w-full flex items-center gap-4 select-none ${className}`.trim()}
      >
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        <div className="inline-flex items-center gap-2.5 shrink-0">
          {/* Siluet baterai mikro 4 sel */}
          <span
            aria-hidden="true"
            className="inline-flex items-center"
          >
            <span className="inline-flex items-center gap-[2px] h-[18px] px-[3px] rounded-[5px] border border-border bg-surface">
              <span className="w-[7px] h-[10px] rounded-[2px] bg-cell-segar" />
              <span className="w-[7px] h-[10px] rounded-[2px] bg-cell-cukup" />
              <span className="w-[7px] h-[10px] rounded-[2px] bg-cell-lelah" />
              <span
                className={`w-[7px] h-[10px] rounded-[2px] ${
                  accentDot ? "bg-cell-habis" : "bg-band"
                }`}
              />
            </span>
            <span className="w-[2.5px] h-[7px] rounded-r-[2px] bg-border ml-[1.5px]" />
          </span>
          {label ? (
            <span className="text-[14px] text-ink-2 leading-none whitespace-nowrap">
              {label}
            </span>
          ) : null}
        </div>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </motion.div>
    );
  }

  // Default: variant="ticks" — penggaris skala jam presisi (senada BatteryTimeline)
  return (
    <motion.div
      role="separator"
      aria-orientation="horizontal"
      aria-label={label}
      initial={reduced ? false : { opacity: 0.4 }}
      animate={{ opacity: 1 }}
      transition={reduced ? { duration: 0.01 } : { duration: 0.35, ease: EASE_OUT }}
      className={`w-full flex items-center gap-4 select-none ${className}`.trim()}
    >
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      <div className="inline-flex items-center gap-3 shrink-0">
        <span
          aria-hidden="true"
          className="inline-flex items-center gap-[5px] h-5"
        >
          {TICK_HEIGHTS.map((h, idx) => {
            const isCenter = idx === 6;
            return (
              <span
                key={idx}
                style={{ height: `${h}px` }}
                className={`w-px rounded-full ${
                  isCenter
                    ? accentDot
                      ? "bg-accent w-[1.5px]"
                      : "bg-ink-2 w-[1.5px]"
                    : h >= 11
                      ? "bg-ink-2/60"
                      : "bg-border"
                }`}
              />
            );
          })}
        </span>
        {label ? (
          <span className="text-[14px] text-ink-2 leading-none whitespace-nowrap">
            {label}
          </span>
        ) : null}
      </div>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </motion.div>
  );
}
