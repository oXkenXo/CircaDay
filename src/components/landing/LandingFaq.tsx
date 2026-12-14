"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { EASE_OUT } from "@/lib/motion";

const FAQ = [
  {
    q: "Apa itu baterai energi?",
    a: "Kurva 24 sel yang menunjukkan energimu per jam, dari jam bangun sampai jam tidur. Dihitung dari rumus yang sama untuk semua orang, lalu disesuaikan dengan profilmu.",
  },
  {
    q: "Seberapa akurat?",
    a: "Ini alat bantu refleksi, bukan pengukur medis. Kurva berasal dari model heuristik yang konstantanya transparan, dan hasil scan wajah hanya indikatif.",
  },
  {
    q: "Apakah ini alat medis?",
    a: "Bukan. CircaDay tidak mendiagnosis atau memberi saran medis. Kalau kamu khawatir dengan kondisi tidur atau energimu, bicara dengan tenaga kesehatan.",
  },
  {
    q: "Perlu akun?",
    a: "Tidak. Semua fitur utama bisa dipakai tanpa daftar. Akun hanya perlu kalau kamu ingin menyimpan data ke cloud dan membuka panel admin.",
  },
] as const;

/**
 * FAQ pendek 4 pertanyaan di bawah bagian privasi. Server-safe layout,
 * hanya client karena accordion motion.
 */
export function LandingFaq() {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-2 max-w-[64ch]">
      {FAQ.map((item, i) => {
        const isOpen = open === i;
        return (
          <div
            key={item.q}
            className="rounded-[12px] border border-border bg-surface overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${i}`}
              onClick={() => setOpen(isOpen ? null : i)}
              className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 min-h-11 cursor-pointer"
            >
              <span className="text-[16px] font-medium text-ink">{item.q}</span>
              <ChevronDown
                size={18}
                strokeWidth={1.75}
                absoluteStrokeWidth
                aria-hidden="true"
                className={`shrink-0 text-ink-2 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  key={`faq-panel-${i}`}
                  id={`faq-panel-${i}`}
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduced ? undefined : { height: 0, opacity: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 0.2, ease: EASE_OUT }
                  }
                  className="overflow-hidden"
                >
                  <p className="px-5 pb-4 text-[15px] leading-[1.6] text-ink-2">
                    {item.a}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
