"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronRight, Coffee, MonitorSmartphone, Wind } from "lucide-react";
import Link from "next/link";
import { EASE_OUT } from "@/lib/motion";

const ACTION_ICON = {
  recovery: Wind,
  caffeine_cutoff: Coffee,
  screen_off: MonitorSmartphone,
  reschedule: ChevronRight,
  nap: Wind,
} as const;

const ACTION_TEXT = {
  recovery: "Sesi pemulihan 30 detik",
  caffeine_cutoff: "Kopi terakhir sebelum batas",
  screen_off: "HP off lebih awal",
  reschedule: "Susun ulang jadwal tugas",
  nap: "Tidur siang 20 menit",
} as const;

export interface ActNowAction {
  key: string;
  label: string;
  href: string;
  onWhatIf?: () => void;
}

interface ActNowCardProps {
  /** 1–3 tindakan teratas; sudah disusun di TodayClient dari insight/fallback yang ada. */
  actions: ActNowAction[];
  caffeineCutoffLabel: string | null;
}

/**
 * Kartu "Lakukan sekarang" (E3b B3): 1–3 tindakan teratas di bawah baterai.
 * Tidak menghitung apa pun sendiri; hanya menampilkan data yang sudah ada.
 */
export function ActNowCard({ actions, caffeineCutoffLabel }: ActNowCardProps) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      <motion.div
        key="act-now-card"
        initial={reduced ? false : { opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
        className="col-span-4 md:col-span-8 lg:col-span-12"
      >
        <div className="rounded-[16px] border border-stage-line bg-stage-well p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-medium text-on-stage">
              Lakukan sekarang
            </h2>
            {caffeineCutoffLabel ? (
              <p className="text-[14px] text-on-stage-2 tabular">
                Batas kopimu hari ini: {caffeineCutoffLabel}
              </p>
            ) : null}
          </div>
          <ul className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-3">
            {actions.map((a) => {
              const Icon =
                ACTION_ICON[
                  (Object.keys(ACTION_ICON) as Array<keyof typeof ACTION_ICON>).find(
                    (k) => a.label === ACTION_TEXT[k],
                  ) ?? "recovery"
                ];
              const inner = (
                <>
                  <Icon
                    size={17}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    aria-hidden="true"
                  />
                  <span className="text-left">{a.label}</span>
                  <ChevronRight
                    size={15}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="btn-chevron shrink-0"
                    aria-hidden="true"
                  />
                </>
              );
              const cls =
                "inline-flex items-center gap-2 min-h-11 px-4 rounded-full bg-stage border border-stage-line text-on-stage text-[14px] font-medium hover:border-on-stage-2 transition-colors";
              return (
                <li key={a.key} className="sm:flex-1 min-w-0">
                  {a.onWhatIf ? (
                    <button type="button" onClick={a.onWhatIf} className={`${cls} w-full cursor-pointer`}>
                      {inner}
                    </button>
                  ) : (
                    <Link href={a.href} className={cls}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
