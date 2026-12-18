"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { ScanSweep } from "@/components/ambient/ScanSweep";
import { EASE_OUT } from "@/lib/motion";

interface StageProps {
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
  /** Aktifkan grid 12 kolom di dalam panggung (DESIGN 4.1 & 5.4) */
  withGrid?: boolean;
  /** Tanda khas 4.7: blok persegi `band` digeser 12px ke kanan-bawah di belakang bintang halaman (maks 1/halaman, >=1024px) */
  offsetBlock?: boolean;
  /** Tanda khas 4.7: kutub baterai 8×48px di tengah sisi kanan (HANYA pada panggung TANPA Battery24, maks 1/halaman, >=1024px) */
  batteryTerminal?: boolean;
  /** Kilau pindai tipis 1px tiap ~9 detik di Panggung gelap (DESIGN 4.10). Default aktif. */
  scanSweep?: boolean;
  /** Aktifkan animasi masuk halus saat muncul di viewport. Default true. */
  animate?: boolean;
  children: ReactNode;
}

/**
 * Lapisan L3 Panggung Instrumen (DESIGN.md v2 revisi 14 Des & 4.10):
 * - Radius tegas 4px + sudut kanan atas terpotong 16px (mobile 12px) via `.stage-chamfer-frame`
 * - Lapisan konten berada di luar `clip-path` agar tooltip, popover, & cincin fokus tidak pernah terpotong
 * - ScanSweep 1px tipis berjalan di dalam lapisan latar (di belakang konten & dimask di atas angka utama).
 */
export function Stage({
  id,
  ariaLabel,
  ariaLabelledBy,
  className = "",
  withGrid = false,
  offsetBlock = false,
  batteryTerminal = false,
  scanSweep = true,
  animate = true,
  children,
}: StageProps) {
  const reduced = useReducedMotion();
  const shouldEnter = animate && !reduced;

  return (
    <motion.section
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      initial={shouldEnter ? { opacity: 0, y: 18 } : false}
      whileInView={shouldEnter ? { opacity: 1, y: 0 } : undefined}
      viewport={shouldEnter ? { once: true, amount: 0.06 } : undefined}
      transition={{ duration: 0.48, ease: EASE_OUT }}
      className="relative stage-surface"
    >
      {/* Blok offset band 12px kanan-bawah (DESIGN 4.7, hanya >=1024px) */}
      {offsetBlock ? (
        <span
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-0 translate-x-3 translate-y-3 bg-band z-0"
        />
      ) : null}

      {/* Lapisan latar panggung bersudut terpotong (clip-path terpisah dari konten) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 stage-frame-wrap z-0"
      >
        <span className="absolute inset-0 stage-chamfer-frame overflow-hidden">
          {scanSweep ? (
            <ScanSweep seed={id ?? ariaLabel ?? "stage"} />
          ) : null}
        </span>
      </span>

      {/* Kutub baterai 8×48px di sisi kanan untuk panggung tanpa Battery24 (DESIGN 4.7, >=1024px) */}
      {batteryTerminal ? (
        <span
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute top-1/2 -right-2 -translate-y-1/2 w-2 h-12 stage-terminal z-0"
        />
      ) : null}

      {/* Konten panggung di atas lapisan latar, bebas dari clip-path */}
      <div
        className={`relative z-10 p-5 md:p-8 ${
          withGrid
            ? "grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-4 md:gap-6"
            : ""
        } ${className}`.trim()}
      >
        {children}
      </div>
    </motion.section>
  );
}
