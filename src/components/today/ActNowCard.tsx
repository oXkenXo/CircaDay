"use client";

import { ChevronRight, Coffee, ListChecks, MonitorSmartphone, Wind } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { EASE_OUT } from "@/lib/motion";

export type ActNowKind =
  | "recovery"
  | "caffeine_cutoff"
  | "screen_off"
  | "reschedule"
  | "nap";

const ACTION_ICON = {
  recovery: Wind,
  caffeine_cutoff: Coffee,
  screen_off: MonitorSmartphone,
  reschedule: ListChecks,
  nap: Wind,
} as const;

export interface ActNowAction {
  key: string;
  kind: ActNowKind;
  label: string;
  effectPreview: string;
  /** Angka ringkas tambahan opsional di kanan (mis. "0/20%" untuk bonus pemulihan harian). */
  meta?: string;
  href: string;
  onWhatIf?: () => void;
}

interface ActNowCardProps {
  actions: ActNowAction[];
  caffeineCutoffLabel: string | null;
  recentlyUpdated?: boolean;
}

/**
 * Baris "Lakukan sekarang" di zona LAKUKAN INI (A5, FRONTEND.md 8.1):
 * - 1–3 tindakan teratas, satu baris ringkas (min-h 48px) dengan efek singkat di kanan ("+4 poin", "+6–10%").
 * - Menampilkan tanda "diperbarui" selama 1,2 detik saat input di KONDISIMU berubah.
 * - Baris bergaris rambut di dalam wadah zona, bukan kartu bertumpuk.
 */
export function ActNowCard({
  actions,
  recentlyUpdated = false,
}: ActNowCardProps) {
  const reduced = useReducedMotion();

  return (
    <div id="lakukan-sekarang" className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">
            Lakukan sekarang
          </h3>
          <AnimatePresence initial={false}>
            {recentlyUpdated ? (
              <motion.span
                key="act-updated-cue"
                initial={reduced ? false : { opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.2, ease: EASE_OUT }
                }
                className="text-[14px] font-medium text-ink-2"
              >
                diperbarui
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <ul className="divide-y divide-border border-t border-border">
        {actions.map((a, i) => {
          const Icon = ACTION_ICON[a.kind];
          const isPositive = a.effectPreview.trim().startsWith("+");
          const inner = (
            <>
              <span className="flex items-center gap-2.5 min-w-0 flex-1">
                <Icon
                  size={18}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  className="text-ink shrink-0"
                  aria-hidden="true"
                />
                <span
                  title={a.label}
                  className="text-[16px] font-medium text-ink truncate"
                >
                  {a.label}
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0 tabular">
                <span
                  className={`text-[14px] whitespace-nowrap ${
                    isPositive ? "font-medium text-positive-text" : "text-ink-2"
                  }`}
                >
                  {a.effectPreview}
                </span>
                {a.meta ? (
                  <span className="hidden sm:inline text-[14px] text-ink-2 whitespace-nowrap">
                    {a.meta}
                  </span>
                ) : null}
                <ChevronRight
                  size={16}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  className="text-ink-2 group-hover:text-ink group-hover:translate-x-0.5 transition-transform shrink-0"
                  aria-hidden="true"
                />
              </span>
            </>
          );

          const rowCls =
            `${i === 0 ? "bg-band " : ""}group flex items-center justify-between gap-2.5 w-[calc(100%+16px)] min-h-[48px] py-2 px-2 -mx-2 rounded-[4px] text-left hover:bg-band transition-colors no-underline cursor-pointer`;

          return (
            <li key={a.key}>
              {a.onWhatIf ? (
                <button type="button" onClick={a.onWhatIf} className={rowCls}>
                  {inner}
                </button>
              ) : (
                <Link href={a.href} className={rowCls}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
