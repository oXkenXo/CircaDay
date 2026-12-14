"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
  onAction,
  onRefresh,
}: InsightPanelProps) {
  const reduced = useReducedMotion();

  return (
    <Panel id="saran">
      <div className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="mono-slashed text-[14px] text-ink-2 shrink-0">03</span>
            <h2 className="text-section-title text-ink truncate">
              Saran <span className="font-normal text-ink-2">untukmu</span>
            </h2>
          </div>
          <SourceLabel source={source} />
        </div>

        {loading && !insight ? (
          /* Kerangka diam 3 baris — tanpa pulse/shimmer (FRONTEND.md 9.2) */
          <div className="flex flex-col gap-3 py-1" aria-busy="true">
            <div className="h-6 w-2/3 rounded-[6px] bg-band" />
            <div className="h-4 w-full rounded-[6px] bg-band" />
            <div className="h-4 w-5/6 rounded-[6px] bg-band" />
            <p className="text-[14px] text-ink-2 pt-1">Menyusun saran…</p>
          </div>
        ) : insight ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${insight.headline}-${insight.recommendation}`}
              initial={reduced ? false : { opacity: 0, filter: "blur(2px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={reduced ? undefined : { opacity: 0, filter: "blur(2px)" }}
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.2, ease: EASE_OUT }
              }
              className="flex flex-col gap-3.5 max-w-[64ch]"
            >
              <h3 className="text-[20px] font-bold leading-[1.25] tracking-[-0.015em] text-ink">
                {normalizeZoneTerms(insight.headline)}
              </h3>
              <p className="text-[16px] text-ink-2 leading-[1.6]">
                {normalizeZoneTerms(insight.recommendation)}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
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
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="flex flex-col gap-3">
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
    </Panel>
  );
}
