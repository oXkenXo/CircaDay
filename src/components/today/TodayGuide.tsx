"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useState } from "react";
import { EASE_OUT } from "@/lib/motion";

const STORAGE_KEY = "circaday:v1:guideDismissed";

const STEPS = [
  { num: "1", title: "Ceritakan harimu", text: "Isi tidur, kopi, layar, dan tugas di Kalimat hari ini." },
  { num: "2", title: "Lihat baterai", text: "Panggung menunjukkan energimu per jam, kapan segar dan kapan habis." },
  { num: "3", title: "Lakukan saran", text: "Ambil saran di bawah: kopi terakhir, jam tugas berat, atau jeda 30 detik." },
] as const;

/**
 * Panduan 3 langkah kunjungan pertama /hari-ini (E3b).
 * Bisa ditutup; status disimpan di localStorage (kunci circaday:v1:*).
 */
export function TodayGuide() {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    // Baca localStorage saat init klien; di server default tampil, lalu
    // TodayClient hanya merender komponen ini setelah store terhidrasi.
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem(STORAGE_KEY) !== "1";
    } catch {
      return true;
    }
  });

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Penyimpanan tidak tersedia; panduan hanya tersembunyi untuk sesi ini.
    }
  };

  return (
    <AnimatePresence initial={false}>
      {visible ? (
        <motion.div
          key="today-guide"
          initial={reduced ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -6 }}
          transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
          className="rounded-[18px] border border-border bg-surface p-5"
          aria-label="Panduan tiga langkah"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[15px] font-medium text-ink">
              Alur singkat di halaman ini
            </p>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Tutup panduan"
              className="btn-text-clean inline-flex items-center justify-center min-h-9 min-w-9 -mr-1 -mt-1 rounded-full text-ink-2 hover:text-ink cursor-pointer"
            >
              <X size={18} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
            </button>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3">
            {STEPS.map((s) => (
              <li key={s.num} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mono-slashed text-[14px] text-ink-2 shrink-0 pt-0.5"
                >
                  {s.num}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-medium text-ink">
                    {s.title}
                  </span>
                  <span className="text-[14px] leading-[1.5] text-ink-2">
                    {s.text}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
