"use client";

import * as Popover from "@radix-ui/react-popover";
import {
  AudioLines,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  ScanFace,
  Wind,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { Battery24, MiniBattery } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import { FatigueScanDialog } from "@/components/sensors/FatigueScanDialog";
import { NoiseCheckDialog } from "@/components/sensors/NoiseCheckDialog";
import { ActNowCard, type ActNowAction } from "@/components/today/ActNowCard";
import { CaffeineSection } from "@/components/today/CaffeineSection";
import { CheckinSheet } from "@/components/today/CheckinSheet";
import { DetailSheet } from "@/components/today/DetailSheet";
import { InsightPanel } from "@/components/today/InsightPanel";
import { TaskListPanel } from "@/components/today/TaskListPanel";
import { TodayGuide } from "@/components/today/TodayGuide";
import { TodaySentencePanel } from "@/components/today/TodaySentencePanel";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { SectionDivider } from "@/components/ui/SectionDivider";
import { Stage } from "@/components/ui/Stage";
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
import { fallbackInsight, DEFAULT_ENERGY_TIPS } from "@/lib/ai/fallback/insight";
import type { CmsScenario } from "@/lib/cms/fallback";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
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
  formatPct,
  ZONE_LABEL,
} from "@/lib/format";
import {
  characterMood,
  isSharpDrop,
  isSharpRise,
} from "@/lib/hooks/useCharacterState";
import { useTodayIsoWib } from "@/lib/hooks/useClientClock";
import { EASE_OUT } from "@/lib/motion";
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
  const reduced = useReducedMotion();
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
  const [napTime, setNapTime] = useState<number>(13);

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

  const timelineTasks = useMemo(
    () =>
      todayTasks
        .filter((t) => !t.is_deferred && !t.is_completed && t.scheduled_hour !== null)
        .map((t) => ({
          hour: t.scheduled_hour,
          load: t.mental_load,
          title: t.title,
        })),
    [todayTasks],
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

  const baseResult = useMemo(() => simulate(engineInput, K), [engineInput, K]);

  useEffect(() => {
    const t0 = performance.now();
    simulate(engineInput, K);
    setDebug({ lastSimulateMs: performance.now() - t0 });
  }, [engineInput, K, setDebug]);

  const compareResult = useMemo(() => {
    if (!whatIfActive) return null;
    const modified = applyWhatIf(engineInput, whatIfSliders, K);
    if ((whatIfSliders.napMinutes ?? 0) > 0 && modified.recovery.length > 0) {
      modified.recovery[modified.recovery.length - 1].time = napTime;
    }
    return simulate(modified, K);
  }, [whatIfActive, engineInput, whatIfSliders, K, napTime]);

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

  // Pratinjau mini baterai untuk popover Pilih skenario (FRONTEND.md 8.1)
  const scenarioPreviews = useMemo(
    () =>
      cms.scenarios.map((sc) => ({
        scenario: sc,
        result: simulate(sc.payload, K),
      })),
    [cms.scenarios, K],
  );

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

  // Tangani ?demo=1 dan ?gimana=kopi-13 dari landing (FRONTEND.md 8.0 & 8.1)
  const urlParamHandledRef = useRef(false);
  useEffect(() => {
    if (!hydratedDays || urlParamHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const hasDemo = params.get("demo") === "1";
    const hasGimana = params.get("gimana") === "kopi-13";
    if (!hasDemo && !hasGimana) return;

    urlParamHandledRef.current = true;
    if (hasDemo) {
      if (hasSavedFirstCheckin && !isDemoMode) {
        setDemoConfirmOpen(true);
      } else {
        const seed = generateDemoSeed(today);
        replaceAllLogs(seed.logs, true);
        replaceAllTasks(seed.tasks);
        setDemoMode(true);
        showToast("7 hari data contoh sudah diisi.");
      }
    }
    if (hasGimana) {
      openWhatIfWith({
        lastCaffeineTime: 13,
        napMinutes: 0,
        screenOffTime: baseLog.screen_off_time,
      });
    }
    window.history.replaceState({}, "", "/hari-ini");
  }, [
    hydratedDays,
    hasSavedFirstCheckin,
    isDemoMode,
    today,
    baseLog.screen_off_time,
    replaceAllLogs,
    replaceAllTasks,
    setDemoMode,
    setDemoConfirmOpen,
    openWhatIfWith,
    showToast,
  ]);

  // Muat saran awal sekali setelah hidrasi bila belum ada insight tersimpan
  const initialInsightRanRef = useRef(false);
  useEffect(() => {
    if (!hydratedDays || initialInsightRanRef.current || savedInsight) return;
    initialInsightRanRef.current = true;
    void fetchInsight(false);
  }, [hydratedDays, savedInsight, fetchInsight]);

  // Simpan optimistis dari Kalimat hari ini (langsung terasa di baterai tanpa toast bising)
  const handleInlinePatch = (patch: Partial<DailyLogRecord>) => {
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
  };

  const handleSaveCheckin = (patch: Partial<DailyLogRecord>) => {
    handleInlinePatch(patch);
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
        name:
          c.mg >= 140 ? "Es kopi susu (gelas sedang)" : "Kopi hitam (1 cangkir)",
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

  const energyDelta = Math.round(shownResult.energyAtBed - baseResult.energyAtBed);
  const sleepDeltaText = `Kesiapan tidur ${Math.round(baseResult.sleepReadiness)} → ${Math.round(shownResult.sleepReadiness)}.`;
  const isUrgent = shownZoneAtBed === "Kritis" || shownZoneAtBed === "Rendah";
  const isCritical = shownZoneAtBed === "Kritis";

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
    return "Dengan simulasi ini";
  }, [whatIfSliders, originalLastCaffeine, effectiveLog.screen_off_time]);

  const primaryCause = useMemo(
    () => buildPrimaryCauseSentence(effectiveLog, baseResult, profile),
    [effectiveLog, baseResult, profile],
  );

  const activeName = (user?.fullName || displayName || "").trim();
  const shortName =
    activeName.length > 12 ? `${activeName.slice(0, 12)}…` : activeName;

  const shownCoffeeForTimeline = whatIfActive
    ? whatIfSliders.lastCaffeineTime !== undefined
      ? whatIfSliders.lastCaffeineTime
      : originalLastCaffeine !== null
        ? originalLastCaffeine
        : undefined
    : originalLastCaffeine !== null
      ? originalLastCaffeine
      : undefined;

  const whatIfSummaryLine = useMemo(() => {
    const parts: string[] = [];
    if (effectiveLog.caffeine_entries.length === 0) {
      parts.push("belum ada kopi hari ini");
    } else if (whatIfSliders.lastCaffeineTime === null) {
      parts.push("tanpa kopi");
    } else if (whatIfSliders.lastCaffeineTime !== undefined) {
      parts.push(`kopi jam ${formatHour(whatIfSliders.lastCaffeineTime)}`);
    }
    if ((whatIfSliders.napMinutes ?? 0) > 0) {
      parts.push(`tidur siang ${whatIfSliders.napMinutes} menit`);
    }
    parts.push(`HP off ${formatHour(shownScreenOff)}`);
    return `Menampilkan: ${parts.join(", ")}.`;
  }, [
    effectiveLog.caffeine_entries.length,
    shownScreenOff,
    whatIfSliders.lastCaffeineTime,
    whatIfSliders.napMinutes,
  ]);

  const recoveryBonusToday = Math.min(
    K.R_harian_max,
    effectiveLog.recovery_entries.reduce((s, r) => s + r.boost, 0),
  );

  const shownBedPct = Math.round(shownResult.energyAtBed);

  // E3b B3: tindakan teratas "Lakukan sekarang" — ambil dari insight tersimpan
  // (atau fallback lokal yang sama), lalu petakan ke tombol fitur. Tanpa logika baru.
  const actNowActions = useMemo(() => {
    const awakeRows = baseResult.rows.filter((r) => r.phase === "awake");
    const currentZone =
      awakeRows[awakeRows.length - 1]?.zone ?? zoneOf(baseResult.energyAtBed, K);
    const effectiveInsight: AiInsightOutput =
      savedInsight ??
      fallbackInsight(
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
        },
        cms.energyTips.length > 0 ? cms.energyTips : DEFAULT_ENERGY_TIPS,
      );

    // Tindakan utama dari insight, dalam bahasa yang menyebut hasil (DESIGN 14).
    const primaryLabel: Record<AiInsightOutput["suggestedAction"], string> = {
      recovery: "Sesi pemulihan 30 detik",
      caffeine_cutoff: "Coba geser jam kopi terakhir",
      screen_off: "HP off lebih awal",
      reschedule: "Susun ulang jadwal tugas",
      nap: "Tidur siang 20 menit",
    };
    const action = effectiveInsight.suggestedAction;

    // Tindakan kedua: jam kopi terakhir dari mesin (selalu relevan bila kopi hari ini).
    const items: ActNowAction[] = [];
    if (action !== "caffeine_cutoff" && effectiveLog.caffeine_entries.length > 0) {
      items.push({
        key: "caffeine",
        label: "Kopi terakhir sebelum jam kopi",
        href: "/hari-ini#cek-kondisi",
        onWhatIf: () => {
          handleInsightAction("caffeine_cutoff");
        },
      });
    }    if (action !== "recovery") {
      items.push({
        key: "recovery",
        label: "Sesi pemulihan 30 detik",
        href: "/recovery",
      });
    }
    if (action !== "reschedule" && todayTasks.length > 0) {
      items.push({
        key: "reschedule",
        label: "Susun ulang jadwal tugas",
        href: "/hari-ini#jadwal",
      });
    }

    return [
      {
        key: `primary-${action}`,
        label: primaryLabel[action],
        href:
          action === "recovery"
            ? "/recovery"
            : action === "reschedule"
              ? "/hari-ini#jadwal"
              : "/hari-ini",
        onWhatIf:
          action === "caffeine_cutoff" || action === "screen_off" || action === "nap"
            ? () => {
                handleInsightAction(action);
              }
            : undefined,
      },
      ...items,
    ].slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    savedInsight,
    baseResult,
    K,
    effectiveLog,
    profile,
    todayTasks,
    cms.energyTips,
  ]);

  // G2: Ekspresi tokoh baterai bereaksi live terhadap energi, delta tajam, what-if, dan AI
  const [transientMood, setTransientMood] = useState<"shocked" | "relieved" | null>(null);
  const prevEnergyRef = useRef<number | null>(null);
  useEffect(() => {
    const cur = shownResult.energyAtBed;
    const prev = prevEnergyRef.current;
    prevEnergyRef.current = cur;
    if (prev === null) return;
    let nextMood: "shocked" | "relieved" | null = null;
    if (isSharpDrop(prev, cur, 6)) {
      nextMood = "shocked";
    } else if (isSharpRise(prev, cur, 6)) {
      nextMood = "relieved";
    }
    if (!nextMood) return;
    const tShow = setTimeout(() => setTransientMood(nextMood), 0);
    const tClear = setTimeout(() => setTransientMood(null), 1300);
    return () => {
      clearTimeout(tShow);
      clearTimeout(tClear);
    };
  }, [shownResult.energyAtBed]);

  const stageCharacterState = characterMood({
    energy: shownResult.energyAtBed,
    mood: insightLoading
      ? { kind: "thinking" }
      : transientMood
        ? { kind: transientMood }
        : whatIfActive && energyDelta > 0
          ? { kind: "relieved" }
          : undefined,
  });

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-4 lg:pt-6 pb-16 flex flex-col gap-10 lg:gap-14">
      {/* E3b B4: satu kalimat "Halaman ini untuk …" */}
      <p className="text-[15px] text-ink-2 max-w-[64ch] -mb-6 lg:-mb-8">
        Halaman ini untuk mengisi harimu, melihat baterai energi 24 jam, dan
        mengambil saran yang bisa langsung kamu lakukan.
      </p>
      {/* =================================================================
          BINTANG (K1): PANGGUNG INSTRUMEN 12 KOLOM (DESIGN.md v2 & FRONTEND 8.1)
         ================================================================= */}
      <ViewTransition name="panggung" share="morph" default="none">
      <Stage
        ariaLabel="Panggung baterai energi hari ini"
        withGrid
        className="!gap-y-4"
      >
        {/* Kolom 1–8: Label + Angka panggung 104/64px + Kata zona + Penyebab + 2 tombol aksi */}
        <div className="col-span-4 md:col-span-5 lg:col-span-8 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 flex flex-col gap-1.5" aria-live="polite">
              <h1 className="sr-only">
                {whatIfActive
                  ? `${whatIfLeadClause}, energimu jadi ${formatPct(shownResult.energyAtBed)} saat tidur jam ${formatHour(effectiveLog.target_bedtime)}`
                  : `${shortName ? `${shortName}, energimu` : "Energimu"} ${isUrgent ? "tinggal" : "masih"} ${formatPct(baseResult.energyAtBed)} saat tidur jam ${formatHour(effectiveLog.target_bedtime)}`}
              </h1>

              <AnimatePresence mode="popLayout" initial={false}>
                {whatIfActive ? (
                  <motion.div
                    key="stage-head-whatif"
                    initial={reduced ? false : { opacity: 0, filter: "blur(2px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={reduced ? undefined : { opacity: 0, filter: "blur(2px)" }}
                    transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
                    className="flex flex-col gap-1.5"
                  >
                    <p className="text-stage-label text-on-stage-2">
                      {whatIfLeadClause}, energimu saat tidur{" "}
                      {formatHour(effectiveLog.target_bedtime)}
                    </p>
                    <div className="flex items-baseline gap-3 sm:gap-4 flex-wrap">
                      <span
                        className={`text-stage-num ${
                          isCritical ? "text-accent" : "text-on-stage"
                        }`}
                      >
                        <RollingNumber
                          value={String(shownBedPct)}
                          unit="%"
                          zoneKey={shownZoneAtBed}
                        />
                      </span>
                      <span className="text-[19px] font-medium leading-none text-on-stage">
                        {ZONE_LABEL[shownZoneAtBed]}
                      </span>
                    </div>
                    <p className="hidden md:block text-[15px] text-on-stage-2 max-w-[58ch] tabular">
                      {energyDelta >= 0
                        ? `Naik ${energyDelta} poin dari ${formatPct(baseResult.energyAtBed)}.`
                        : `Turun ${Math.abs(energyDelta)} poin dari ${formatPct(baseResult.energyAtBed)}.`}{" "}
                      {sleepDeltaText}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="stage-head-normal"
                    initial={reduced ? false : { opacity: 0, filter: "blur(2px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={reduced ? undefined : { opacity: 0, filter: "blur(2px)" }}
                    transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
                    className="flex flex-col gap-1.5"
                  >
                    <p className="text-stage-label text-on-stage-2">
                      {shortName ? `${shortName}, energimu` : "Energimu"} saat
                      tidur {formatHour(effectiveLog.target_bedtime)}
                    </p>
                    <div className="flex items-baseline gap-3 sm:gap-4 flex-wrap">
                      <span
                        className={`text-stage-num ${
                          isCritical ? "text-accent" : "text-on-stage"
                        }`}
                      >
                        <RollingNumber
                          value={String(shownBedPct)}
                          unit="%"
                          zoneKey={shownZoneAtBed}
                        />
                      </span>
                      <span className="text-[19px] font-medium leading-none text-on-stage">
                        {ZONE_LABEL[shownZoneAtBed]}
                      </span>
                    </div>
                    <p className="hidden md:block text-[15px] text-on-stage-2 max-w-[58ch]">
                      {primaryCause}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Mobile: penyebab penuh tanpa terpotong */}
          <p className="md:hidden text-[15px] text-on-stage-2 leading-[1.45] tabular">
            {whatIfActive
              ? `${energyDelta >= 0 ? `Naik ${energyDelta}` : `Turun ${Math.abs(energyDelta)}`} poin dari ${formatPct(baseResult.energyAtBed)}. ${sleepDeltaText}`
              : primaryCause}
          </p>

          {/* Tombol aksi panggung: Gimana kalau + Pilih skenario berdampingan rapi */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-0.5">
            <Button
              variant="toggle"
              surface="stage"
              active={whatIfActive}
              className="!h-11 !px-4 sm:!h-12 sm:!px-5 text-[14px] sm:text-[15px]"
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
                <Button
                  variant="secondary"
                  surface="stage"
                  className="group !h-11 !px-4 sm:!h-12 sm:!px-5 text-[14px] sm:text-[15px]"
                >
                  <span>Pilih skenario</span>
                  <ChevronDown
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="transition-transform duration-[var(--dur-fast)] group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </Button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={8}
                  className="z-50 w-[min(360px,calc(100vw-32px))] rounded-[16px] bg-surface border border-border shadow-float p-2 flex flex-col gap-1"
                >
                  {scenarioPreviews.map(({ scenario: sc, result: preview }) => (
                    <button
                      key={sc.slug}
                      type="button"
                      onClick={() => handleApplyScenario(sc)}
                      className="text-left px-3 py-2.5 rounded-[12px] hover:bg-bg cursor-pointer flex flex-col gap-2 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[15px] font-medium text-ink">
                          {sc.name}
                        </span>
                        <span className="text-[14px] font-medium text-ink-2 tabular shrink-0">
                          {Math.round(preview.energyAtBed)}%
                        </span>
                      </div>
                      <MiniBattery result={preview} />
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

        {/* Kolom 9–12 (semua layar, SATU tokoh unik di DOM untuk G2 & ViewTransition G7) */}
        <div className="col-span-4 md:col-span-3 lg:col-span-4 flex items-center md:items-end justify-between md:justify-end gap-4 md:gap-5 border-t border-stage-line pt-3 md:border-t-0 md:pt-0">
          <div className="flex flex-col items-start md:items-end gap-1 pb-1 shrink-0">
            <span className="text-[14px] text-on-stage-2 whitespace-nowrap">
              Kesiapan tidur
            </span>
            <span className="text-med-num text-on-stage tabular">
              <RollingNumber
                value={String(Math.round(shownResult.sleepReadiness))}
              />
            </span>
            <button
              type="button"
              onClick={() => setDetailOpen(true)}
              className="btn-text-clean inline-flex items-center gap-1 text-[14px] font-medium text-on-stage-2 hover:text-on-stage cursor-pointer pt-1"
            >
              <span>Lihat detail</span>
              <ChevronRight
                size={15}
                strokeWidth={1.75}
                absoluteStrokeWidth
                className="btn-chevron"
                aria-hidden="true"
              />
            </button>
          </div>

          <ViewTransition name="tokoh" share="morph" default="none">
            <div className="shrink-0">
              <Character
                zone={stageCharacterState.zone}
                fill={shownResult.energyAtBed}
                size={120}
                expression={stageCharacterState.expression}
                followCursor
                breathing
                onStage
              />
            </div>
          </ViewTransition>
        </div>

        {/* Kolom 1–12: Baterai 24 sel penuh + garis waktu seret langsung (K9 & FR-22) */}
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          {!hydratedDays ? (
            <div
              aria-hidden="true"
              className="h-[112px] rounded-[18px] bg-stage-well border-2 border-stage-line"
            />
          ) : (
            <Battery24
              result={baseResult}
              compareResult={compareResult}
              bedTime={effectiveLog.target_bedtime}
              screenOffTime={shownScreenOff}
              currentClock={currentClock}
              lastCaffeineTime={shownCoffeeForTimeline}
              napTime={napTime}
              napMinutes={whatIfActive ? (whatIfSliders.napMinutes ?? 0) : 0}
              tasks={timelineTasks}
              whatIfActive={whatIfActive}
              isDragging={isDraggingSlider}
              variant="stage-full"
              onCoffeeChange={(t) => setWhatIfSliders({ lastCaffeineTime: t })}
              onScreenOffChange={(t) => setWhatIfSliders({ screenOffTime: t })}
              onNapChange={({ time, minutes }) => {
                if (time !== undefined) setNapTime(time);
                setWhatIfSliders({ napMinutes: minutes });
              }}
              onDragStateChange={setDraggingSlider}
              onOpenDetail={() => setDetailOpen(true)}
            />
          )}
        </div>

        {/* E3b B3: kartu "Lakukan sekarang" tepat di bawah baterai */}
        {hydratedDays ? (
          <ActNowCard
            actions={actNowActions}
            caffeineCutoffLabel={
              effectiveLog.caffeine_entries.length > 0
                ? formatHour(baseResult.caffeineCutoff)
                : null
            }
          />
        ) : null}

        {/* Baris ringkas simulasi Gimana kalau + tombol Kembalikan (AnimatePresence nol loncatan) */}
        <AnimatePresence initial={false}>
          {whatIfActive ? (
            <motion.div
              key="whatif-summary-bar"
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
              className="col-span-4 md:col-span-8 lg:col-span-12 overflow-hidden"
            >
              <div className="pt-2 border-t border-stage-line flex flex-wrap items-center justify-between gap-3 text-[14px] text-on-stage-2">
                <p className="tabular">{whatIfSummaryLine}</p>
                <button
                  type="button"
                  onClick={() => {
                    setNapTime(13);
                    resetWhatIfSliders({
                      lastCaffeineTime: originalLastCaffeine ?? undefined,
                      napMinutes: 0,
                      screenOffTime: effectiveLog.screen_off_time,
                    });
                  }}
                  className="btn-text-clean inline-flex items-center gap-1.5 font-medium text-on-stage cursor-pointer"
                >
                  <RotateCcw
                    size={15}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    aria-hidden="true"
                  />
                  <span>Kembalikan</span>
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Stage>
      </ViewTransition>

      <SectionDivider variant="ticks" accentDot />

      {/* Panduan 3 langkah kunjungan pertama (E3b): Ceritakan harimu → lihat baterai → lakukan saran */}
      {hydratedDays && !hasSavedFirstCheckin && !isDemoMode ? (
        <>
          <TodayGuide />
          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="secondary"
              onClick={() => handleApplyScenario(DEFAULT_SCENARIOS[0])}
            >
              Pakai contoh hari
            </Button>
            <p className="text-[15px] text-ink-2">
              Belum mau isi manual. Contoh hari “Begadang &amp; Ngopi Sore”
              mengisi baterai dengan hari yang melelahkan.
            </p>
          </div>
        </>
      ) : null}

      {/* =================================================================
          01. KALIMAT HARI INI (FR-05 & FR-08, lebar penuh 12 kolom)
         ================================================================= */}
      <TodaySentencePanel
        log={effectiveLog}
        showDefaultHint={hydratedDays && !hasSavedFirstCheckin && !isDemoMode}
        onPatch={handleInlinePatch}
        onJournalChange={(text) => setJournal(today, text)}
        onOpenFullSheet={() => setCheckinOpen(true)}
      />

      <SectionDivider variant="wave" />

      {/* =================================================================
          02–04. AREA KERJA TERBELAH 7/5 SEJAJAR (items-stretch, FRONTEND 8.1)
         ================================================================= */}
      <section
        aria-label="Jadwal, saran, dan catatan kopi"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        <div className="lg:col-span-7 flex flex-col">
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
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <InsightPanel
            insight={savedInsight}
            source={aiSource}
            loading={insightLoading}
            rateLimitSeconds={rateLimitSec}
            onAction={handleInsightAction}
            onRefresh={() => void fetchInsight(true)}
          />

          <CaffeineSection
            entries={effectiveLog.caffeine_entries}
            presets={cms.caffeinePresets}
            caffeineAtBed={baseResult.caffeineAtBed}
            caffeineCutoff={baseResult.caffeineCutoff}
            onAdd={(entry) => {
              addCaffeine(today, entry);
              showToast(
                `${entry.name || "Kopi"} jam ${formatHour(entry.time)} ditambahkan.`,
              );
            }}
            onRemove={(idx) => removeCaffeine(today, idx)}
          />
        </div>
      </section>

      <SectionDivider variant="notch" />

      {/* =================================================================
          05. CEK KONDISIMU — Satu panel lebar penuh, 3 segmen dipisah garis 1px
         ================================================================= */}
      <Panel id="cek-kondisi" motif="grid-corner">
        <div className="flex flex-col gap-5">
          <div className="flex items-baseline gap-2.5">
            <span className="mono-slashed text-[14px] text-ink-2">05</span>
            <h2 className="text-section-title text-ink">
              Cek kondisimu{" "}
              <span className="font-normal text-ink-2">di perangkat</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
            <div className="py-4 md:py-1 md:pr-6 first:pt-0 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <ScanFace
                  size={24}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  className="text-ink shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[17px] font-medium text-ink">Scan lelah</p>
                  <p className="text-[15px] text-ink-2 mt-0.5 tabular">
                    {effectiveLog.fatigue_score !== null &&
                    effectiveLog.fatigue_time !== null
                      ? `10 detik · di perangkat · terakhir ${effectiveLog.fatigue_score}`
                      : "10 detik · di perangkat"}
                  </p>
                </div>
              </div>
              <div>
                <Button variant="text" onClick={() => setScanOpen(true)}>
                  Mulai
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="btn-chevron"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </div>

            <div className="py-4 md:py-1 md:px-6 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <AudioLines
                  size={24}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  className="text-ink shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[17px] font-medium text-ink">Cek bising</p>
                  <p className="text-[15px] text-ink-2 mt-0.5 tabular">
                    {effectiveLog.noise_category &&
                    effectiveLog.noise_time !== null
                      ? `5 detik · di perangkat · terakhir: ${effectiveLog.noise_category.toLowerCase()}`
                      : "5 detik · di perangkat"}
                  </p>
                </div>
              </div>
              <div>
                <Button variant="text" onClick={() => setNoiseOpen(true)}>
                  Mulai
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="btn-chevron"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </div>

            <div className="py-4 md:py-1 md:pl-6 last:pb-0 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <Wind
                  size={24}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  className="text-ink shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[17px] font-medium text-ink">
                    Isi ulang energi
                  </p>
                  <p className="text-[15px] text-ink-2 mt-0.5 tabular">
                    30 detik · bonus {recoveryBonusToday} dari {K.R_harian_max}%
                  </p>
                </div>
              </div>
              <div>
                <Link
                  href="/recovery"
                  className="btn-text-clean inline-flex items-center gap-1 min-h-11 text-[15px] font-medium text-ink"
                >
                  <span>Mulai</span>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="btn-chevron"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Panel>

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
