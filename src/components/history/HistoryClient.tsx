"use client";

import { ChevronRight, Download } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Battery24, MiniBattery } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import type { TrendPoint } from "@/components/history/TrendChart";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SectionDivider } from "@/components/ui/SectionDivider";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { SourceLabel } from "@/components/ui/SourceLabel";
import { Stage } from "@/components/ui/Stage";
import { sumFactorTotals, toEngineInput } from "@/lib/adapters/toEngineInput";
import { type AiSource, requestAiWeeklyPattern } from "@/lib/ai/client";
import type { AiWeeklyPatternOutput } from "@/lib/ai/schemas";
import {
  DEFAULT_CONSTANTS,
  simulate,
  withConstants,
} from "@/lib/engine/engine";
import {
  formatDayShortId,
  formatHour,
  formatMg,
  formatNumberId,
  formatPct,
  formatShortDateId,
  LOAD_LABEL,
  shiftIsoDate,
  ZONE_LABEL,
} from "@/lib/format";
import { useTodayIsoWib } from "@/lib/hooks/useClientClock";
import { EASE_OUT } from "@/lib/motion";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { useUiStore } from "@/lib/stores/uiStore";

const LazyTrendChart = dynamic(
  () => import("@/components/history/TrendChart").then((m) => m.TrendChart),
  {
    ssr: false,
    loading: () => (
      <div
        className="w-full h-[240px] rounded-[12px] bg-band"
        aria-busy="true"
      />
    ),
  },
);

function stageCellClass(phase: "awake" | "sleep", zone: string): string {
  if (phase === "sleep") return "cell-sleep-hatch";
  if (zone === "Puncak") return "bg-stage-segar cell-sheen";
  if (zone === "Stabil") return "bg-stage-cukup cell-sheen";
  if (zone === "Rendah") return "bg-stage-lelah cell-sheen";
  return "bg-accent cell-sheen";
}

function formatIdDecimals(text: string): string {
  return text.replace(/(\d)\.(\d)/g, "$1,$2");
}

function escapeCsv(
  val: string | number | boolean | null | undefined,
): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

interface HoveredCellInfo {
  date: string;
  clock: number;
  energy: number;
  zoneLabel: string;
}

export function HistoryClient() {
  const reduced = useReducedMotion();
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<HoveredCellInfo | null>(null);
  const [pattern, setPattern] = useState<AiWeeklyPatternOutput | null>(null);
  const [patternSource, setPatternSource] = useState<AiSource>("fallback");
  const [patternLoading, setPatternLoading] = useState(false);

  const logsMap = useDayStore((s) => s.logs);
  const tasks = useTaskStore((s) => s.tasks);
  const chronotype = useProfileStore((s) => s.chronotype);
  const caffeineSensitivity = useProfileStore((s) => s.caffeineSensitivity);
  const targetSleepHours = useProfileStore((s) => s.targetSleepHours);
  const cms = useCmsStore((s) => s.cms);
  const isDemoMode = useStatusStore((s) => s.isDemoMode);
  const setAiSource = useStatusStore((s) => s.setAiSource);
  const showToast = useStatusStore((s) => s.showToast);
  const setDemoConfirmOpen = useUiStore((s) => s.setDemoConfirmOpen);

  const profile = useMemo(
    () => ({ chronotype, caffeineSensitivity, targetSleepHours }),
    [chronotype, caffeineSensitivity, targetSleepHours],
  );
  const K = useMemo(
    () => withConstants(cms.engineConstants ?? DEFAULT_CONSTANTS),
    [cms.engineConstants],
  );

  const today = useTodayIsoWib();
  const minDate = useMemo(
    () => shiftIsoDate(today, -(rangeDays - 1)),
    [today, rangeDays],
  );

  const entries = useMemo(() => {
    return Object.values(logsMap)
      .filter((log) => log.log_date >= minDate && log.log_date <= today)
      .sort((a, b) => a.log_date.localeCompare(b.log_date))
      .map((log) => {
        const dayTasks = tasks.filter((t) => t.log_date === log.log_date);
        const sim = simulate(toEngineInput(log, dayTasks, profile), K);
        return { log, dayTasks, sim };
      });
  }, [logsMap, minDate, today, tasks, profile, K]);

  const trendData: TrendPoint[] = useMemo(
    () =>
      entries.map(({ log, sim }) => ({
        date: log.log_date,
        label: formatDayShortId(log.log_date),
        avgEnergy: Math.round(sim.avgEnergy),
        sleepReadiness: Math.round(sim.sleepReadiness),
      })),
    [entries],
  );

  const stats = useMemo(() => {
    if (entries.length === 0) return null;
    const avgE =
      entries.reduce((s, e) => s + e.sim.avgEnergy, 0) / entries.length;
    const avgSleep =
      entries.reduce((s, e) => s + e.log.sleep_hours, 0) / entries.length;
    const avgScreen =
      entries.reduce((s, e) => s + e.log.screen_hours, 0) / entries.length;
    const totalRecovery = entries.reduce(
      (s, e) => s + e.log.recovery_entries.length,
      0,
    );
    const highest = entries.reduce((best, cur) =>
      cur.sim.avgEnergy > best.sim.avgEnergy ? cur : best,
    );
    const lowest = entries.reduce((worst, cur) =>
      cur.sim.avgEnergy < worst.sim.avgEnergy ? cur : worst,
    );

    const factorAgg = { layar: 0, tugas: 0, bising: 0, lelah: 0, tidur: 0 };
    for (const { log, sim } of entries) {
      const f = sumFactorTotals(sim);
      factorAgg.layar += f.layar;
      factorAgg.tugas += f.tugas;
      factorAgg.bising += f.bising;
      factorAgg.lelah += f.lelah;
      factorAgg.tidur +=
        Math.max(0, profile.targetSleepHours - log.sleep_hours) * 10;
    }

    const dominantMap: [string, number][] = [
      ["paparan layar", factorAgg.layar],
      ["kurang tidur", factorAgg.tidur],
      ["beban tugas berat", factorAgg.tugas],
      ["kebisingan ruangan", factorAgg.bising],
      ["tingkat lelah tubuh", factorAgg.lelah],
    ];
    dominantMap.sort((a, b) => b[1] - a[1]);

    return {
      avgE,
      avgSleep,
      avgScreen,
      totalRecovery,
      highest,
      lowest,
      dominantLabel: dominantMap[0][0],
    };
  }, [entries, profile.targetSleepHours]);

  // Panggil AI Pola Mingguan saat >= 7 hari tersedia (FR-27)
  const lastSeven = useMemo(() => entries.slice(-7), [entries]);
  useEffect(() => {
    if (lastSeven.length < 7) {
      return;
    }

    let cancelled = false;
    async function loadWeekly() {
      await Promise.resolve();
      if (cancelled) return;
      setPatternLoading(true);
      const res = await requestAiWeeklyPattern({
        days: lastSeven.map(({ log, dayTasks, sim }) => ({
          date: log.log_date,
          avgEnergy: Math.round(sim.avgEnergy),
          sleepHours: log.sleep_hours,
          screenHours: log.screen_hours,
          caffeineMg: log.caffeine_entries.reduce((s, c) => s + c.mg, 0),
          lateCaffeine: log.caffeine_entries.some(
            (c) => c.time > sim.caffeineCutoff,
          ),
          heavyTaskCount: dayTasks.filter((t) => t.mental_load === "heavy")
            .length,
          recoveryCount: log.recovery_entries.length,
          ...(log.noise_category ? { noiseCategory: log.noise_category } : {}),
          ...(log.fatigue_score !== null
            ? { fatigueScore: log.fatigue_score }
            : {}),
        })),
      });
      if (cancelled) return;
      setPatternLoading(false);
      if (res.ok) {
        setPattern(res.data);
        setPatternSource(res.source);
        setAiSource(res.source);
      }
    }
    void loadWeekly();
    return () => {
      cancelled = true;
    };
  }, [lastSeven, setAiSource]);

  const handleExportCsv = () => {
    if (entries.length === 0) return;
    const lines = [
      "tanggal,bangun,tidur_jam,layar_jam,intensitas_layar,hp_off,target_tidur,kafein_mg,sesi_pemulihan,rata_energi,kesiapan_tidur,jumlah_tugas",
      ...entries.map(({ log, dayTasks, sim }) =>
        [
          log.log_date,
          formatHour(log.wake_hour),
          log.sleep_hours,
          log.screen_hours,
          log.screen_intensity,
          formatHour(log.screen_off_time),
          formatHour(log.target_bedtime),
          log.caffeine_entries.reduce((s, c) => s + c.mg, 0),
          log.recovery_entries.length,
          Math.round(sim.avgEnergy),
          Math.round(sim.sleepReadiness),
          dayTasks.length,
        ]
          .map(escapeCsv)
          .join(","),
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const filename = `circaday-riwayat-${today}.csv`;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`File ${filename} diunduh.`);
  };

  const visiblePattern = lastSeven.length < 7 ? null : pattern;

  const selectedEntry = useMemo(
    () => entries.find((e) => e.log.log_date === selectedDate) ?? null,
    [entries, selectedDate],
  );

  // Label sumbu jam 24 kolom untuk peta 7x24 (mengikuti jam bangun hari terbaru)
  const mapHourAxis = useMemo(() => {
    const refRows = lastSeven[lastSeven.length - 1]?.sim.rows;
    if (!refRows) return [];
    return refRows.map((r, idx) => ({
      idx,
      label: formatHour(r.clock),
    }));
  }, [lastSeven]);

  // Keadaan kosong (FRONTEND.md 9.2 & DESIGN 13 no. 10)
  if (entries.length === 0) {
    return (
      <div className="mx-auto max-w-[680px] px-4 md:px-6 py-14 lg:py-20">
        <Panel motif="wave">
          <div className="py-6 flex flex-col items-center text-center gap-5">
            <Character
              zone="Stabil"
              fill={55}
              size={112}
              expression="Cukup"
              blinking
            />
            <div className="flex flex-col gap-2">
              <h1 className="text-page-title text-ink">
                Riwayat{" "}
                <span className="font-normal text-ink-2">belum terisi</span>
              </h1>
              <p className="text-[16px] text-ink-2 max-w-[44ch]">
                Belum ada catatan harian. Isi hari ini dulu atau muat data
                contoh 7 hari untuk melihat peta energi dan trennya.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/hari-ini"
                className="btn-press btn-trim inline-flex items-center justify-center h-12 px-6 rounded-full bg-ink text-on-ink font-medium text-[15px] no-underline"
              >
                Isi hari ini
              </Link>
              <Button
                variant="secondary"
                onClick={() => setDemoConfirmOpen(true)}
              >
                Pakai data contoh
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-10 pb-16 flex flex-col gap-10 lg:gap-12">
      {/* Baris kepala + filter 7/30 hari + Unduh CSV */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline gap-3">
            <h1 className="text-page-title text-ink">
              Riwayat <span className="font-normal text-ink-2">energi</span>
            </h1>
            {isDemoMode ? (
              <span className="text-[14px] text-ink-2">Data contoh</span>
            ) : null}
          </div>
          <p className="text-[15px] text-ink-2">
            Halaman ini untuk melihat pola energi harianmu selama 7 sampai 30
            hari terakhir.
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto">
          <SegmentedControl<string>
            ariaLabel="Rentang hari riwayat"
            value={String(rangeDays)}
            onChange={(val) => setRangeDays(val === "30" ? 30 : 7)}
            options={[
              { value: "7", label: "7 hari" },
              { value: "30", label: "30 hari" },
            ]}
          />

          <Button
            variant="secondary"
            onClick={handleExportCsv}
            className="!h-11 !px-4 text-[14px] sm:text-[15px] shrink-0"
          >
            <Download
              size={16}
              strokeWidth={1.75}
              absoluteStrokeWidth
              aria-hidden="true"
            />
            <span>Unduh CSV</span>
          </Button>
        </div>
      </div>

      {/* =================================================================
          BINTANG (FRONTEND 8.5 & DESIGN 12): PANGGUNG PETA ENERGI 7×24
         ================================================================= */}
      <Stage ariaLabel="Peta energi 7 hari kali 24 jam" motif="dial">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline gap-2.5">
                <span className="mono-slashed text-[14px] text-on-stage-2">
                  01
                </span>
                <h2 className="text-section-title text-on-stage">
                  Peta energi{" "}
                  <span className="font-normal text-on-stage-2">
                    7 hari terakhir
                  </span>
                </h2>
              </div>
              {stats ? (
                <p className="text-[15px] text-on-stage-2 tabular">
                  Hari terbaikmu:{" "}
                  <strong className="font-medium text-on-stage">
                    {formatShortDateId(stats.highest.log.log_date)} (
                    {Math.round(stats.highest.sim.avgEnergy)}%)
                  </strong>
                  . Penguras terbesar: {stats.dominantLabel}.
                </p>
              ) : null}
            </div>

            {/* Status sel aktif (hover desktop / ketuk mobile) */}
            <div
              aria-live="polite"
              className="min-h-7 text-[14px] text-on-stage-2 tabular"
            >
              {hoveredCell ? (
                <span className="text-on-stage font-medium">
                  {formatShortDateId(hoveredCell.date)} ·{" "}
                  {formatHour(hoveredCell.clock)} · {Math.round(hoveredCell.energy)}
                  % · {hoveredCell.zoneLabel}
                </span>
              ) : (
                <span>Arahkan atau ketuk kotak untuk rincian jam.</span>
              )}
            </div>
          </div>

          {/* Sumbu jam sejajar tepat di atas 24 kolom */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="w-9 sm:w-12 shrink-0" aria-hidden="true" />
              <div className="relative flex-1 h-5 text-[14px] text-on-stage-2 tabular">
                {mapHourAxis
                  .filter((h) => h.idx % 3 === 0)
                  .map((h) => {
                    const mobileVisible = h.idx % 6 === 0;
                    const leftPct =
                      h.idx === 0 ? 0 : ((h.idx + 0.5) / 24) * 100;
                    return (
                      <span
                        key={h.idx}
                        style={{ left: `${leftPct}%` }}
                        className={`absolute top-0 whitespace-nowrap ${
                          h.idx === 0 ? "" : "-translate-x-1/2"
                        } ${mobileVisible ? "block" : "hidden md:block"}`}
                      >
                        {h.label}
                      </span>
                    );
                  })}
              </div>
            </div>

            {/* 7 baris hari × 24 kolom jam (M20 sapuan kolom) */}
            <div
              className="flex flex-col gap-1.5"
              onMouseLeave={() => setHoveredCell(null)}
            >
              {lastSeven.map(({ log, sim }) => {
                const isRowActive = hoveredCell?.date === log.log_date;
                return (
                  <div
                    key={log.log_date}
                    className={`flex items-center gap-2 sm:gap-3 rounded-[8px] py-0.5 transition-colors ${
                      isRowActive ? "bg-stage-well" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDate(log.log_date)}
                      className="w-9 sm:w-12 text-left text-[14px] font-medium text-on-stage-2 hover:text-on-stage shrink-0 cursor-pointer tabular"
                    >
                      {formatDayShortId(log.log_date)}
                    </button>
                    <div className="flex-1 grid grid-cols-24 gap-[1px] sm:gap-[3px]">
                      {sim.rows.map((r, colIdx) => {
                        const zText =
                          r.phase === "sleep" ? "Tidur" : ZONE_LABEL[r.zone];
                        const isCrit =
                          r.phase === "awake" && r.zone === "Kritis";
                        const isLow =
                          r.phase === "awake" && r.zone === "Rendah";
                        return (
                          <motion.button
                            key={r.h}
                            type="button"
                            data-heatmap-cell="true"
                            initial={reduced ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={
                              reduced
                                ? { duration: 0.01 }
                                : {
                                    duration: 0.16,
                                    delay: colIdx * 0.014,
                                    ease: EASE_OUT,
                                  }
                            }
                            aria-label={`${formatShortDateId(log.log_date)} jam ${formatHour(r.clock)}, energi ${Math.round(r.energy)}%, ${zText}`}
                            onMouseEnter={() =>
                              setHoveredCell({
                                date: log.log_date,
                                clock: r.clock,
                                energy: r.energy,
                                zoneLabel: zText,
                              })
                            }
                            onFocus={() =>
                              setHoveredCell({
                                date: log.log_date,
                                clock: r.clock,
                                energy: r.energy,
                                zoneLabel: zText,
                              })
                            }
                            onClick={() => setSelectedDate(log.log_date)}
                            className={`relative h-5 sm:h-7 rounded-[3px] sm:rounded-[4px] cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-stage ${stageCellClass(
                              r.phase,
                              r.zone,
                            )}`}
                          >
                            {isCrit ? (
                              <span
                                aria-hidden="true"
                                className="hidden sm:block pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[4px] h-[4px] rotate-45 bg-on-stage/90"
                              />
                            ) : isLow ? (
                              <span
                                aria-hidden="true"
                                className="hidden sm:block pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-2 h-[1.5px] rounded-full bg-on-stage-2/80"
                              />
                            ) : null}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legenda warna satu baris */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stage-line text-[14px] text-on-stage-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {[
                { label: "Segar", cls: "bg-stage-segar" },
                { label: "Cukup", cls: "bg-stage-cukup" },
                { label: "Mulai lelah", cls: "bg-stage-lelah" },
                { label: "Kehabisan", cls: "bg-accent" },
                { label: "Tidur", cls: "cell-sleep-hatch" },
              ].map((it) => (
                <span
                  key={it.label}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span
                    aria-hidden="true"
                    className={`w-3 h-3 rounded-[3px] border border-stage-line ${it.cls}`}
                  />
                  <span>{it.label}</span>
                </span>
              ))}
            </div>
            <span>Klik baris hari untuk melihat rincian lengkap.</span>
          </div>
        </div>
      </Stage>

      <SectionDivider variant="ticks" accentDot />

      {/* =================================================================
          AREA TREN & RINGKASAN: SPLIT 8/4 SEJAJAR IMPAS (`items-stretch`)
         ================================================================= */}
      <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-stretch">
        <div className="col-span-4 md:col-span-8 lg:col-span-8 flex flex-col">
          <Panel id="tren-energi" motif="wave" className="flex-1 flex flex-col">
            <div className="flex flex-col gap-4 flex-1 justify-between">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="mono-slashed text-[14px] text-ink-2">02</span>
                  <h2 className="text-section-title text-ink">
                    Tren energi{" "}
                    <span className="font-normal text-ink-2">
                      {rangeDays} hari
                    </span>
                  </h2>
                </div>
              </div>

              <LazyTrendChart data={trendData} />

              {stats ? (
                <p className="text-[15px] text-ink-2 tabular pt-2 border-t border-border">
                  Tertinggi{" "}
                  <strong className="font-medium text-ink">
                    {formatShortDateId(stats.highest.log.log_date)} (
                    {Math.round(stats.highest.sim.avgEnergy)}%)
                  </strong>{" "}
                  · terendah{" "}
                  <strong className="font-medium text-ink">
                    {formatShortDateId(stats.lowest.log.log_date)} (
                    {Math.round(stats.lowest.sim.avgEnergy)}%)
                  </strong>
                  .
                </p>
              ) : null}
            </div>
          </Panel>
        </div>

        {/* Kanan 4 kolom: 4 angka ringkas bertumpuk (2×2 di mobile) */}
        <div className="col-span-4 md:col-span-8 lg:col-span-4 flex flex-col">
          <Panel
            id="ringkasan-angka"
            motif="grid-corner"
            className="flex-1 flex flex-col"
          >
            <div className="flex flex-col gap-4 flex-1 justify-between">
              <div className="flex items-baseline gap-2.5">
                <span className="mono-slashed text-[14px] text-ink-2">03</span>
                <h2 className="text-section-title text-ink">
                  Ringkasan{" "}
                  <span className="font-normal text-ink-2">periode</span>
                </h2>
              </div>

              {stats ? (
                <dl className="grid grid-cols-2 lg:grid-cols-1 divide-y divide-border tabular flex-1">
                  <div className="py-3 first:pt-0 flex flex-col gap-0.5 pr-3 lg:pr-0">
                    <dt className="text-[14px] text-ink-2">Rata-rata energi</dt>
                    <dd className="font-display font-bold text-[34px] leading-tight text-ink">
                      {Math.round(stats.avgE)}
                      <span className="text-[20px] font-semibold">%</span>
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col gap-0.5 pl-3 lg:pl-0 border-l lg:border-l-0 border-border">
                    <dt className="text-[14px] text-ink-2">Tidur rata-rata</dt>
                    <dd className="font-display font-bold text-[34px] leading-tight text-ink">
                      {formatNumberId(stats.avgSleep)}{" "}
                      <span className="text-[18px] font-medium text-ink-2">
                        jam
                      </span>
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col gap-0.5 pr-3 lg:pr-0">
                    <dt className="text-[14px] text-ink-2">Layar rata-rata</dt>
                    <dd className="font-display font-bold text-[34px] leading-tight text-ink">
                      {formatNumberId(stats.avgScreen)}{" "}
                      <span className="text-[18px] font-medium text-ink-2">
                        jam
                      </span>
                    </dd>
                  </div>
                  <div className="py-3 last:pb-0 flex flex-col gap-0.5 pl-3 lg:pl-0 border-l lg:border-l-0 border-border">
                    <dt className="text-[14px] text-ink-2">Sesi pemulihan</dt>
                    <dd className="font-display font-bold text-[34px] leading-tight text-ink">
                      {stats.totalRecovery}
                    </dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </Panel>
        </div>
      </div>

      <SectionDivider variant="wave" />

      {/* =================================================================
          KOLOM SEMPIT 760px: POLA MINGGU INI (FR-27)
         ================================================================= */}
      <div className="mx-auto w-full max-w-[780px]">
        <Panel id="pola-mingguan">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <span className="mono-slashed text-[14px] text-ink-2">04</span>
                <h2 className="text-section-title text-ink">
                  Pola{" "}
                  <span className="font-normal text-ink-2">minggu ini</span>
                </h2>
              </div>
              {visiblePattern ? <SourceLabel source={patternSource} /> : null}
            </div>

            {lastSeven.length < 7 ? (
              <p className="text-[15px] text-ink-2">
                Pola mingguan muncul setelah 7 hari tercatat. Sekarang baru{" "}
                {lastSeven.length} hari.
              </p>
            ) : patternLoading && !visiblePattern ? (
              <div className="flex flex-col gap-3" aria-busy="true">
                <div className="h-5 w-3/4 rounded-[6px] bg-band" />
                <div className="h-5 w-2/3 rounded-[6px] bg-band" />
                <div className="h-5 w-4/5 rounded-[6px] bg-band" />
                <p className="text-[14px] text-ink-2">
                  Menganalisis pola 7 hari…
                </p>
              </div>
            ) : visiblePattern ? (
              <div className="flex flex-col gap-4 max-w-[65ch]">
                <ol className="flex flex-col gap-2.5 list-decimal pl-5 text-[16px] leading-[1.6] text-ink">
                  {visiblePattern.patterns.map((p, idx) => (
                    <li key={`${p.factor}-${idx}`}>
                      <span className="font-medium">{p.factor}:</span>{" "}
                      {formatIdDecimals(p.description)}
                    </li>
                  ))}
                </ol>
                <div className="pt-4 border-t border-border">
                  <p className="text-[15px] font-medium text-ink">
                    Coba minggu depan:{" "}
                    {formatIdDecimals(visiblePattern.experiment.title)}
                  </p>
                  <p className="text-[15px] text-ink-2 mt-1 leading-[1.6]">
                    {formatIdDecimals(visiblePattern.experiment.description)}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </Panel>
      </div>

      <SectionDivider variant="notch" />

      {/* =================================================================
          ARSIP HARIAN LEBAR PENUH (FR-30) + TAUTAN SOROTAN PETA + M19
         ================================================================= */}
      <LayoutGroup id="history-archive">
        <Panel id="arsip-harian" motif="dial">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline gap-2.5">
              <span className="mono-slashed text-[14px] text-ink-2">05</span>
              <h2 className="text-section-title text-ink">
                Arsip <span className="font-normal text-ink-2">harian</span>
              </h2>
            </div>

            <ul className="divide-y divide-border">
              {[...entries].reverse().map(({ log, sim }) => {
                const isLinkedHover = hoveredCell?.date === log.log_date;
                return (
                  <li key={log.log_date}>
                    <button
                      type="button"
                      onClick={() => setSelectedDate(log.log_date)}
                      onMouseEnter={() =>
                        setHoveredCell({
                          date: log.log_date,
                          clock: log.wake_hour,
                          energy: sim.avgEnergy,
                          zoneLabel: "Rata-rata harian",
                        })
                      }
                      onMouseLeave={() => setHoveredCell(null)}
                      className={`w-full min-h-14 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-left px-3 -mx-3 rounded-[12px] cursor-pointer transition-colors ${
                        isLinkedHover ? "bg-band" : "hover:bg-bg"
                      }`}
                    >
                      <span className="text-[15px] font-medium text-ink w-28 shrink-0">
                        {formatShortDateId(log.log_date)}
                      </span>
                      <motion.div
                        layoutId={
                          reduced
                            ? undefined
                            : `archive-battery-${log.log_date}`
                        }
                        transition={{
                          type: "spring",
                          stiffness: 260,
                          damping: 28,
                        }}
                        className="inline-flex"
                      >
                        <MiniBattery result={sim} />
                      </motion.div>
                      <div className="flex items-center gap-4 ml-auto tabular text-[14px] text-ink-2">
                        <span className="whitespace-nowrap">
                          Rata-rata{" "}
                          <strong className="font-medium text-ink">
                            {Math.round(sim.avgEnergy)}%
                          </strong>
                        </span>
                        <span className="whitespace-nowrap">
                          Kesiapan tidur{" "}
                          <strong className="font-medium text-ink">
                            {Math.round(sim.sleepReadiness)}
                          </strong>
                        </span>
                        <ChevronRight
                          size={16}
                          strokeWidth={1.75}
                          absoluteStrokeWidth
                          className="text-ink-2 shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </Panel>

        {/* Sheet Detail Hari (FR-30) */}
        <Sheet
          open={selectedEntry !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedDate(null);
          }}
          title={
            selectedEntry
              ? formatShortDateId(selectedEntry.log.log_date)
              : "Detail hari"
          }
          maxWidthClass="sm:max-w-[720px]"
        >
          {selectedEntry ? (
            <DayArchiveDetail
              log={selectedEntry.log}
              tasks={selectedEntry.dayTasks}
              sim={selectedEntry.sim}
            />
          ) : null}
        </Sheet>
      </LayoutGroup>
    </div>
  );
}

function DayArchiveDetail({
  log,
  tasks,
  sim,
}: {
  log: DailyLogRecord;
  tasks: {
    id: string;
    title: string;
    mental_load: "light" | "medium" | "heavy";
    scheduled_hour: number | null;
    is_completed: boolean;
  }[];
  sim: ReturnType<typeof simulate>;
}) {
  const reduced = useReducedMotion();
  return (
    <div className="flex flex-col gap-5">
      <motion.div
        layoutId={reduced ? undefined : `archive-battery-${log.log_date}`}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className="rounded-[18px] bg-stage p-4 sm:p-5 border border-stage-line"
      >
        <Battery24
          result={sim}
          bedTime={log.target_bedtime}
          screenOffTime={log.screen_off_time}
          variant="stage-compare"
        />
      </motion.div>

      <p className="text-[15px] text-ink-2 tabular leading-[1.6]">
        Bangun {formatHour(log.wake_hour)}, tidur{" "}
        {formatNumberId(log.sleep_hours)} jam, layar{" "}
        {formatNumberId(log.screen_hours)} jam, HP off{" "}
        {formatHour(log.screen_off_time)}. Rata-rata energi{" "}
        {formatPct(sim.avgEnergy)}, kesiapan tidur{" "}
        {Math.round(sim.sleepReadiness)}.
      </p>

      {log.caffeine_entries.length > 0 ? (
        <div className="pt-3 border-t border-border">
          <h3 className="text-[15px] font-medium text-ink mb-2">
            Kopi hari itu
          </h3>
          <ul className="flex flex-col gap-1.5 text-[14px] text-ink-2 tabular">
            {log.caffeine_entries.map((c, idx) => (
              <li key={idx} className="flex justify-between gap-2">
                <span>{c.name || "Minuman berkafein"}</span>
                <span>
                  {formatMg(c.mg)} · {formatHour(c.time)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tasks.length > 0 ? (
        <div className="pt-3 border-t border-border">
          <h3 className="text-[15px] font-medium text-ink mb-2">Tugas</h3>
          <ul className="flex flex-col gap-1.5 text-[14px] text-ink-2 tabular">
            {tasks.map((t) => (
              <li key={t.id} className="flex justify-between gap-2">
                <span className={t.is_completed ? "line-through" : "text-ink"}>
                  {t.title}
                </span>
                <span className="shrink-0">
                  {LOAD_LABEL[t.mental_load]}
                  {t.scheduled_hour !== null
                    ? ` · ${formatHour(t.scheduled_hour)}`
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {log.journal_text ? (
        <blockquote className="pt-3 border-t border-border text-[15px] text-ink hanging-quote">
          “{log.journal_text}”
        </blockquote>
      ) : null}
    </div>
  );
}
