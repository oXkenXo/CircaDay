"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { EASE_OUT } from "@/lib/motion";

export interface BetraSpeechBubbleProps {
  children: ReactNode;
  /** Arah ekor titik awan menunjuk ke Betra. */
  tail?: "bottom-right" | "top-center" | "top-right";
  /** Sorot tepi segar saat ucapan positif / berhasil. */
  highlight?: boolean;
  className?: string;
}

/**
 * Balon bicara awan bergaya komik modern yang smooth untuk Betra.
 * - Sudut lembut `rounded-[18px]` + 2 titik awan kecil sebagai ekor mengarah ke Betra.
 * - Muncul dari arah tokoh dengan pegas halus (atau fade instan saat `prefers-reduced-motion`).
 * - 100% memakai token DESIGN.md (tanpa hex).
 */
export function BetraSpeechBubble({
  children,
  tail = "bottom-right",
  highlight = false,
  className = "",
}: BetraSpeechBubbleProps) {
  const reduced = useReducedMotion();

  const originClass =
    tail === "bottom-right"
      ? "origin-bottom-right"
      : tail === "top-right"
        ? "origin-top-right"
        : "origin-top";

  const initialY = tail === "bottom-right" ? 8 : -8;

  const bubbleBorder = highlight
    ? "border-stage-segar/50"
    : "border-stage-line";

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={reduced ? false : { opacity: 0, scale: 0.88, y: initialY }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0, scale: 0.92, y: initialY * 0.5 }}
      transition={
        reduced
          ? { duration: 0.01 }
          : { type: "spring", stiffness: 360, damping: 26, mass: 0.85 }
      }
      className={`relative ${originClass} ${className}`.trim()}
    >
      {/* Ekor awan ke atas (menunjuk ke Betra di atas balon) */}
      {tail === "top-center" || tail === "top-right" ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none flex flex-col items-center gap-1 mb-1 ${
            tail === "top-right" ? "items-end pr-6" : "items-center"
          }`}
        >
          <motion.span
            initial={reduced ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.16, ease: EASE_OUT }
            }
            className={`w-2 h-2 rounded-full bg-stage-well border ${bubbleBorder}`}
          />
          <motion.span
            initial={reduced ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.18, delay: 0.04, ease: EASE_OUT }
            }
            className={`w-3 h-3 rounded-full bg-stage-well border ${bubbleBorder} ${
              tail === "top-right" ? "mr-1.5" : ""
            }`}
          />
        </div>
      ) : null}

      {/* Badan balon awan smooth */}
      <div
        className={`rounded-[18px] border ${bubbleBorder} bg-stage-well px-4 py-2.5 text-[14px] leading-[1.45] text-on-stage shadow-float`}
      >
        {children}
      </div>

      {/* Ekor awan ke kanan bawah (menunjuk ke kepala Betra di bawah balon) */}
      {tail === "bottom-right" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none flex flex-col items-end gap-1 mt-1 pr-5"
        >
          <motion.span
            initial={reduced ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.16, delay: 0.04, ease: EASE_OUT }
            }
            className={`w-3 h-3 rounded-full bg-stage-well border ${bubbleBorder} mr-1.5`}
          />
          <motion.span
            initial={reduced ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.16, ease: EASE_OUT }
            }
            className={`w-2 h-2 rounded-full bg-stage-well border ${bubbleBorder}`}
          />
        </div>
      ) : null}
    </motion.div>
  );
}
