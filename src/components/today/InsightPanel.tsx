"use client";

import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SourceLabel } from "@/components/ui/SourceLabel";
import type { AiSource } from "@/lib/ai/client";
import type { AiInsightOutput } from "@/lib/ai/schemas";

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

export function InsightPanel({
  insight,
  source,
  loading,
  rateLimitSeconds,
  onAction,
  onRefresh,
}: InsightPanelProps) {
  return (
    <Panel
      id="saran"
      title="Saran untukmu"
      rightSlot={<SourceLabel source={source} />}
    >
      {loading && !insight ? (
        /* Kerangka diam 3 baris — tanpa pulse/shimmer (FRONTEND.md 9.2) */
        <div className="flex flex-col gap-3 py-1" aria-busy="true">
          <div className="h-6 w-2/3 rounded-[6px] bg-border" />
          <div className="h-4 w-full rounded-[6px] bg-border" />
          <div className="h-4 w-5/6 rounded-[6px] bg-border" />
          <p className="text-[14px] text-ink-2 pt-1">Menyiapkan saran…</p>
        </div>
      ) : insight ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${insight.headline}-${insight.recommendation}`}
            initial={{ opacity: 0, filter: "blur(2px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(2px)" }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="flex flex-col gap-4 max-w-[65ch]"
          >
            <h3 className="text-section-title text-ink">{insight.headline}</h3>
            <p className="text-[16px] lg:text-[17px] text-ink leading-[1.6]">
              {insight.recommendation}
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
    </Panel>
  );
}
