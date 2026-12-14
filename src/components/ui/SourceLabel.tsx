"use client";

import { AnimatePresence, motion } from "motion/react";
import type { AiSource } from "@/lib/ai/client";

interface SourceLabelProps {
  source: AiSource;
}

/**
 * Label sumber saran polos 14px ink-2 (DESIGN.md 8 & FRONTEND.md 9.3).
 * Bukan pil berwarna, tanpa ikon sparkle.
 */
export function SourceLabel({ source }: SourceLabelProps) {
  const label = source === "ai" ? "Dari AI" : "Saran lokal";

  return (
    <span
      aria-live="polite"
      className="inline-flex text-[14px] text-ink-2 whitespace-nowrap shrink-0"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={label}
          initial={{ opacity: 0, filter: "blur(2px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(2px)" }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
