"use client";

import * as Popover from "@radix-ui/react-popover";
import {
  AudioLines,
  ChevronDown,
  ScanFace,
  Wind,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Battery24 } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import { FatigueScanDialog } from "@/components/sensors/FatigueScanDialog";
import { NoiseCheckDialog } from "@/components/sensors/NoiseCheckDialog";
import { CaffeineSection } from "@/components/today/CaffeineSection";
import { CheckinSheet } from "@/components/today/CheckinSheet";
import { DetailSheet } from "@/components/today/DetailSheet";
import { InsightPanel } from "@/components/today/InsightPanel";
import { TaskListPanel } from "@/components/today/TaskListPanel";
import { WhatIfPanel } from "@/components/today/WhatIfPanel";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import {
  buildPrimaryCauseSentence,
  sumFactorTotals,
  toEngineInput,
} from "@/lib/adapters/toEngineInput";
import {
  type AiSource,
  requestAiInsight,
  requestAiSchedule,
} from "@/lib/ai/client";
import type { AiInsightOutput } from "@/lib/ai/schemas";
import { recommendCaffeinePlan } from "@/lib/caffeinePlan";
import type { CmsScenario } from "@/lib/cms/fallback";
import { generateDemoSeed } from "@/lib/demo/seed";
import {
  applyWhatIf,
  DEFAULT_CONSTANTS,
  simulate,
  withConstants,
  zoneOf,
} from "@/lib/engine/engine";
import {
  currentClockWib,
  formatHour,
  formatNumberId,
  formatPct,
  MENTAL_STATE_LABEL,
  SCREEN_INTENSITY_LABEL,
} from "@/lib/format";
import { useTodayIsoWib } from "@/lib/hooks/useClientClock";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import type { TaskRecord } from "@/lib/schemas/task";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { createDefaultDailyLog, useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { useUiStore } from "@/lib/stores/uiStore";

export function TodayClient() {
  const router = useRouter();
  const today = useTodayIsoWib();

  const hydratedDays = useDayStore((s) => s.hydrated);
  const hasSavedFirstCheckin = useDayStore((s) => s.hasSavedFirstCheckin);
  const storedLog = useDayStore((s) => s.logs[today]);
  const upsertLog = useDayStore((s) => s.upsertLog);
  const addCaffeine = useDayStore((s) => s.addCaffeine);
  const removeCaffeine = useDayStore((s) => s.removeCaffeine);
  const setJournal = useDayStore((s) => s.setJournal);
  const setAiInsight = useDayStore((s) => s.setAiInsight);

  const allTasks = useTaskStore((s) => s.tasks);
  const addTask = useTaskStore((s) => s.addTask);
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const applyScheduleResult = useTaskStore((s) => s.applyScheduleResult);
  const undoSchedule = useTaskStore((s) => s.undoSchedule);
  const replaceTasksForDate = useTaskStore((s) => s.replaceTasksForDate);
  const canUndoSchedule = useTaskStore((s) => s.previousScheduleSnapshot !== null);
  const deferReasons = useTaskStore((s) => s.deferReasons);
  const scheduleNote = useTaskStore((s) => s.scheduleNote);

  const displayName = useProfileStore((s) => s.displayName);
  const chronotype = useProfileStore((s) => s.chronotype);
  const caffeineSensitivity = useProfileStore((s) => s.caffeineSensitivity);
  const targetSleepHours = useProfileStore((s) => s.targetSleepHours);
  const includeJournalInAi = useProfileStore((s) => s.includeJournalInAi);

  const cms = useCmsStore((s) => s.cms);

  const isDemoMode = useStatusStore((s) => s.isDemoMode);
  const user = useStatusStore((s) => s.user);
  const aiSource = useStatusStore((s) => s.aiSource);
  const setAiSource = useStatusStore((s) => s.setAiSource);
  const setDemoMode = useStatusStore((s) => s.setDemoMode);
  const showToast = useStatusStore((s) => s.showToast);
  const setDebug = useStatusStore((s) => s.setDebug);
  const replaceAllLogs = useDayStore((s) => s.replaceAllLogs);
  const replaceAllTasks = useTaskStore((s) => s.replaceAllTasks);
  const setDemoConfirmOpen = useUiStore((s) => s.setDemoConfirmOpen);

  const whatIfActive = useUiStore((s) => s.whatIfActive);
  const whatIfSliders = useUiStore((s) => s.whatIfSliders);
  const isDraggingSlider = useUiStore((s) => s.isDraggingSlider);
  const checkinOpen = useUiStore((s) => s.checkinOpen);
  const detailOpen = useUiStore((s) => s.detailOpen);
  const scanOpen = useUiStore((s) => s.scanOpen);
  const noiseOpen = useUiStore((s) => s.noiseOpen);
  const toggleWhatIf = useUiStore((s) => s.toggleWhatIf);
  const openWhatIfWith = useUiStore((s) => s.openWhatIfWith);
  const setWhatIfSliders = useUiStore((s) => s.setWhatIfSliders);
  const resetWhatIfSliders = useUiStore((s) => s.resetWhatIfSliders);
  const setDraggingSlider = useUiStore((s) => s.setDraggingSlider);
  const setCheckinOpen = useUiStore((s) => s.setCheckinOpen);
  const setDetailOpen = useUiStore((s) => s.setDetailOpen);
  const setScanOpen = useUiStore((s) => s.setScanOpen);
  const setNoiseOpen = useUiStore((s) => s.setNoiseOpen);

  const [checkinPreview, setCheckinPreview] = useState<Partial<DailyLogRecord> | null>(null);
  const [scenarioMenuOpen, setScenarioMenuOpen] = useState(false);
  const [scheduleSource, setScheduleSource] = useState<AiSource | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [insightLoading, setInsightLoading] = useState(false);
  const [rateLimitSec, setRateLimitSec] = useState(0);
  const [currentClock, setCurrentClock] = useState<number | null>(null);

  useEffect(() => {
    const initTimer = setTimeout(() => setCurrentClock(currentClockWib()), 0);
    const id = setInterval(() => setCurrentClock(currentClockWib()), 60_000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (rateLimitSec <= 0) return;
    const id = setInterval(() => setRateLimitSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [rateLimitSec]);

  const baseLog = useMemo<DailyLogRecord>(
    () => storedLog ?? createDefaultDailyLog(today),
    [storedLog, today],
  );

  const effectiveLog = useMemo<DailyLogRecord>(
    () => (checkinPreview ? { ...baseLog, ...checkinPreview } : baseLog),
    [baseLog, checkinPreview],
  );

  const todayTasks = useMemo(
    () => allTasks.filter((t) => t.log_date === today),
    [allTasks, today],
  );

  const profile = useMemo(
    () => ({ chronotype, caffeineSensitivity, targetSleepHours }),
    [chronotype, caffeineSensitivity, targetSleepHours],
  );

  const K = useMemo(
    () => withConstants(cms.engineConstants ?? DEFAULT_CONSTANTS),
    [cms.engineConstants],
  );

  const engineInput = useMemo(
    () => toEngineInput(effectiveLog, todayTasks, profile),
    [effectiveLog, todayTasks, profile],
  );

  const baseResult = useMemo(
    () => simulate(engineInput, K),
    [engineInput, K],
  );

  const caffeinePlan = useMemo(
    () =>
      recommendCaffeinePlan({
        wakeHour: effectiveLog.wake_hour,
        bedTime: effectiveLog.target_bedtime,
        chronotype: profile.chronotype,
        caffeineSensitivity: profile.caffeineSensitivity,
        caffeineCutoff: baseResult.caffeineCutoff,
        caffeineAtBed: baseResult.caffeineAtBed,
        halfLifeEff: baseResult.halfLifeEff,
        entries: effectiveLog.caffeine_entries,
        tasks: todayTasks,
        presets: cms.caffeinePresets,
        constants: K,
      }),
    [effectiveLog, profile, baseResult, todayTasks, cms.caffeinePresets, K],
  );

  useEffect(() => {
    const t0 = performance.now();
    simulate(engineInput, K);
    setDebug({ lastSimulateMs: performance.now() - t0 });
  }, [engineInput, K, setDebug]);

  const compareResult = useMemo(() => {
    if (!whatIfActive) return null;
    const modified = applyWhatIf(engineInput, whatIfSliders, K);
    return simulate(modified, K);
  }, [whatIfActive, engineInput, whatIfSliders, K]);

  const shownResult = compareResult ?? baseResult;
  const shownZoneAtBed = zoneOf(shownResult.energyAtBed, K);
  const shownScreenOff =
    whatIfActive && whatIfSliders.screenOffTime !== undefined
      ? whatIfSliders.screenOffTime
      : effectiveLog.screen_off_time;

  const originalLastCaffeine = useMemo(() => {
    if (effectiveLog.caffeine_entries.length === 0) return null;
    return effectiveLog.caffeine_entries.reduce(
      (max, c) => (c.time > max ? c.time : max),
      effectiveLog.caffeine_entries[0].time,
    );
  }, [effectiveLog.caffeine_entries]);

  const savedInsight = useMemo<AiInsightOutput | null>(() => {
    const raw = baseLog.ai_insight as Partial<AiInsightOutput> | null;
    if (
      raw &&
      typeof raw.headline === "string" &&
      typeof raw.recommendation === "string" &&
      typeof raw.suggestedAction === "string"
    ) {
      return raw as AiInsightOutput;
    }
    return null;
  }, [baseLog.ai_insight]);

  const fetchInsight = useCallback(
    async (bypassCache = false) => {
      setInsightLoading(true);
      const awakeRows = baseResult.rows.filter((r) => r.phase === "awake");
      const currentZone =
        awakeRows[awakeRows.length - 1]?.zone ?? zoneOf(baseResult.energyAtBed, K);

      const res = await requestAiInsight(
        {
          zone: currentZone,
          metrics: {
            sleepHours: effectiveLog.sleep_hours,
            targetSleepHours: profile.targetSleepHours,
            screenHours: effectiveLog.screen_hours,
            caffeineAtBed: baseResult.caffeineAtBed,
            caffeineCutoff: baseResult.caffeineCutoff,
            sleepReadiness: baseResult.sleepReadiness,
            avgEnergy: baseResult.avgEnergy,
            energyAtBed: baseResult.energyAtBed,
            heavyTaskCount: todayTasks.filter(
              (t) => t.mental_load === "heavy" && !t.is_deferred,
            ).length,
            ...(effectiveLog.fatigue_score !== null
              ? { fatigueScore: effectiveLog.fatigue_score }
              : {}),
            ...(effectiveLog.noise_category
              ? { noiseCategory: effectiveLog.noise_category }
              : {}),
            factorTotals: sumFactorTotals(baseResult),
          },
          ...(includeJournalInAi && effectiveLog.journal_text
            ? { journalText: effectiveLog.journal_text }
            : {}),
        },
        cms.energyTips,
        bypassCache,
      );

      setInsightLoading(false);
      if (!res.ok) {
        setRateLimitSec(res.retryAfterSec);
        showToast(res.message);
        return;
      }

      setAiSource(res.source);
      setAiInsight(today, res.data);
    },
    [
      baseResult,
      K,
      effectiveLog,
      profile.targetSleepHours,
      todayTasks,
      includeJournalInAi,
      cms.energyTips,
      setAiSource,
      setAiInsight,
      today,
      showToast,
    ],
  );

  // Tangani ?demo=1 dari tombol landing “Lihat contoh hari yang melelahkan” (FRONTEND.md 8.0)
  const demoParamHandledRef = useRef(false);
  useEffect(() => {
    if (!hydratedDays || demoParamHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") !== "1") return;
    demoParamHandledRef.current = true;
    if (hasSavedFirstCheckin && !isDemoMode) {
      setDemoConfirmOpen(true);
    } else {
      const seed = generateDemoSeed(today);
      replaceAllLogs(seed.logs, true);
      replaceAllTasks(seed.tasks);
      setDemoMode(true);
      showToast("7 hari data contoh sudah diisi.");
    }
    window.history.replaceState({}, "", "/hari-ini");
  }, [
    hydratedDays,
    hasSavedFirstCheckin,
    isDemoMode,
    today,
    replaceAllLogs,
    replaceAllTasks,
    setDemoMode,
    setDemoConfirmOpen,
    showToast,
  ]);

  // Muat saran awal sekali setelah hidrasi bila belum ada insight tersimpan
  const initialInsightRanRef = useRef(false);
  useEffect(() => {
    if (!hydratedDays || initialInsightRanRef.current || savedInsight) return;
    initialInsightRanRef.current = true;
    void fetchInsight(false);
  }, [hydratedDays, savedInsight, fetchInsight]);

  const handleSaveCheckin = (patch: Partial<DailyLogRecord>) => {
    const merged: DailyLogRecord = {
      ...baseLog,
      ...patch,
      log_date: today,
      updated_at: new Date().toISOString(),
    };
    const sim = simulate(toEngineInput(merged, todayTasks, profile), K);
    merged.avg_energy = Math.round(sim.avgEnergy);
    merged.sleep_readiness = Math.round(sim.sleepReadiness);
    upsertLog(merged, true);
    setCheckinPreview(null);
    showToast("Check-in hari ini tersimpan.");
    void fetchInsight(true);
  };

  const handleApplyScenario = (scenario: CmsScenario) => {
    const prevLog = storedLog ? { ...storedLog } : null;
    const prevTasks = todayTasks.map((t) => ({ ...t }));
    const p = scenario.payload;
    const nowIso = new Date().toISOString();

    const newTasks: TaskRecord[] = p.tasks.map((t, idx) => ({
      id: `sc-${scenario.slug}-${idx}-${Date.now()}`,
      log_date: today,
      title:
        t.load === "heavy"
          ? `Fokus tugas berat ${idx + 1}`
          : t.load === "medium"
            ? `Pekerjaan utama ${idx + 1}`
            : `Tugas ringan ${idx + 1}`,
      mental_load: t.load,
      scheduled_hour: t.hour,
      is_completed: false,
      is_deferred: false,
      updated_at: nowIso,
    }));

    const nextLog: DailyLogRecord = {
      ...createDefaultDailyLog(today),
      wake_hour: p.wakeHour,
      sleep_hours: p.sleepHours,
      screen_hours: p.screenHours,
      screen_intensity: p.screenIntensity,
      target_bedtime: p.bedTime,
      screen_off_time: p.screenOffTime,
      mental_state: p.mentalState,
      caffeine_entries: p.caffeine.map((c) => ({
        time: c.time,
        mg: c.mg,
        name: c.mg >= 140 ? "Es kopi susu (gelas sedang)" : "Kopi hitam (1 cangkir)",
      })),
      recovery_entries: p.recovery.map((r) => ({ time: r.time, boost: r.boost })),
      recovery_count: p.recovery.length,
      fatigue_score: p.fatigue?.score ?? null,
      fatigue_time: p.fatigue?.time ?? null,
      noise_category: p.noise?.category ?? null,
      noise_time: p.noise?.time ?? null,
      updated_at: nowIso,
    };

    const sim = simulate(toEngineInput(nextLog, newTasks, profile), K);
    nextLog.avg_energy = Math.round(sim.avgEnergy);
    nextLog.sleep_readiness = Math.round(sim.sleepReadiness);

    upsertLog(nextLog, true);
    replaceTasksForDate(today, newTasks);
    setScenarioMenuOpen(false);

    showToast(`Skenario “${scenario.name}” dipakai.`, {
      label: "Batalkan",
      onClick: () => {
        if (prevLog) upsertLog(prevLog, hasSavedFirstCheckin);
        replaceTasksForDate(today, prevTasks);
      },
    });
  };

  const handleAutoSchedule = async () => {
    if (todayTasks.length === 0) return;
    setScheduling(true);

    const peakHours = baseResult.rows
      .filter((r) => r.phase === "awake" && r.zone === "Puncak")
      .map((r) => Math.floor(r.clock));
    const criticalHours = baseResult.rows
      .filter((r) => r.phase === "awake" && r.zone === "Kritis")
      .map((r) => Math.floor(r.clock));

    const res = await requestAiSchedule(
      {
        energyProfile: {
          wakeHour: effectiveLog.wake_hour,
          bedHour: effectiveLog.target_bedtime,
          curve: baseResult.E,
          peakHours: [...new Set(peakHours)],
          criticalHours: [...new Set(criticalHours)],
        },
        sensorMetrics: {
          ...(effectiveLog.fatigue_score !== null
            ? { fatigueScore: effectiveLog.fatigue_score }
            : {}),
          ...(effectiveLog.noise_category
            ? { noiseCategory: effectiveLog.noise_category }
            : {}),
        },
        tasks: todayTasks.map((t) => ({
          id: t.id,
          title: t.title,
          load: t.mental_load,
        })),
        engineInput,
      },
      cms.engineConstants,
    );

    setScheduling(false);
    if (!res.ok) {
      setRateLimitSec(res.retryAfterSec);
      showToast(res.message);
      return;
    }

    setAiSource(res.source);
    setScheduleSource(res.source);
    applyScheduleResult(
      res.data.scheduledTasks,
      res.data.deferredTasks,
      res.data.note,
    );
    showToast("Jadwal hari ini sudah disusun ulang.");
  };

  const handleInsightAction = (action: AiInsightOutput["suggestedAction"]) => {
    switch (action) {
      case "recovery":
        router.push("/recovery");
        break;
      case "caffeine_cutoff":
        openWhatIfWith({
          lastCaffeineTime: Math.min(13, Math.floor(baseResult.caffeineCutoff)),
          screenOffTime: effectiveLog.screen_off_time,
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;
      case "screen_off":
        openWhatIfWith({
          screenOffTime: (effectiveLog.target_bedtime + 23) % 24,
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;
      case "nap":
        openWhatIfWith({ napMinutes: 20 });
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;
      case "reschedule":
        document.getElementById("jadwal")?.scrollIntoView({ behavior: "smooth" });
        break;
    }
  };

  // Teks headline biasa vs mode “Gimana kalau” (FRONTEND.md 8.1)
  const energyDelta = Math.round(shownResult.energyAtBed - baseResult.energyAtBed);
  const sleepDeltaText = `Kesiapan tidur ${Math.round(baseResult.sleepReadiness)} → ${Math.round(shownResult.sleepReadiness)}.`;
  const isUrgent =
    shownZoneAtBed === "Kritis" || shownZoneAtBed === "Rendah";

  const whatIfLeadClause = useMemo(() => {
    if (whatIfSliders.lastCaffeineTime === null) return "Kalau tanpa kopi terakhir";
    if (
      whatIfSliders.lastCaffeineTime !== undefined &&
      whatIfSliders.lastCaffeineTime !== originalLastCaffeine
    ) {
      return `Kalau kopi jam ${formatHour(whatIfSliders.lastCaffeineTime)}`;
    }
    if ((whatIfSliders.napMinutes ?? 0) > 0) {
      return `Kalau tidur siang ${whatIfSliders.napMinutes} menit`;
    }
    if (
      whatIfSliders.screenOffTime !== undefined &&
      whatIfSliders.screenOffTime !== effectiveLog.screen_off_time
    ) {
      return `Kalau HP off jam ${formatHour(whatIfSliders.screenOffTime)}`;
    }
    return "Dengan pengaturan ini";
  }, [whatIfSliders, originalLastCaffeine, effectiveLog.screen_off_time]);

  const primaryCause = useMemo(
    () => buildPrimaryCauseSentence(effectiveLog, baseResult, profile),
    [effectiveLog, baseResult, profile],
  );

  const activeName = (user?.fullName || displayName || "").trim();
  const displayPrefix = activeName ? (
    <span className="inline-block max-w-[12ch] truncate align-bottom">
      {activeName}
    </span>
  ) : null;

  return (
    <div className="flex flex-col">
      {/* PITA HERO (DESIGN.md 4.1 & 4.2 + FRONTEND.md 8.1) */}
      <section className="hero-band-dots border-b border-border py-8 lg:py-12">
        <div className="relative z-10 mx-auto max-w-[1120px] px-4 md:px-6 lg:px-8 flex flex-col gap-6">
          {/* Baris judul + tokoh */}
          <div className="flex items-start justify-between lg:justify-start gap-4 lg:gap-7">
            <div className="hidden lg:block pt-1">
              <Character
                zone={shownZoneAtBed}
                fill={shownResult.energyAtBed}
                size={128}
                followCursor
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1" aria-live="polite">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {whatIfActive ? (
                      <motion.div
                        key="headline-whatif"
                        initial={{ opacity: 0, filter: "blur(2px)" }}
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        exit={{ opacity: 0, filter: "blur(2px)" }}
                        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      >
                        <h1 className="text-page-title text-ink">
                          {whatIfLeadClause}, energimu jadi{" "}
                          <RollingNumber
                            value={formatPct(shownResult.energyAtBed)}
                            className={`text-big-num ${
                              isUrgent ? "text-accent-text" : "text-ink"
                            }`}
                          />{" "}
                          saat tidur
                        </h1>
                        <p className="text-[16px] lg:text-[17px] text-ink-2 mt-2 max-w-[65ch] tabular">
                          {energyDelta >= 0
                            ? `Naik ${energyDelta} poin dari ${formatPct(baseResult.energyAtBed)}.`
                            : `Turun ${Math.abs(energyDelta)} poin dari ${formatPct(baseResult.energyAtBed)}.`}{" "}
                          {sleepDeltaText}
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="headline-normal"
                        initial={{ opacity: 0, filter: "blur(2px)" }}
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        exit={{ opacity: 0, filter: "blur(2px)" }}
                        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      >
                        <h1 className="text-page-title text-ink">
                          {displayPrefix ? <>{displayPrefix}, energimu </> : "Energimu "}
                          {isUrgent ? "tinggal" : "masih"}{" "}
                          <RollingNumber
                            value={formatPct(baseResult.energyAtBed)}
                            className={`text-big-num ${
                              isUrgent ? "text-accent-text" : "text-ink"
                            }`}
                          />{" "}
                          saat tidur jam {formatHour(effectiveLog.target_bedtime)}
                        </h1>
                        <p className="text-[16px] lg:text-[17px] text-ink-2 mt-2 max-w-[65ch]">
                          {primaryCause}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="lg:hidden shrink-0">
                  <Character
                    zone={shownZoneAtBed}
                    fill={shownResult.energyAtBed}
                    size={88}
                  />
                </div>
              </div>

              {/* Tombol aksi pita hero: toggle Gimana kalau + dropdown Pilih skenario */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="toggle"
                  active={whatIfActive}
                  onClick={() =>
                    toggleWhatIf({
                      lastCaffeineTime:
                        originalLastCaffeine !== null
                          ? Math.min(13, originalLastCaffeine)
                          : undefined,
                      napMinutes: 0,
                      screenOffTime: effectiveLog.screen_off_time,
                    })
                  }
                >
                  Gimana kalau
                </Button>

                <Popover.Root
                  open={scenarioMenuOpen}
                  onOpenChange={setScenarioMenuOpen}
                >
                  <Popover.Trigger asChild>
                    <Button variant="secondary" className="group">
                      <span>Pilih skenario</span>
                      <ChevronDown
                        className="w-4 h-4 transition-transform duration-[var(--dur-fast)] group-hover:translate-y-0.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </Button>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content
                      align="start"
                      sideOffset={8}
                      style={{
                        transformOrigin:
                          "var(--radix-popover-content-transform-origin)",
                      }}
                      className="z-50 w-[min(340px,calc(100vw-32px))] rounded-[16px] bg-surface border border-border shadow-float p-2 flex flex-col gap-1"
                    >
                      {cms.scenarios.map((sc) => (
                        <button
                          key={sc.slug}
                          type="button"
                          onClick={() => handleApplyScenario(sc)}
                          className="text-left px-3 py-2.5 rounded-[10px] hover:bg-bg cursor-pointer flex flex-col gap-0.5"
                        >
                          <span className="text-[15px] font-medium text-ink">
                            {sc.name}
                          </span>
                          {sc.description ? (
                            <span className="text-[14px] text-ink-2">
                              {sc.description}
                            </span>
                          ) : null}
                        </button>
                      ))}
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>
              </div>
            </div>
          </div>

          {/* Baris pertama kali buka (FRONTEND.md 9.2) */}
          {hydratedDays && !hasSavedFirstCheckin && !isDemoMode ? (
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-[15px] text-ink-2">
              <p>Ini contoh dari nilai bawaan. Ubah sesuai harimu.</p>
              <Button variant="text" onClick={() => setCheckinOpen(true)}>
                Isi hari ini
              </Button>
            </div>
          ) : null}

          {/* Baterai 24 sel (atau kerangka 1 frame sebelum hidrasi) */}
          {!hydratedDays ? (
            <div
              aria-hidden="true"
              className="h-[96px] rounded-[16px] bg-surface border border-border"
            />
          ) : (
            <Battery24
              result={baseResult}
              compareResult={compareResult}
              bedTime={effectiveLog.target_bedtime}
              screenOffTime={shownScreenOff}
              currentClock={currentClock}
              isDragging={isDraggingSlider}
              onOpenDetail={() => setDetailOpen(true)}
            />
          )}

          {/* Mode “Gimana kalau” masih di dalam pita hero */}
          <AnimatePresence>
            {whatIfActive ? (
              <WhatIfPanel
                hasCaffeine={effectiveLog.caffeine_entries.length > 0}
                originalLastCaffeine={originalLastCaffeine}
                originalScreenOff={effectiveLog.screen_off_time}
                sliders={whatIfSliders}
                onChange={setWhatIfSliders}
                onReset={() =>
                  resetWhatIfSliders({
                    lastCaffeineTime: originalLastCaffeine ?? undefined,
                    napMinutes: 0,
                    screenOffTime: effectiveLog.screen_off_time,
                  })
                }
                onDragStart={() => setDraggingSlider(true)}
                onDragEnd={() => setDraggingSlider(false)}
              />
            ) : null}
          </AnimatePresence>
        </div>
      </section>

      {/* KONTEN DUA KOLOM DESKTOP (5/12 kiri, 7/12 kanan) / SATU KOLOM MOBILE (Jadwal -> Saran -> Hari ini kamu -> Cek) */}
      <div className="mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8 pt-8 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          {/* Kolom kanan di desktop, muncul pertama di mobile: Jadwal + Saran */}
          <div className="lg:col-span-7 lg:order-2 flex flex-col gap-4 lg:gap-6">
            <TaskListPanel
              date={today}
              tasks={todayTasks}
              result={shownResult}
              deferReasons={deferReasons}
              scheduleNote={scheduleNote}
              canUndo={canUndoSchedule}
              scheduleSource={scheduleSource}
              scheduling={scheduling}
              rateLimitSeconds={rateLimitSec}
              onAdd={addTask}
              onToggle={toggleComplete}
              onDelete={deleteTask}
              onAutoSchedule={handleAutoSchedule}
              onUndoSchedule={undoSchedule}
            />

            <InsightPanel
              insight={savedInsight}
              source={aiSource}
              loading={insightLoading}
              rateLimitSeconds={rateLimitSec}
              onAction={handleInsightAction}
              onRefresh={() => void fetchInsight(true)}
            />
          </div>

          {/* Kolom kiri di desktop, muncul sesudahnya di mobile: Hari ini kamu + Cek kondisimu */}
          <div className="lg:col-span-5 lg:order-1 flex flex-col gap-4 lg:gap-6">
            <Panel
              id="hari-ini-kamu"
              title="Hari ini kamu"
              rightSlot={
                <Button variant="text" onClick={() => setCheckinOpen(true)}>
                  Ubah
                </Button>
              }
            >
              <p className="text-[16px] text-ink leading-[1.6] tabular">
                Bangun {formatHour(effectiveLog.wake_hour)}, tidur{" "}
                {formatNumberId(effectiveLog.sleep_hours)} jam, layar{" "}
                {formatNumberId(effectiveLog.screen_hours)} jam (
                {SCREEN_INTENSITY_LABEL[effectiveLog.screen_intensity]}), HP off{" "}
                {formatHour(effectiveLog.screen_off_time)}, perasaan{" "}
                {MENTAL_STATE_LABEL[effectiveLog.mental_state]}.
              </p>

              <CaffeineSection
                entries={effectiveLog.caffeine_entries}
                presets={cms.caffeinePresets}
                caffeineAtBed={baseResult.caffeineAtBed}
                caffeineCutoff={baseResult.caffeineCutoff}
                plan={caffeinePlan}
                onAdd={(entry) => {
                  addCaffeine(today, entry);
                  showToast(`${entry.name || "Kopi"} jam ${formatHour(entry.time)} ditambahkan.`);
                }}
                onRemove={(idx) => removeCaffeine(today, idx)}
              />

              {/* Micro-journal (FR-08) */}
              <div className="pt-4 mt-4 border-t border-border flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="today-journal"
                    className="text-[15px] font-medium text-ink"
                  >
                    Catatan singkat hari ini (opsional)
                  </label>
                  <span className="text-[14px] text-ink-2 tabular">
                    {(effectiveLog.journal_text ?? "").length}/280
                  </span>
                </div>
                <textarea
                  id="today-journal"
                  rows={2}
                  maxLength={280}
                  value={effectiveLog.journal_text ?? ""}
                  onChange={(e) => setJournal(today, e.target.value)}
                  placeholder="Apa yang paling memengaruhi energimu hari ini?"
                  className="w-full rounded-[10px] border border-border bg-surface px-3 py-2.5 text-[15px] text-ink resize-none"
                />
                <p className="text-[14px] text-ink-2">
                  Hanya dikirim ke <abbr className="acronym">AI</abbr> jika kamu mengizinkan di Pengaturan.
                </p>
              </div>
            </Panel>

            <Panel id="cek-kondisi" title="Cek kondisimu">
              <ul className="divide-y divide-border">
                <li className="min-h-14 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <ScanFace
                      className="w-5 h-5 text-ink shrink-0 mt-0.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-ink">
                        Scan tingkat lelah
                      </p>
                      <p className="text-[14px] text-ink-2 tabular">
                        {effectiveLog.fatigue_score !== null &&
                        effectiveLog.fatigue_time !== null
                          ? `Tingkat lelah ${effectiveLog.fatigue_score} · ${formatHour(effectiveLog.fatigue_time)}`
                          : "10 detik · kamera atau manual"}
                      </p>
                    </div>
                  </div>
                  <Button variant="text" onClick={() => setScanOpen(true)}>
                    Mulai
                  </Button>
                </li>

                <li className="min-h-14 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <AudioLines
                      className="w-5 h-5 text-ink shrink-0 mt-0.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-ink">
                        Cek kebisingan ruangan
                      </p>
                      <p className="text-[14px] text-ink-2 tabular">
                        {effectiveLog.noise_category &&
                        effectiveLog.noise_time !== null
                          ? `Ruangan ${effectiveLog.noise_category.toLowerCase()} · ${formatHour(effectiveLog.noise_time)}`
                          : "5 detik · mikrofon atau manual"}
                      </p>
                    </div>
                  </div>
                  <Button variant="text" onClick={() => setNoiseOpen(true)}>
                    Mulai
                  </Button>
                </li>

                <li className="min-h-14 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Wind
                      className="w-5 h-5 text-ink shrink-0 mt-0.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-ink">
                        Isi ulang energi
                      </p>
                      <p className="text-[14px] text-ink-2 tabular">
                        30 detik · bonus hari ini{" "}
                        {Math.min(
                          K.R_harian_max,
                          effectiveLog.recovery_entries.reduce((s, r) => s + r.boost, 0),
                        )}{" "}
                        dari {K.R_harian_max}%
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/recovery"
                    className="inline-flex items-center min-h-11 px-1 text-[15px] font-medium text-ink link-clean"
                  >
                    Mulai
                  </Link>
                </li>
              </ul>
            </Panel>
          </div>
        </div>
      </div>

      {/* Sheets & Dialogs */}
      <CheckinSheet
        open={checkinOpen}
        onOpenChange={(open) => {
          setCheckinOpen(open);
          if (!open) setCheckinPreview(null);
        }}
        log={baseLog}
        onPreviewChange={(patch) =>
          setCheckinPreview((prev) => ({ ...(prev ?? {}), ...patch }))
        }
        onSave={handleSaveCheckin}
      />

      <DetailSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        result={shownResult}
        bedTime={effectiveLog.target_bedtime}
        screenOffTime={shownScreenOff}
      />

      <FatigueScanDialog
        open={scanOpen}
        onOpenChange={setScanOpen}
        date={today}
        onCompleted={() => void fetchInsight(true)}
      />

      <NoiseCheckDialog
        open={noiseOpen}
        onOpenChange={setNoiseOpen}
        date={today}
        onCompleted={() => void fetchInsight(true)}
      />
    </div>
  );
}
