"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { SPRING_BOUNCY, SPRING_SOFT } from "@/lib/motion";

interface RollingNumberProps {
  /** Nilai angka/teks yang bergulir, mis. "4" atau "18%" */
  value: string;
  /** Satuan opsional kecil rata atas (45% ukuran angka, jarak 0.04em — DESIGN 3) */
  unit?: string;
  /** Kunci zona opsional untuk memicu lonjakan M6 saat melewati batas zona */
  zoneKey?: string;
  className?: string;
}

function parseNumeric(val: string): number {
  const cleaned = val.replace(",", ".").replace(/[^0-9.-]/g, "");
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * M5 Angka bergulir (arah naik/turun memakai pegas `soft`) + M6 Lonjakan batas zona (`bouncy`)
 * + satuan `%` 45% rata atas (DESIGN.md v2 bagian 3 & 9.2).
 */
export function RollingNumber({
  value,
  unit,
  zoneKey,
  className = "",
}: RollingNumberProps) {
  const reduced = useReducedMotion();
  const curNum = parseNumeric(value);

  const [tracker, setTracker] = useState<{
    lastNum: number;
    direction: 1 | -1;
    lastZone: string | undefined;
    zonePulse: number;
  }>({
    lastNum: curNum,
    direction: 1,
    lastZone: zoneKey,
    zonePulse: 0,
  });

  if (curNum !== tracker.lastNum || zoneKey !== tracker.lastZone) {
    const nextDir: 1 | -1 =
      curNum === tracker.lastNum
        ? tracker.direction
        : curNum > tracker.lastNum
          ? 1
          : -1;
    const crossedZone =
      Boolean(zoneKey && tracker.lastZone && zoneKey !== tracker.lastZone);
    setTracker({
      lastNum: curNum,
      direction: nextDir,
      lastZone: zoneKey,
      zonePulse: crossedZone ? tracker.zonePulse + 1 : tracker.zonePulse,
    });
  }

  const unitEl = unit ? (
    <span className="inline-block align-top text-[max(14px,0.45em)] leading-none font-bold ml-[0.04em] mt-[0.06em]">
      {unit}
    </span>
  ) : null;

  if (reduced) {
    return (
      <span className={`inline-flex items-start tabular ${className}`.trim()}>
        <span>{value}</span>
        {unitEl}
      </span>
    );
  }

  const enterY = tracker.direction > 0 ? "0.85em" : "-0.85em";
  const exitY = tracker.direction > 0 ? "-0.85em" : "0.85em";

  return (
    <motion.span
      key={`zone-pulse-${tracker.zonePulse}`}
      initial={tracker.zonePulse > 0 ? { scale: 1 } : false}
      animate={tracker.zonePulse > 0 ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={tracker.zonePulse > 0 ? SPRING_BOUNCY : { duration: 0.01 }}
      className={`inline-flex items-start tabular origin-left ${className}`.trim()}
    >
      <span className="inline-flex overflow-hidden">
        {value.split("").map((char, idx) => (
          <span
            key={`${idx}-${char === "%" || char === "," ? char : "d"}`}
            className="relative inline-block overflow-hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={char}
                initial={{ y: enterY, opacity: 0 }}
                animate={{ y: "0em", opacity: 1 }}
                exit={{ y: exitY, opacity: 0 }}
                transition={SPRING_SOFT}
                className="inline-block will-change-transform"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
      {unitEl}
    </motion.span>
  );
}
