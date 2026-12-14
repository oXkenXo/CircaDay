"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

interface RollingNumberProps {
  value: string;
  className?: string;
}

/**
 * Digit bergulir (odometer) untuk angka utama di headline, kesiapan tidur, hasil scan (FRONTEND.md 2 no. 19).
 */
export function RollingNumber({ value, className = "" }: RollingNumberProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={`tabular ${className}`.trim()}>{value}</span>;
  }

  return (
    <span className={`inline-flex overflow-hidden align-baseline tabular ${className}`.trim()}>
      {value.split("").map((char, idx) => (
        <span
          key={`${idx}-${char === "%" || char === "," ? char : "d"}`}
          className="relative inline-block overflow-hidden"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={char}
              initial={{ y: "0.75em", opacity: 0 }}
              animate={{ y: "0em", opacity: 1 }}
              exit={{ y: "-0.75em", opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="inline-block"
            >
              {char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
