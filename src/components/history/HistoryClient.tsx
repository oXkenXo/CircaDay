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
import { Sheet } from "@/components/ui/Sheet";
import { SourceLabel } from "@/components/ui/SourceLabel";
import { sumFactorTotals, toEngineInput } from "@/lib/adapters/toEngineInput";
import { type AiSource, requestAiWeeklyPattern } from "@/lib/ai/client";
import type { AiWeeklyPatternOutput } from "@/lib/ai/schemas";
import { DEFAULT_CONSTANTS, simulate, withConstants } from "@/lib/engine/engine";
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
      <div className="w-full h-[220px] rounded-[10px] bg-border" aria-busy="true" />
    ),
  },
);

function zoneBg(phase: "awake" | "sleep", zone: string): string {
  if (phase === "sleep") return "bg-cell-tidur";
  if (zone === "Puncak") return "bg-cell-segar";
  if (zone === "Stabil") return "bg-cell-cukup";
  if (zone === "Rendah") return "bg-cell-lelah";
  return "bg-cell-habis";
}

function escapeCsv(val: string | number | boolean | null | undefined): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

export function HistoryClient() {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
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
  const minDate = useMemo(() => shiftIsoDate(today, -(rangeDays - 1)), [today, rangeDays]);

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
      factorAgg.tidur += Math.max(0, profile.targetSleepHours - log.sleep_hours) * 10;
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
          lateCaffeine: log.caffeine_entries.some((c) => c.time > sim.caffeineCutoff),
          heavyTaskCount: dayTasks.filter((t) => t.mental_load === "heavy").length,
          recoveryCount: log.recovery_entries.length,
          ...(log.noise_category ? { noiseCategory: log.noise_category } : {}),
          ...(log.fatigue_score !== null ? { fatigueScore: log.fatigue_score } : {}),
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

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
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

  // Keadaan kosong (FRONTEND.md 9.2)
  if (entries.length === 0) {
    return (
      <div className="mx-auto max-w-[640px] px-4 md:px-6 py-14 flex flex-col items-center text-center gap-5">
        <Character zone="Stabil" fill={55} size={96} />
        <h1 className="text-page-title text-ink">Riwayat</h1>
        <p className="text-[16px] text-ink-2 max-w-[44ch]">
          Belum ada riwayat. Isi hari ini dulu, nanti trennya muncul di sini.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
          <Link
            href="/hari-ini"
            className="btn-press btn-trim inline-flex items-center justify-center h-12 px-5 rounded-full bg-ink text-on-ink font-medium text-[15px] no-underline"
          >
            Isi hari ini
          </Link>
          <Button variant="text" onClick={() => setDemoConfirmOpen(true)}>
            Pakai data contoh
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 md:px-6 lg:px-8 pt-8 lg:pt-12 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-page-title text-ink">Riwayat</h1>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full bg-surface border border-border p-1 gap-1">
            {([7, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={rangeDays === d}
                data-text={`${d} hari`}
                onClick={() => setRangeDays(d)}
                className={`tab-stable h-10 px-4 rounded-full text-[14px] cursor-pointer ${
                  rangeDays === d
                    ? "bg-ink text-on-ink font-medium"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                <span>{d} hari</span>
              </button>
            ))}
          </div>

          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Unduh <abbr className="acronym">CSV</abbr>
          </Button>
        </div>
      </div>

      {/* Panel Tren Energi (FR-31) */}
      <Panel
        id="tren-energi"
        title="Tren energi"
        rightSlot={
          isDemoMode ? (
            <span className="text-[14px] text-ink-2">Data contoh</span>
          ) : null
        }
      >
        <LazyTrendChart data={trendData} />

        {stats ? (
          <div className="flex flex-col gap-4 mt-4">
            <p className="text-[15px] text-ink-2 tabular">
              Rata-rata {Math.round(stats.avgE)}%, tertinggi{" "}
              {formatShortDateId(stats.highest.log.log_date)} (
              {Math.round(stats.highest.sim.avgEnergy)}%), terendah{" "}
              {formatShortDateId(stats.lowest.log.log_date)} (
              {Math.round(stats.lowest.sim.avgEnergy)}%).
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-border tabular">
              <div>
                <dt className="text-[14px] text-ink-2">Sesi pemulihan</dt>
                <dd className="text-big-num text-ink">{stats.totalRecovery}</dd>
              </div>
              <div>
                <dt className="text-[14px] text-ink-2">Tidur rata-rata</dt>
                <dd className="text-big-num text-ink">
                  {formatNumberId(stats.avgSleep)} jam
                </dd>
              </div>
              <div>
                <dt className="text-[14px] text-ink-2">Layar rata-rata</dt>
                <dd className="text-big-num text-ink">
                  {formatNumberId(stats.avgScreen)} jam
                </dd>
              </div>
            </dl>

            <p className="text-[15px] text-ink">
              Penguras terbesar periode ini: {stats.dominantLabel}.
            </p>
          </div>
        ) : null}
      </Panel>

      {/* Panel Heat map 7 hari x 24 jam (FRONTEND.md 2.1) */}
      <Panel id="peta-minggu" title="Peta energi minggu ini">
        <div className="flex flex-col gap-2">
          {lastSeven.map(({ log, sim }) => (
            <div key={log.log_date} className="flex items-center gap-3">
              <span className="w-10 text-[14px] text-ink-2 shrink-0">
                {formatDayShortId(log.log_date)}
              </span>
              <div className="flex-1 grid grid-cols-24 gap-[2px]">
                {sim.rows.map((r) => {
                  const zText = r.phase === "sleep" ? "Tidur" : ZONE_LABEL[r.zone];
                  return (
                    <span
                      key={r.h}
                      title={`${formatDayShortId(log.log_date)} ${formatHour(r.clock)} · ${Math.round(r.energy)}% · ${zText}`}
                      className={`h-5 rounded-[3px] ${zoneBg(r.phase, r.zone)}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[14px] text-ink-2 mt-3">
          Setiap baris menampilkan 24 jam sejak bangun. Arahkan kursor ke kotak untuk melihat detail jam dan zonanya.
        </p>
      </Panel>

      {/* Panel Pola Mingguan AI (FR-27) */}
      <Panel
        id="pola-mingguan"
        title="Pola minggu ini"
        rightSlot={visiblePattern ? <SourceLabel source={patternSource} /> : null}
      >
        {lastSeven.length < 7 ? (
          <p className="text-[15px] text-ink-2">
            Pola mingguan muncul setelah 7 hari tercatat. Sekarang baru {lastSeven.length} hari.
          </p>
        ) : patternLoading && !visiblePattern ? (
          <div className="flex flex-col gap-3" aria-busy="true">
            <div className="h-5 w-3/4 rounded-[6px] bg-border" />
            <div className="h-5 w-2/3 rounded-[6px] bg-border" />
            <div className="h-5 w-4/5 rounded-[6px] bg-border" />
            <p className="text-[14px] text-ink-2">Menganalisis pola 7 hari…</p>
          </div>
        ) : visiblePattern ? (
          <div className="flex flex-col gap-4 max-w-[65ch]">
            <ol className="flex flex-col gap-2.5 list-decimal pl-5 text-[16px] text-ink">
              {visiblePattern.patterns.map((p, idx) => (
                <li key={`${p.factor}-${idx}`}>
                  <span className="font-medium">{p.factor}:</span> {p.description}
                </li>
              ))}
            </ol>
            <div className="pt-3 border-t border-border">
              <p className="text-[15px] font-medium text-ink">
                Coba minggu depan: {visiblePattern.experiment.title}
              </p>
              <p className="text-[15px] text-ink-2 mt-1">
                {visiblePattern.experiment.description}
              </p>
            </div>
          </div>
        ) : null}
      </Panel>

      {/* Panel Arsip Harian (FR-30) dengan shared element transition */}
      <LayoutGroup id="history-archive">
        <Panel id="arsip-harian" title="Arsip harian">
          <ul className="divide-y divide-border">
            {[...entries].reverse().map(({ log, sim }) => (
              <li key={log.log_date}>
                <button
                  type="button"
                  onClick={() => setSelectedDate(log.log_date)}
                  className="w-full min-h-14 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-left hover:bg-bg px-2 -mx-2 rounded-[10px] cursor-pointer"
                >
                  <span className="text-[15px] font-medium text-ink w-28 shrink-0">
                    {formatShortDateId(log.log_date)}
                  </span>
                  <motion.div
                    layoutId={`archive-battery-${log.log_date}`}
                    transition={{ type: "spring", stiffness: 260, damping: 28 }}
                    className="inline-flex"
                  >
                    <MiniBattery result={sim} />
                  </motion.div>
                  <div className="flex items-center gap-4 ml-auto tabular text-[14px] text-ink-2">
                    <span>Rata-rata {Math.round(sim.avgEnergy)}%</span>
                    <span>Tidur {Math.round(sim.sleepReadiness)}</span>
                    <ChevronRight
                      className="w-4 h-4 text-ink-2"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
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
          maxWidthClass="sm:max-w-[680px]"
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
  tasks: { id: string; title: string; mental_load: "light" | "medium" | "heavy"; scheduled_hour: number | null; is_completed: boolean }[];
  sim: ReturnType<typeof simulate>;
}) {
  const reduced = useReducedMotion();
  return (
    <div className="flex flex-col gap-5">
      <motion.div
        layoutId={reduced ? undefined : `archive-battery-${log.log_date}`}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
      >
        <Battery24
          result={sim}
          bedTime={log.target_bedtime}
          screenOffTime={log.screen_off_time}
          variant="static"
        />
      </motion.div>

      <p className="text-[15px] text-ink-2 tabular">
        Bangun {formatHour(log.wake_hour)}, tidur {formatNumberId(log.sleep_hours)}{" "}
        jam, layar {formatNumberId(log.screen_hours)} jam, HP off{" "}
        {formatHour(log.screen_off_time)}. Rata-rata energi{" "}
        {formatPct(sim.avgEnergy)}, kesiapan tidur {Math.round(sim.sleepReadiness)}.
      </p>

      {log.caffeine_entries.length > 0 ? (
        <div className="pt-3 border-t border-border">
          <h3 className="text-[15px] font-medium text-ink mb-2">Kopi hari itu</h3>
          <ul className="flex flex-col gap-1 text-[14px] text-ink-2 tabular">
            {log.caffeine_entries.map((c, idx) => (
              <li key={idx} className="flex justify-between">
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
          <ul className="flex flex-col gap-1 text-[14px] text-ink-2 tabular">
            {tasks.map((t) => (
              <li key={t.id} className="flex justify-between gap-2">
                <span className={t.is_completed ? "line-through" : "text-ink"}>
                  {t.title}
                </span>
                <span className="shrink-0">
                  {LOAD_LABEL[t.mental_load]}
                  {t.scheduled_hour !== null ? ` · ${formatHour(t.scheduled_hour)}` : ""}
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
