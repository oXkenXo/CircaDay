"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SourceLabel } from "@/components/ui/SourceLabel";
import type { AiSource } from "@/lib/ai/client";
import type { AiInsightOutput } from "@/lib/ai/schemas";
import { EASE_OUT } from "@/lib/motion";

interface InsightPanelProps {
  insight: AiInsightOutput | null;
  source: AiSource;
  loading: boolean;
  rateLimitSeconds: number;
  embedded?: boolean;
  detailOpen?: boolean;
  onDetailOpenChange?: (open: boolean) => void;
  onAction: (action: AiInsightOutput["suggestedAction"]) => void;
  onRefresh: () => void;
}

const ACTION_LABEL: Record<AiInsightOutput["suggestedAction"], string> = {
  recovery: "Mulai isi ulang energi",
  caffeine_cutoff: "Coba geser jam kopi",
  screen_off: "Coba HP off lebih awal",
  reschedule: "Lihat jadwal hari ini",
  nap: "Coba tidur siang 20 menit",
};

function normalizeZoneTerms(text: string): string {
  return text
    .replace(/\bKritis\b/g, "Kehabisan")
    .replace(/\bkritis\b/g, "kehabisan")
    .replace(/\bPuncak\b/g, "Segar")
    .replace(/\bStabil\b/g, "Cukup");
}

export function InsightPanel({
  insight,
  source,
  loading,
  rateLimitSeconds,
  embedded = false,
  detailOpen: controlledOpen,
  onDetailOpenChange,
  onAction,
  onRefresh,
}: InsightPanelProps) {
  const reduced = useReducedMotion();
  const [internalOpen, setInternalOpen] = useState(false);
  const detailOpen = controlledOpen ?? internalOpen;
  const setDetailOpen = (next: boolean) => {
    setInternalOpen(next);
    onDetailOpenChange?.(next);
  };

  const content = (
    <div id="saran" className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-ink truncate">
          Saran <span className="font-normal text-ink-2">untukmu</span>
        </h3>
        <SourceLabel source={source} />
      </div>

      {loading && !insight ? (
        /* Kerangka diam 2 baris — tanpa pulse/shimmer (FRONTEND.md 9.2) */
        <div className="flex flex-col gap-2.5 py-1" aria-busy="true">
          <div className="h-5 w-2/3 rounded-[4px] bg-band" />
          <div className="h-4 w-5/6 rounded-[4px] bg-band" />
          <p className="text-[14px] text-ink-2 pt-0.5">Menyusun saran…</p>
        </div>
      ) : insight ? (
        <div className="flex flex-col max-w-[64ch]">
          <div className="flex items-baseline justify-between gap-3">
            <h4 className="text-[16px] font-medium leading-[1.4] tracking-[-0.01em] text-ink min-w-0 flex-1">
              {normalizeZoneTerms(insight.headline)}
            </h4>
            <button
              type="button"
              aria-expanded={detailOpen}
              onClick={() => setDetailOpen(!detailOpen)}
              className="btn-text-clean text-[14px] font-medium text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap shrink-0 py-1"
            >
              {detailOpen ? "Tutup" : "Selengkapnya"}
            </button>
          </div>

          <AnimatePresence initial={false}>
            {detailOpen ? (
              <motion.div
                key="insight-detail"
                initial={reduced ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={reduced ? undefined : { opacity: 0, height: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.22, ease: EASE_OUT }
                }
                className="overflow-hidden"
              >
                <div className="flex flex-col gap-3 pt-2.5">
                  <p className="text-[15px] text-ink-2 leading-[1.6]">
                    {normalizeZoneTerms(insight.recommendation)}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-0.5">
                    <Button
                      variant="secondary"
                      onClick={() => onAction(insight.suggestedAction)}
                    >
                      {ACTION_LABEL[insight.suggestedAction]}
                    </Button>
                    <Button
                      variant="text"
                      disabled={loading || rateLimitSeconds > 0}
                      onClick={onRefresh}
                    >
                      {rateLimitSeconds > 0
                        ? `Coba lagi (${rateLimitSeconds}d)`
                        : loading
                          ? "Memperbarui…"
                          : "Perbarui saran"}
                    </Button>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <p className="text-[15px] text-ink-2">
            Saran akan menyesuaikan pola tidur, kafein, tugas, dan kondisi tubuhmu hari ini.
          </p>
          <div>
            <Button
              variant="secondary"
              disabled={loading || rateLimitSeconds > 0}
              onClick={onRefresh}
            >
              Minta saran hari ini
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return content;
  return <Panel>{content}</Panel>;
}
