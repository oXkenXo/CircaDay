"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { EASE_OUT, SPRING_SNAP, useCanHover } from "@/lib/motion";

const FAQ = [
  {
    q: "Apa itu baterai energi 24 jam?",
    a: "Kurva 24 sel yang memetakan sisa energimu tiap jam sejak bangun sampai tidur lagi. Dihitung dari jam tidur, kopi, durasi layar, tugas, serta hasil scan wajah atau cek bising bila kamu memakainya.",
  },
  {
    q: "Apakah video kamera dan audio mikrofon dikirim ke server?",
    a: "Tidak pernah. Scan wajah (MediaPipe) dan cek bising (Web Audio) berjalan seluruhnya di browser perangkatmu, lalu kamera dan mikrofon mati otomatis setelah selesai. Server hanya menerima ringkasan angka saat kamu meminta saran AI.",
  },
  {
    q: "Seberapa akurat perhitungannya?",
    a: "CircaDay memakai model heuristik terbuka dengan konstanta yang transparan, dan hasil scan wajah menjadi sinyal untuk refleksi, bukan ukuran klinis.",
  },
  {
    q: "Apakah CircaDay ini alat medis?",
    a: "Bukan. CircaDay tidak mendiagnosis, mengobati, atau memberi saran medis. Jika kamu mengalami gangguan tidur atau kelelahan berkepanjangan, berkonsultasilah dengan tenaga kesehatan.",
  },
  {
    q: "Apakah harus membuat akun dulu?",
    a: "Tidak. Kamu bisa langsung memakai simulator, scan sensor, pemulihan 30 detik, dan riwayat lokal tanpa mendaftar. Akun hanya dibutuhkan jika ingin sinkronisasi lintas perangkat.",
  },
] as const;

/**
 * Accordion FAQ 5 pertanyaan untuk Landing bagian 7 (4+8).
 */
export function LandingFaq() {
  const reduced = useReducedMotion();
  const canHover = useCanHover();
  const shouldEnter = !reduced;
  const shouldHover = !reduced && canHover;
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-2.5 w-full">
      {FAQ.map((item, i) => {
        const isOpen = open === i;
        return (
          <motion.div
            key={item.q}
            initial={shouldEnter ? { opacity: 0, y: 14 } : false}
            whileInView={shouldEnter ? { opacity: 1, y: 0 } : undefined}
            viewport={shouldEnter ? { once: true, amount: 0.1 } : undefined}
            whileHover={shouldHover ? { y: -2 } : undefined}
            transition={
              shouldEnter
                ? { duration: 0.36, delay: i * 0.045, ease: EASE_OUT, y: SPRING_SNAP }
                : SPRING_SNAP
            }
            className="rounded-[4px] border border-border bg-surface overflow-hidden transition-colors duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink-2/50"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${i}`}
              onClick={() => setOpen(isOpen ? null : i)}
              className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 min-h-12 cursor-pointer hover:bg-bg/60 transition-colors"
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
                  <p className="px-5 pb-4 text-[16px] leading-[1.6] text-ink-2 max-w-[64ch]">
                    {item.a}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
