"use client";

import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";
import type { EngineResult, HourRow, Zone } from "@/lib/engine/engine";
import { ZONE_LABEL } from "@/lib/format";
import { SPRING_SNAP } from "@/lib/motion";

interface CompactInstrumentBarProps {
  visible: boolean;
  result: EngineResult;
  bedZone: Zone;
  nowPct: number | null;
  nowZone: Zone | null;
  whatIfActive: boolean;
  onToggleWhatIf: () => void;
  onScrollToStage: () => void;
}

function barNowColorClass(zone: Zone): string {
  switch (zone) {
    case "Puncak":
      return "text-stage-segar";
    case "Stabil":
      return "text-stage-cukup";
    case "Rendah":
      return "text-on-stage-2";
    case "Kritis":
      return "text-accent";
  }
}

function miniCellBgClass(row: HourRow): string {
  if (row.phase === "sleep") return "cell-sleep-hatch";
  switch (row.zone) {
    case "Puncak":
      return "bg-stage-segar";
    case "Stabil":
      return "bg-stage-cukup";
    case "Rendah":
      return "bg-stage-lelah";
    case "Kritis":
      return "bg-accent";
  }
}

/**
 * INSTRUMEN RINGKAS sticky 64px (A5, FRONTEND.md 8.1):
 * - Muncul mulus saat panggung ENERGIMU keluar dari viewport.
 * - Latar gelap `stage`, TANPA tokoh (DESIGN 8.4), live 24 sel mini + persen + zona + Kesiapan tidur + tombol "Coba ubah kebiasaan".
 * - Sel yang berubah saat input diubah berkedip kilau lembut (M3).
 * - Klik area baterai → scroll halus kembali ke panggung.
 */
export function CompactInstrumentBar({
  visible,
  result,
  bedZone,
  nowPct,
  nowZone,
  whatIfActive,
  onToggleWhatIf,
  onScrollToStage,
}: CompactInstrumentBarProps) {
  const reduced = useReducedMotion();
  const prevEnergyRef = useRef<number[] | null>(null);
  const [changedState, setChangedState] = useState<{
    wave: number;
    indices: Set<number>;
  }>({ wave: 0, indices: new Set() });

  useEffect(() => {
    const cur = result.rows.map((r) => Math.round(r.energy));
    const prev = prevEnergyRef.current;
    prevEnergyRef.current = cur;
    if (!prev || reduced) return;
    const changed = new Set<number>();
    for (let i = 0; i < cur.length; i++) {
      if (Math.abs(cur[i] - (prev[i] ?? cur[i])) >= 1) {
        changed.add(i);
      }
    }
    if (changed.size === 0) return;
    const t = setTimeout(() => {
      setChangedState((s) => ({ wave: s.wave + 1, indices: changed }));
    }, 0);
    return () => clearTimeout(t);
  }, [result.rows, reduced]);

  const pct = Math.round(result.energyAtBed);
  const roundedNow = nowPct !== null ? Math.round(nowPct) : null;
  const sleepReadiness = Math.round(result.sleepReadiness);
  const isCritical = bedZone === "Kritis";
  const barSummaryLabel =
    roundedNow !== null
      ? `Ringkasan baterai energi: sekarang ${roundedNow}%, saat tidur ${pct}% ${ZONE_LABEL[bedZone]}`
      : `Ringkasan baterai energi: saat tidur ${pct}% ${ZONE_LABEL[bedZone]}`;

  return (
    <AnimatePresence initial={false}>
      {visible ? (
        <motion.div
          key="compact-instrument-bar"
          role="region"
          aria-label={barSummaryLabel}
          initial={reduced ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -10 }}
          transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
          style={{ top: "var(--app-header-offset, 64px)" }}
          className="fixed inset-x-0 z-30 h-16 bg-stage text-on-stage border-b border-stage-line"
        >
          <div className="mx-auto max-w-[1200px] h-full px-3 sm:px-4 md:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-5">
            {/* Area klik → scroll halus kembali ke panggung */}
            <button
              type="button"
              onClick={onScrollToStage}
              aria-label={`${barSummaryLabel}. Ketuk untuk kembali ke panggung baterai`}
              title="Kembali ke panggung baterai di atas"
              className="flex-1 min-w-0 h-full flex items-center gap-2.5 sm:gap-4 text-left cursor-pointer group"
            >
              {/* 24 sel mini live (boleh tersembunyi di mobile <640px, tanpa tokoh) */}
              <div
                aria-hidden="true"
                className="hidden sm:flex items-center shrink-0"
              >
                <div className="w-[128px] md:w-[176px] h-7 rounded-[6px] bg-stage-well border border-stage-line p-[3px] flex gap-[1.5px]">
                  {result.rows.map((row, i) => {
                    const pulse = !reduced && changedState.indices.has(i);
                    return (
                      <span
                        key={row.h}
                        className={`relative flex-1 h-full rounded-[2px] overflow-hidden transition-colors duration-[var(--dur-select)] ${miniCellBgClass(row)}`}
                      >
                        {pulse ? (
                          <span
                            key={`m3-${changedState.wave}-${i}`}
                            style={
                              {
                                "--charge-delay": `${(i % 8) * 18}ms`,
                              } as React.CSSProperties
                            }
                            className="cell-charge-sweep pointer-events-none absolute inset-0"
                          />
                        ) : null}
                      </span>
                    );
                  })}
                </div>
                <span className="w-1 h-3 rounded-r-[2px] bg-stage-line shrink-0" />
              </div>

              {/* Dua nilai berlabel: Sekarang XX% dan Saat tidur X% · Zona */}
              <div className="flex items-baseline gap-2 sm:gap-3 min-w-0 tabular overflow-hidden">
                {roundedNow !== null && nowZone !== null ? (
                  <>
                    <span className="inline-flex items-baseline gap-1 sm:gap-1.5 shrink-0">
                      <span className="text-[14px] text-on-stage-2 whitespace-nowrap">
                        Sekarang
                      </span>
                      <span
                        className={`font-display font-bold text-[18px] sm:text-[20px] leading-none tracking-[-0.02em] ${barNowColorClass(nowZone)}`}
                      >
                        <RollingNumber
                          value={String(roundedNow)}
                          unit="%"
                          zoneKey={nowZone}
                        />
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-stage-line shrink-0"
                    >
                      ·
                    </span>
                  </>
                ) : null}

                <span className="inline-flex items-baseline gap-1 sm:gap-1.5 min-w-0 truncate">
                  <span className="text-[14px] text-on-stage-2 whitespace-nowrap shrink-0">
                    <span className="hidden min-[390px]:inline">Saat tidur</span>
                    <span className="min-[390px]:hidden">Tidur</span>
                  </span>
                  <span
                    className={`font-display font-bold text-[18px] sm:text-[20px] leading-none tracking-[-0.02em] shrink-0 ${
                      isCritical ? "text-accent" : "text-on-stage"
                    }`}
                  >
                    <RollingNumber value={String(pct)} unit="%" zoneKey={bedZone} />
                  </span>
                  <span className="hidden sm:inline text-[14px] sm:text-[15px] font-medium text-on-stage truncate">
                    · {ZONE_LABEL[bedZone]}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className="hidden lg:inline text-stage-line shrink-0"
                >
                  ·
                </span>
                <span className="hidden lg:inline text-[14px] text-on-stage-2 whitespace-nowrap">
                  Siap tidur nyenyak:{" "}
                  <strong className="font-medium text-on-stage">
                    {sleepReadiness}/100
                  </strong>
                </span>
                <ArrowUp
                  size={14}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                  className="hidden lg:inline-block text-on-stage-2 transition-transform group-hover:-translate-y-0.5 shrink-0"
                />
              </div>
            </button>

            {/* Tombol aksi cepat: Coba ubah kebiasaan */}
            <Button
              variant="toggle"
              surface="stage"
              active={whatIfActive}
              onClick={onToggleWhatIf}
              className="!h-10 !px-2.5 sm:!px-4 text-[14px] shrink-0 whitespace-nowrap"
            >
              <span className="sm:hidden">Ubah kebiasaan</span>
              <span className="hidden sm:inline">Coba ubah kebiasaan</span>
            </Button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
