"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { BitField } from "@/components/ambient/BitField";
import type {
  AmbientColumnInput,
  AmbientZone,
  BitFieldVariant,
} from "@/lib/ambient";
import { EASE_OUT, SPRING_SNAP, useCanHover } from "@/lib/motion";

interface PanelProps {
  id?: string;
  title?: string;
  titleId?: string;
  rightSlot?: ReactNode;
  /** Tanda khas 4.7 opsional: sudut kanan atas terpotong 16px (maks 1 Panel utama per halaman) */
  chamfered?: boolean;
  /** Lapisan Bit ambient opsional (DESIGN 4.10). Default mati agar tidak semua kartu ramai. */
  ambient?: BitFieldVariant;
  /** Zona warna Lapisan Bit (diambil dari energi SEKARANG). */
  ambientZone?: AmbientZone;
  /** Data untuk varian pembawa data (`decay`, `ticks`, `progress`). */
  ambientData?: AmbientColumnInput;
  /** Seed stabil per kartu (default dari `id` atau `title`). */
  ambientSeed?: string | number;
  /** Aktifkan animasi masuk saat di-scroll (Motion whileInView). Default true. */
  animate?: boolean;
  /** Aktifkan efek hover halus di perangkat pointer halus (mouse/trackpad). Default true. */
  hoverable?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Panel satu tingkat (DESIGN.md v2 revisi 14 Des & 4.10):
 * latar `surface`, garis 1px `border`, radius tegas 4px, tanpa motif dekoratif,
 * dengan animasi masuk + hover GPU Motion (aman di 60Hz, 120Hz, dan tanpa sticky-hover di HP).
 */
export function Panel({
  id,
  title,
  titleId,
  rightSlot,
  chamfered = false,
  ambient,
  ambientZone = "segar",
  ambientData,
  ambientSeed,
  animate = true,
  hoverable = true,
  className = "",
  children,
}: PanelProps) {
  const reduced = useReducedMotion();
  const canHover = useCanHover();
  const headingId = titleId ?? (id ? `${id}-heading` : undefined);
  const resolvedSeed = ambientSeed ?? id ?? title ?? "panel";

  const shouldEnter = animate && !reduced;
  const shouldHover = hoverable && !reduced && canHover;

  const motionProps = {
    initial: shouldEnter ? { opacity: 0, y: 16 } : (false as const),
    whileInView: shouldEnter ? { opacity: 1, y: 0 } : undefined,
    viewport: shouldEnter ? { once: true, amount: 0.08 } : undefined,
    whileHover: shouldHover ? { y: -2 } : undefined,
    transition: shouldEnter
      ? { duration: 0.42, ease: EASE_OUT, y: SPRING_SNAP }
      : SPRING_SNAP,
  };

  if (chamfered) {
    return (
      <motion.section
        id={id}
        aria-labelledby={title ? headingId : undefined}
        {...motionProps}
        className={`relative p-4 sm:p-6 ${className}`.trim()}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 panel-chamfer-frame z-0 overflow-hidden"
        >
          {ambient ? (
            <BitField
              variant={ambient}
              zone={ambientZone}
              data={ambientData}
              seed={resolvedSeed}
            />
          ) : null}
        </span>
        <div className="relative z-10 flex flex-col flex-1 h-full">
          {title ? (
            <div className="flex items-baseline justify-between gap-3 mb-4">
              <h2 id={headingId} className="text-section-title text-ink">
                {title}
              </h2>
              {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
            </div>
          ) : null}
          {children}
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      {...motionProps}
      className={`relative bg-surface border border-border rounded-[4px] shadow-[var(--shadow-panel)] p-4 sm:p-6 transition-colors duration-200 ${
        hoverable ? "[@media(hover:hover)_and_(pointer:fine)]:hover:border-ink-2/50" : ""
      } ${className}`.trim()}
    >
      {ambient ? (
        <BitField
          variant={ambient}
          zone={ambientZone}
          data={ambientData}
          seed={resolvedSeed}
        />
      ) : null}
      <div className="relative z-10 flex flex-col flex-1 h-full">
        {title ? (
          <div className="flex items-baseline justify-between gap-3 mb-4">
            <h2 id={headingId} className="text-section-title text-ink">
              {title}
            </h2>
            {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
          </div>
        ) : null}
        {children}
      </div>
    </motion.section>
  );
}
