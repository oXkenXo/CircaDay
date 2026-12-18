"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { SPRING_SNAP } from "@/lib/motion";

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string | number> {
  ariaLabel: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Permukaan tempat kontrol duduk: terang (default) atau panggung gelap */
  surface?: "light" | "stage";
  className?: string;
}

/**
 * Kontrol bersegmen dengan indikator meluncur `layoutId` + pegas `snap` (DESIGN.md v2 bagian 10 & 11).
 * Indikator memakai `absolute inset-0` pada tombol `inline-flex` sehingga selalu sejajar sempurna dengan label.
 */
export function SegmentedControl<T extends string | number>({
  ariaLabel,
  options,
  value,
  onChange,
  surface = "light",
  className = "",
}: SegmentedControlProps<T>) {
  const groupId = useId();
  const reduced = useReducedMotion();

  const containerCls =
    surface === "stage"
      ? "bg-stage-well border border-stage-line"
      : "bg-band border border-border";

  const indicatorCls =
    surface === "stage"
      ? "bg-on-stage"
      : "bg-surface border border-border shadow-control";

  const activeTextCls =
    surface === "stage" ? "text-stage font-medium" : "text-ink font-medium";

  const idleTextCls =
    surface === "stage"
      ? "text-on-stage-2 hover:text-on-stage"
      : "text-ink-2 hover:text-ink";

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex max-w-full items-center rounded-full p-1 gap-0.5 h-12 ${containerCls} ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`btn-press relative inline-flex items-center justify-center h-10 px-3 sm:px-4 rounded-full text-[14px] sm:text-[15px] cursor-pointer select-none whitespace-nowrap ${
              active ? activeTextCls : idleTextCls
            }`}
          >
            {active ? (
              <motion.span
                layoutId={`seg-${groupId}`}
                transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
                aria-hidden="true"
                className={`absolute inset-0 rounded-full ${indicatorCls}`}
              />
            ) : null}
            <span
              data-text={opt.label}
              className="tab-stable relative z-10"
            >
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
