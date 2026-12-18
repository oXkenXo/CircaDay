"use client";

import { ChevronRight, Download } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BitConstellation } from "@/components/ambient/BitConstellation";
import { BitDivider } from "@/components/ambient/BitDivider";
import { Battery24, MiniBattery } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import type { TrendPoint } from "@/components/history/TrendChart";
import { Button } from "@/components/ui/Button";
import { EnergySplash } from "@/components/ui/EnergySplash";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { SourceLabel } from "@/components/ui/SourceLabel";
import { Stage } from "@/components/ui/Stage";
import { trackActivity } from "@/lib/activityLog";
import { computeConsecutiveStreak } from "@/lib/betraVoice";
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
  topRowDrains,
  ZONE_LABEL,
} from "@/lib/format";
import { useActiveDayIsoWib } from "@/lib/hooks/useClientClock";
import { useLiveAmbientZone } from "@/lib/hooks/useLiveAmbientZone";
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
        className="w-full h-[240px] rounded-[4px] bg-band"
        aria-busy="true"
      />
    ),
  },
);

function stageCellClass(phase: "awake" | "sleep", zone: string): string {
  // Peta 7x24 memakai 168 sel: warna panggung matte tanpa 168 animasi CSS serentak agar tetap >=50fps di CPU 4x (G6)
  if (phase === "sleep") return "cell-sleep-hatch";
  if (zone === "Puncak") return "bg-stage-segar";
  if (zone === "Stabil") return "bg-stage-cukup";
  if (zone === "Rendah") return "bg-stage-lelah";
  return "bg-accent";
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

interface ActiveCellInfo {
  date: string;
  colIdx: number;
  clock: number;
  energy: number;
  zoneLabel: string;
  drainSummary: string;
}

/**
 * Halaman `/history` (LANGKAH C, FRONTEND 8.5, DESIGN 4.2, 4.9, 8.4, 9.5):
 * - Terisi: TANPA tokoh, vektor `skala-jam` di samping judul, ritme 12 kol (Panggung Peta 7×24 M20 → 8+4 Tren & Ringkasan → 5+7 Pola & Arsip).
 * - Kosong: 1 tokoh `Malu` (112px) + ajakan isi hari ini + vektor `skala-jam`.
 */
export function HistoryClient() {
  const reduced = useReducedMotion();
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [activeCell, setActiveCell] = useState<ActiveCellInfo | null>(null);
  const [hoveredArchiveDate, setHoveredArchiveDate] = useState<string | null>(
    null,
  );
  const [pattern, setPattern] = useState<AiWeeklyPatternOutput | null>(null);
  const [patternSource, setPatternSource] = useState<AiSource>("fallback");
  const [patternLoading, setPatternLoading] = useState(false);
  const heatmapContainerRef = useRef<HTMLDivElement | null>(null);
  const [heatmapInView, setHeatmapInView] = useState(
    () => typeof IntersectionObserver === "undefined",
  );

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

  const today = useActiveDayIsoWib();
  const ambientZone = useLiveAmbientZone("segar");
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

  // Satu IntersectionObserver tunggal untuk memicu stagger peta 7×24 saat masuk viewport (hemat CPU & aman jsdom)
  useEffect(() => {
    const el = heatmapContainerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (obsEntries) => {
        if (obsEntries[0]?.isIntersecting) {
          setHeatmapInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [entries.length]);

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
        Math.max(0, targetSleepHours - log.sleep_hours) * 10;
    }

    const dominantMap: [string, number][] = [
      ["paparan layar", factorAgg.layar],
      ["kurang tidur", factorAgg.tidur],
      ["beban tugas berat", factorAgg.tugas],
      ["kebisingan ruangan", factorAgg.bising],
      ["tingkat lelah tubuh", factorAgg.lelah],
    ];
    dominantMap.sort((a, b) => b[1] - a[1]);

    const totalSleepDebt = entries.reduce(
      (s, e) => s + Math.max(0, targetSleepHours - e.log.sleep_hours),
      0,
    );
    const totalSleepDebt7d = entries
      .slice(-7)
      .reduce(
        (s, e) => s + Math.max(0, targetSleepHours - e.log.sleep_hours),
        0,
      );

    return {
      avgE,
      avgSleep,
      avgScreen,
      totalRecovery,
      totalSleepDebt,
      totalSleepDebt7d,
      highest,
      lowest,
      dominantLabel: dominantMap[0][0],
    };
  }, [entries, targetSleepHours]);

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
    trackActivity({ event: "action.csv_export", route: "/history" });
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

  // Label sumbu jam 24 kolom untuk peta 7×24
  const mapHourAxis = useMemo(() => {
    const refRows = lastSeven[lastSeven.length - 1]?.sim.rows;
    if (!refRows) return [];
    return refRows.map((r, idx) => ({
      idx,
      label: formatHour(r.clock),
    }));
  }, [lastSeven]);

  const highlightedDate = activeCell?.date ?? hoveredArchiveDate;
  const streakDays = useMemo(
    () =>
      computeConsecutiveStreak(
        Object.keys(logsMap),
        today,
      ),
    [logsMap, today],
  );

  // =========================================================================
  // KEADAAN KOSONG (DESIGN 8.4: 1 tokoh Malu 112px di panggung + pratinjau grid 7×24 kosong)
  // =========================================================================
  if (entries.length === 0) {
    const emptyDays = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
    return (
      <div className="relative overflow-hidden">
        {/* Aksen ruang kosong (DESIGN 4.9 & 4.10): percikan energi + rasi bit mengambang di atasnya */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-28 -right-8 md:-top-4 md:right-6 lg:right-12 w-[50vw] max-w-[195px] md:max-w-none md:w-[300px] lg:w-[340px] z-0"
        >
          <EnergySplash zone="lelah" seed={37} className="w-full" />
          <BitConstellation
            zone="lelah"
            seed={37}
            count={24}
            className="absolute inset-0 flex items-center"
          />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-10 pb-16 flex flex-col gap-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-page-title text-ink">
              Riwayat <span className="font-normal text-ink-2">energi</span>
            </h1>
            <p className="text-[15px] text-ink-2 max-w-[54ch]">
              Catatan pola energi harianmu selama 7 sampai 30 hari terakhir.
            </p>
          </div>

          <Stage
            ariaLabel="Riwayat energi belum memiliki catatan"
            offsetBlock
            className="!p-6 sm:!p-8 lg:!p-10"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="shrink-0">
                  <Character
                    zone="Stabil"
                    fill={55}
                    size={112}
                    expression="Malu"
                    blinking
                    onStage
                  />
                </div>

                <div className="flex flex-col items-start gap-4 min-w-0">
                  <div className="flex flex-col gap-1.5">
                    <h2 className="text-section-title text-on-stage">
                      Belum ada catatan harian{" "}
                      <span className="font-normal text-on-stage-2">
                        untuk ditampilkan
                      </span>
                    </h2>
                    <p className="text-[16px] text-on-stage-2 leading-[1.6] max-w-[46ch]">
                      Isi kondisimu hari ini dulu, atau muat data contoh 7 hari
                      supaya peta energi dan trennya langsung terlihat.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/hari-ini"
                      className="btn-press btn-trim inline-flex items-center justify-center h-12 px-6 rounded-full bg-on-stage text-stage font-medium text-[15px] no-underline whitespace-nowrap"
                    >
                      Isi hari ini
                    </Link>
                    <Button
                      variant="secondary"
                      surface="stage"
                      onClick={() => setDemoConfirmOpen(true)}
                    >
                      Pakai data contoh 7 hari
                    </Button>
                  </div>
                </div>
              </div>

              {/* Pratinjau kisi peta energi 7×24 belum terisi — memberi konteks visual tanpa data palsu */}
              <div
                aria-hidden="true"
                className="lg:col-span-5 rounded-[4px] bg-stage-well border border-stage-line p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-[14px] text-on-stage-2 pb-1">
                  <span>Pratinjau peta 7 hari</span>
                  <span className="tabular">0/7 hari</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {emptyDays.map((day) => (
                    <div key={day} className="flex items-center gap-2">
                      <span className="w-7 text-[14px] text-on-stage-2/60 shrink-0">
                        {day}
                      </span>
                      <div className="flex-1 grid grid-cols-12 gap-1">
                        {Array.from({ length: 12 }, (_, idx) => (
                          <span
                            key={idx}
                            className="h-3.5 rounded-[2px] border border-dashed border-stage-line/70 bg-stage/40"
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Stage>
        </div>
      </div>
    );
  }

  // =========================================================================
  // KEADAAN TERISI (TANPA TOKOH — DESIGN 8.4; TANPA VEKTOR POJOK — DESIGN 4.9)
  // =========================================================================
  return (
    <div className="relative overflow-x-clip">
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-10 pb-16 flex flex-col gap-8 lg:gap-10">
        {/* Baris kepala + filter 7/30 + Unduh CSV */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="text-page-title text-ink">
                Riwayat{" "}
                <span className="font-normal text-ink-2">energi</span>
              </h1>
              {isDemoMode ? (
                <span className="text-[14px] text-ink-2">Data contoh</span>
              ) : null}
            </div>
            <p className="text-[15px] text-ink-2 max-w-[52ch]">
              Pola energi harianmu selama 7 sampai 30 hari terakhir.
            </p>
            {streakDays >= 2 ? (
              <p className="inline-flex items-center gap-2 text-[14px] font-medium text-positive-text tabular pt-0.5">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-cell-segar shrink-0"
                />
                <span>{streakDays} hari berturut-turut tercatat.</span>
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto shrink-0">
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
            BINTANG (12 kol): PANGGUNG PETA ENERGI 7×24 (M20 stagger + tooltip hover/ketuk)
           ================================================================= */}
        <Stage ariaLabel="Peta energi 7 hari kali 24 jam">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-section-title text-on-stage">
                  {lastSeven.length < 3 ? "Catatan energi" : "Peta energi"}{" "}
                  <span className="font-normal text-on-stage-2">
                    {lastSeven.length < 3
                      ? `${lastSeven.length} hari tercatat`
                      : "7 hari terakhir"}
                  </span>
                </h2>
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

              {/* Tooltip 4px terdedikasi (tanpa menutupi judul, nol geser tinggi layout) */}
              <div
                aria-live="polite"
                className="min-h-[54px] flex items-center md:justify-end shrink-0"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {activeCell ? (
                    <motion.div
                      key={`${activeCell.date}-${activeCell.colIdx}`}
                      role="status"
                      initial={reduced ? false : { opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -3 }}
                      transition={
                        reduced
                          ? { duration: 0.01 }
                          : { duration: 0.14, ease: EASE_OUT }
                      }
                      className="rounded-[4px] bg-surface text-ink border border-border shadow-float px-3.5 py-2 tabular"
                    >
                      <p className="text-[14px] font-medium text-ink whitespace-nowrap">
                        {formatShortDateId(activeCell.date)} ·{" "}
                        {formatHour(activeCell.clock)} ·{" "}
                        {Math.round(activeCell.energy)}% ·{" "}
                        {activeCell.zoneLabel}
                      </p>
                      <p className="text-[14px] text-ink-2">
                        {activeCell.drainSummary}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.p
                      key="heatmap-hint"
                      initial={reduced ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={reduced ? undefined : { opacity: 0 }}
                      transition={
                        reduced
                          ? { duration: 0.01 }
                          : { duration: 0.14, ease: EASE_OUT }
                      }
                      className="text-[14px] text-on-stage-2"
                    >
                      Arahkan atau ketuk kotak untuk rincian jam &amp; energi.
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Area peta 7×24 */}
            <div className="relative flex flex-col gap-1.5">

              {/* Sumbu jam sejajar tepat di atas 24 kolom */}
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

              {/* 7 baris hari × 24 kolom jam (M20 muncul bertahap saat masuk viewport) */}
              <div
                ref={heatmapContainerRef}
                className="flex flex-col gap-1.5"
                onMouseLeave={() => setActiveCell(null)}
              >
                {lastSeven.map(({ log, sim }, rowIdx) => {
                  const isRowActive = highlightedDate === log.log_date;
                  return (
                    <div
                      key={log.log_date}
                      className={`flex items-center gap-2 sm:gap-3 rounded-[4px] py-0.5 transition-colors ${
                        isRowActive ? "bg-stage-well" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDate(log.log_date)}
                        title={`Buka rincian ${formatShortDateId(log.log_date)}`}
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
                          const isSelectedCell =
                            activeCell?.date === log.log_date &&
                            activeCell?.colIdx === colIdx;
                          const drainStr =
                            r.phase === "sleep"
                              ? `Pengisian tidur +${Math.round(r.boost)}%`
                              : topRowDrains(r)
                                  .map((d) => `${d.label} −${Math.round(d.value)}`)
                                  .join(" · ") || "Pengurasan ringan";

                          const cellInfo: ActiveCellInfo = {
                            date: log.log_date,
                            colIdx,
                            clock: r.clock,
                            energy: r.energy,
                            zoneLabel: zText,
                            drainSummary: drainStr,
                          };

                          return (
                            <motion.button
                              key={r.h}
                              type="button"
                              data-heatmap-cell="true"
                              initial={
                                reduced ? false : { opacity: 0, scale: 0.9 }
                              }
                              animate={
                                heatmapInView || reduced
                                  ? { opacity: 1, scale: 1 }
                                  : { opacity: 0, scale: 0.9 }
                              }
                              transition={
                                reduced
                                  ? { duration: 0.01 }
                                  : {
                                      duration: 0.18,
                                      delay: rowIdx * 0.03 + colIdx * 0.01,
                                      ease: EASE_OUT,
                                    }
                              }
                              aria-label={`${formatShortDateId(log.log_date)} jam ${formatHour(r.clock)}, energi ${Math.round(r.energy)}%, ${zText}`}
                              onPointerEnter={(e) => {
                                if (e.pointerType === "mouse") {
                                  setActiveCell(cellInfo);
                                }
                              }}
                              onFocus={() => setActiveCell(cellInfo)}
                              onClick={() => {
                                // Ketuk pertama pada sel memilih tooltip; ketuk ulang membuka detail hari
                                if (isSelectedCell) {
                                  setSelectedDate(log.log_date);
                                } else {
                                  setActiveCell(cellInfo);
                                }
                              }}
                              className={`relative h-5 sm:h-7 rounded-[2px] cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-stage ${
                                isSelectedCell
                                  ? "outline-2 outline-focus-stage z-10"
                                  : ""
                              } ${stageCellClass(r.phase, r.zone)}`}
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

                {/* P2: Saat data < 3 hari, tampilkan bayangan tipis hari berikutnya + pesan ramah (bukan peta 7 hari kosong besar) */}
                {lastSeven.length < 3 ? (
                  <>
                    {Array.from(
                      { length: Math.min(2, 3 - lastSeven.length) },
                      (_, ghostIdx) => (
                        <div
                          key={`ghost-day-${ghostIdx}`}
                          aria-hidden="true"
                          className="flex items-center gap-2 sm:gap-3 py-0.5 opacity-45"
                        >
                          <span className="w-9 sm:w-12 text-left text-[14px] text-on-stage-2 shrink-0">
                            {ghostIdx === 0 ? "Besok" : "Lusa"}
                          </span>
                          <div className="flex-1 grid grid-cols-24 gap-[1px] sm:gap-[3px]">
                            {Array.from({ length: 24 }, (_, colIdx) => (
                              <span
                                key={colIdx}
                                className="h-5 sm:h-7 rounded-[2px] border border-dashed border-stage-line bg-stage-well/40"
                              />
                            ))}
                          </div>
                        </div>
                      ),
                    )}
                    <div className="mt-2 rounded-[4px] border border-stage-line bg-stage-well px-4 py-3 text-[14px] text-on-stage-2 leading-[1.5]">
                      <strong className="font-medium text-on-stage">
                        Riwayatmu terisi setiap hari.
                      </strong>{" "}
                      Kembali besok untuk melihat polanya.
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            {/* Legenda warna satu baris — kotak 2px (DESIGN 4.2) */}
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
                      className={`w-3 h-3 rounded-[2px] border border-stage-line ${it.cls}`}
                    />
                    <span>{it.label}</span>
                  </span>
                ))}
              </div>
              <span>Klik nama hari untuk membuka rincian lengkap.</span>
            </div>
          </div>
        </Stage>

        {/* Pemisah Lapisan Bit (1/1 di /history) */}
        <BitDivider zone={ambientZone} variant="pulse" className="!px-0" />

        {/* =================================================================
            BARIS 2 (8+4 sejajar impas): TREN ENERGI + RINGKASAN PERIODE
           ================================================================= */}
        <section
          aria-label="Tren dan ringkasan periode"
          className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-stretch"
        >
          <div className="col-span-4 md:col-span-8 lg:col-span-8 flex flex-col">
            <Panel
              id="tren-energi"
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="history-trend"
              className="flex-1 flex flex-col"
            >
              <div className="flex flex-col gap-4 flex-1 justify-between">
                <h2 className="text-section-title text-ink">
                  Tren energi{" "}
                  <span className="font-normal text-ink-2">
                    {rangeDays} hari
                  </span>
                </h2>

                {entries.length >= 2 ? (
                  <LazyTrendChart data={trendData} />
                ) : (
                  <p className="text-[15px] text-ink-2 leading-[1.6] py-6">
                    Grafik tren muncul otomatis setelah ada minimal 2 hari catatan.
                  </p>
                )}

                {stats ? (
                  <p className="text-[15px] text-ink-2 tabular pt-3 border-t border-border">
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

          <div className="col-span-4 md:col-span-8 lg:col-span-4 flex flex-col">
            <Panel
              id="ringkasan-angka"
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="history-summary"
              className="flex-1 flex flex-col"
            >
              <div className="flex flex-col gap-4 flex-1 justify-between">
                <h2 className="text-section-title text-ink">
                  Ringkasan{" "}
                  <span className="font-normal text-ink-2">periode</span>
                </h2>

                {stats ? (
                  <dl className="grid grid-cols-2 lg:grid-cols-1 divide-y divide-border tabular flex-1">
                    <div className="py-3 first:pt-0 flex flex-col gap-0.5 pr-3 lg:pr-0">
                      <dt className="text-[14px] text-ink-2">
                        Rata-rata energi
                      </dt>
                      <dd className="font-display font-bold text-[32px] leading-tight text-ink">
                        <RollingNumber
                          value={String(Math.round(stats.avgE))}
                          unit="%"
                        />
                      </dd>
                    </div>
                    <div className="py-3 flex flex-col gap-0.5 pl-3 lg:pl-0 border-l lg:border-l-0 border-border">
                      <dt className="text-[14px] text-ink-2">
                        Tidur rata-rata
                      </dt>
                      <dd className="font-display font-bold text-[32px] leading-tight text-ink flex items-baseline gap-1.5">
                        <RollingNumber
                          value={formatNumberId(stats.avgSleep)}
                        />
                        <span className="text-[16px] font-medium text-ink-2">
                          jam
                        </span>
                      </dd>
                      {stats.totalSleepDebt7d >= 1 ? (
                        <p className="text-[14px] text-accent-text pt-0.5">
                          Utang tidur 7 hari: {formatNumberId(stats.totalSleepDebt7d)} jam
                        </p>
                      ) : null}
                    </div>
                    <div className="py-3 flex flex-col gap-0.5 pr-3 lg:pr-0">
                      <dt className="text-[14px] text-ink-2">
                        Layar rata-rata
                      </dt>
                      <dd className="font-display font-bold text-[32px] leading-tight text-ink flex items-baseline gap-1.5">
                        <RollingNumber
                          value={formatNumberId(stats.avgScreen)}
                        />
                        <span className="text-[16px] font-medium text-ink-2">
                          jam
                        </span>
                      </dd>
                    </div>
                    <div className="py-3 last:pb-0 flex flex-col gap-0.5 pl-3 lg:pl-0 border-l lg:border-l-0 border-border">
                      <dt className="text-[14px] text-ink-2">
                        Sesi pemulihan
                      </dt>
                      <dd className="font-display font-bold text-[32px] leading-tight text-ink">
                        <RollingNumber value={String(stats.totalRecovery)} />
                      </dd>
                    </div>
                  </dl>
                ) : null}
              </div>
            </Panel>
          </div>
        </section>

        {/* =================================================================
            BARIS 3 (5+7 penuh 1200px): POLA MINGGU INI (sticky kiri) + ARSIP HARIAN (kanan)
           ================================================================= */}
        <LayoutGroup id="history-archive">
          <section
            aria-label="Pola mingguan dan arsip harian"
            className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Kiri 5 kolom (sticky di desktop): Pola minggu ini (FR-27) */}
            <div className="col-span-4 md:col-span-8 lg:col-span-5 lg:sticky lg:top-24">
              <Panel
                id="pola-mingguan"
                ambient="idle"
                ambientZone={ambientZone}
                ambientSeed="history-weekly-pattern"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-section-title text-ink">
                      Pola{" "}
                      <span className="font-normal text-ink-2">minggu ini</span>
                    </h2>
                    {visiblePattern ? (
                      <SourceLabel source={patternSource} />
                    ) : null}
                  </div>

                  {lastSeven.length < 7 ? (
                    <p className="text-[15px] text-ink-2 leading-[1.6]">
                      Pola mingguan muncul setelah 7 hari tercatat. Sekarang
                      baru {lastSeven.length} hari.
                    </p>
                  ) : patternLoading && !visiblePattern ? (
                    <div className="flex flex-col gap-3" aria-busy="true">
                      <div className="h-5 w-3/4 rounded-[4px] bg-band" />
                      <div className="h-5 w-2/3 rounded-[4px] bg-band" />
                      <div className="h-5 w-4/5 rounded-[4px] bg-band" />
                      <p className="text-[14px] text-ink-2">
                        Menganalisis pola 7 hari…
                      </p>
                    </div>
                  ) : visiblePattern ? (
                    <div className="flex flex-col gap-4">
                      <ol className="flex flex-col gap-2.5 list-decimal pl-5 text-[15px] leading-[1.6] text-ink">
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
                          {formatIdDecimals(
                            visiblePattern.experiment.description,
                          )}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </Panel>
            </div>

            {/* Kanan 7 kolom: Arsip harian dengan MiniBattery + sorotan tertaut + M19 */}
            <div className="col-span-4 md:col-span-8 lg:col-span-7">
              <Panel id="arsip-harian">
                <div className="flex flex-col gap-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-section-title text-ink">
                      Arsip{" "}
                      <span className="font-normal text-ink-2">
                        {entries.length} hari
                      </span>
                    </h2>
                  </div>

                  <ul className="divide-y divide-border">
                    {[...entries].reverse().map(({ log, sim }) => {
                      const isLinkedHover = highlightedDate === log.log_date;
                      return (
                        <li key={log.log_date}>
                          <button
                            type="button"
                            onClick={() => setSelectedDate(log.log_date)}
                            onMouseEnter={() =>
                              setHoveredArchiveDate(log.log_date)
                            }
                            onMouseLeave={() => setHoveredArchiveDate(null)}
                            className={`w-full min-h-14 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-left px-3 -mx-3 rounded-[4px] cursor-pointer transition-colors ${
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
                              className="w-[144px] sm:w-[196px] shrink-0"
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
                              <span className="whitespace-nowrap hidden sm:inline">
                                Tidur{" "}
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
            </div>
          </section>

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
        className="rounded-[4px] bg-stage p-4 sm:p-5 border border-stage-line"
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
        {formatPct(sim.avgEnergy)}, siap tidur nyenyak{" "}
        {Math.round(sim.sleepReadiness)}/100.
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

      {log.recovery_entries.length > 0 ? (
        <div className="pt-3 border-t border-border">
          <h3 className="text-[15px] font-medium text-ink mb-2">
            Pemulihan &amp; aktivitas
          </h3>
          <ul className="flex flex-col gap-1.5 text-[14px] text-ink-2 tabular">
            {log.recovery_entries.map((r, idx) => (
              <li key={idx} className="flex justify-between gap-2">
                <span>
                  {r.kind === "nap"
                    ? `Tidur siang ${r.minutes ?? 20} menit`
                    : r.kind === "walk"
                      ? `Jalan kaki ${r.minutes ?? 15} menit`
                      : "Sesi pemulihan"}
                </span>
                <span>
                  {r.boost > 0 ? `+${r.boost}%` : "Relaksasi"} ·{" "}
                  {formatHour(r.time)}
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
