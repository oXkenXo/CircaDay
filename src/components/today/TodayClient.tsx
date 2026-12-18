"use client";

import * as Popover from "@radix-ui/react-popover";
import {
  AudioLines,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  ScanFace,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Battery24, MiniBattery } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import { FatigueScanDialog } from "@/components/sensors/FatigueScanDialog";
import { NoiseCheckDialog } from "@/components/sensors/NoiseCheckDialog";
import { ActNowCard, type ActNowAction } from "@/components/today/ActNowCard";
import { CaffeineSection } from "@/components/today/CaffeineSection";
import { CheckinSheet } from "@/components/today/CheckinSheet";
import { CompactInstrumentBar } from "@/components/today/CompactInstrumentBar";
import { DetailSheet } from "@/components/today/DetailSheet";
import { InsightPanel } from "@/components/today/InsightPanel";
import { TaskListPanel } from "@/components/today/TaskListPanel";
import { TodaySentencePanel } from "@/components/today/TodaySentencePanel";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { SafeViewTransition } from "@/components/ui/SafeViewTransition";
import { Stage } from "@/components/ui/Stage";
import { findActivityEntry } from "@/lib/activityBoost";
import {
  sumFactorTotals,
  toEngineInput,
} from "@/lib/adapters/toEngineInput";
import {
  type AiSource,
  requestAiInsight,
  requestAiSchedule,
} from "@/lib/ai/client";
import {
  DEFAULT_ENERGY_TIPS,
  fallbackInsight,
} from "@/lib/ai/fallback/insight";
import type { AiInsightOutput } from "@/lib/ai/schemas";
import { trackActivity } from "@/lib/activityLog";
import { betraTapQuote, greetingByWibClock } from "@/lib/betraVoice";
import { recommendCaffeinePlan } from "@/lib/caffeinePlan";
import type { CmsScenario } from "@/lib/cms/fallback";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { generateDemoSeed } from "@/lib/demo/seed";
import {
  applyWhatIf,
  rel,
  simulate,
  type Zone,
  zoneOf,
} from "@/lib/engine/engine";
import {
  currentClockWib,
  describeRedZoneOnset,
  formatHour,
  formatNumberId,
  formatPct,
  ZONE_LABEL,
} from "@/lib/format";
import {
  characterMood,
  isSharpDrop,
  isSharpRise,
} from "@/lib/hooks/useCharacterState";
import { useTodaySimulation } from "@/lib/hooks/useTodaySimulation";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import type { TaskRecord } from "@/lib/schemas/task";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { createDefaultDailyLog, useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { useUiStore } from "@/lib/stores/uiStore";
import {
  type OnboardingAnswers,
  OnboardingQuestions,
} from "@/components/today/OnboardingQuestions";
import { OnboardingPreviewBattery } from "@/components/today/OnboardingPreviewBattery";
import { BetraTour } from "@/components/tour/BetraTour";
import { useTourStore } from "@/lib/stores/tourStore";
import { ReminderRow } from "@/components/today/ReminderRow";
import { useLiveEnergy } from "@/lib/hooks/useLiveEnergy";
import {
  type AmbientColumnInput,
  zoneToAmbientZone,
} from "@/lib/ambient";
import { useReminderStore } from "@/lib/stores/reminderStore";

type MobileZone = "kondisimu" | "lakukan";

function stageNowColorClass(zone: Zone): string {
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

export function TodayClient() {
  const router = useRouter();
  const reduced = useReducedMotion();

  const [checkinPreview, setCheckinPreview] =
    useState<Partial<DailyLogRecord> | null>(null);

  const {
    today,
    hydrated: hydratedDays,
    storedLog,
    baseLog,
    effectiveLog,
    todayTasks,
    profile,
    K,
    engineInput,
    result: baseResult,
  } = useTodaySimulation(checkinPreview);

  const hasSavedFirstCheckin = useDayStore((s) => s.hasSavedFirstCheckin);
  const upsertLog = useDayStore((s) => s.upsertLog);
  const clearDateLog = useDayStore((s) => s.clearDateLog);
  const addCaffeine = useDayStore((s) => s.addCaffeine);
  const removeCaffeine = useDayStore((s) => s.removeCaffeine);
  const setJournal = useDayStore((s) => s.setJournal);
  const setAiInsight = useDayStore((s) => s.setAiInsight);

  const addTask = useTaskStore((s) => s.addTask);
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const applyScheduleResult = useTaskStore((s) => s.applyScheduleResult);
  const undoSchedule = useTaskStore((s) => s.undoSchedule);
  const replaceTasksForDate = useTaskStore((s) => s.replaceTasksForDate);
  const canUndoSchedule = useTaskStore(
    (s) => s.previousScheduleSnapshot !== null,
  );
  const deferReasons = useTaskStore((s) => s.deferReasons);
  const scheduleNote = useTaskStore((s) => s.scheduleNote);

  const displayName = useProfileStore((s) => s.displayName);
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

  const [scenarioMenuOpen, setScenarioMenuOpen] = useState(false);
  const [scheduleSource, setScheduleSource] = useState<AiSource | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insightDetailOpen, setInsightDetailOpen] = useState(false);
  const [rateLimitSec, setRateLimitSec] = useState(0);
  const [currentClock, setCurrentClock] = useState<number | null>(null);
  const [napTime, setNapTime] = useState<number>(13);

  // A3: Lacak apakah hari ini memakai preset contoh 1-klik (tampil label "Data contoh" + tombol "Kosongkan")
  const [examplePresetName, setExamplePresetName] = useState<string | null>(
    null,
  );
  // A5: Instrumen ringkas sticky saat panggung keluar layar
  const stageSentinelRef = useRef<HTMLDivElement | null>(null);
  const [stageOutOfView, setStageOutOfView] = useState(false);
  // A5: Tanda "diperbarui" 1,2 detik di Lakukan sekarang saat input berubah
  const [actionsUpdatedCue, setActionsUpdatedCue] = useState(false);
  const actionsCueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A5: Segmen mobile Kondisimu | Lakukan ini + usap horizontal
  const [mobileZoneManual, setMobileZoneManual] = useState<MobileZone | null>(
    null,
  );
  const [mobileSlideDir, setMobileSlideDir] = useState<1 | -1>(1);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  // FR-46: jawaban onboarding sementara (pratinjau baterai langsung terisi)
  const [onboardingAnswers, setOnboardingAnswers] =
    useState<OnboardingAnswers | null>(null);

  const triggerActionsUpdatedCue = useCallback(() => {
    setActionsUpdatedCue(true);
    if (actionsCueTimerRef.current) clearTimeout(actionsCueTimerRef.current);
    actionsCueTimerRef.current = setTimeout(() => {
      setActionsUpdatedCue(false);
    }, 1200);
  }, []);

  useEffect(() => {
    return () => {
      if (actionsCueTimerRef.current) clearTimeout(actionsCueTimerRef.current);
    };
  }, []);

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
    const id = setInterval(
      () => setRateLimitSec((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => clearInterval(id);
  }, [rateLimitSec]);

  // Pantau kapan panggung ENERGIMU keluar layar untuk menampilkan INSTRUMEN RINGKAS (A5)
  useEffect(() => {
    const el = stageSentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const checkScroll = () => {
      const rect = el.getBoundingClientRect();
      setStageOutOfView(rect.bottom <= 160);
    };
    const io = new IntersectionObserver(
      () => checkScroll(),
      { threshold: [0, 0.15, 0.3], rootMargin: "-140px 0px 0px 0px" },
    );
    io.observe(el);
    window.addEventListener("scroll", checkScroll, { passive: true });
    checkScroll();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", checkScroll);
    };
  }, []);

  // FR-46: Kunjungan pertama benar-benar kosong (tanpa data tersimpan, tanpa mode demo, tanpa tugas)
  // — tampil onboarding 3 pertanyaan di dalam panggung, bukan nilai karangan.
  const isFirstVisitEmpty =
    hydratedDays &&
    !hasSavedFirstCheckin &&
    !isDemoMode &&
    !storedLog &&
    todayTasks.length === 0 &&
    !checkinPreview;

  // Bawaan segmen mobile: Kondisimu saat kosong, Lakukan ini saat sudah terisi (FRONTEND 8.1)
  const activeMobileZone: MobileZone =
    mobileZoneManual ?? (isFirstVisitEmpty ? "kondisimu" : "lakukan");

  const switchMobileZone = (next: MobileZone) => {
    if (next === activeMobileZone) return;
    setMobileSlideDir(next === "lakukan" ? 1 : -1);
    setMobileZoneManual(next);
  };

  const timelineTasks = useMemo(
    () =>
      todayTasks
        .filter(
          (t) => !t.is_deferred && !t.is_completed && t.scheduled_hour !== null,
        )
        .map((t) => ({
          hour: t.scheduled_hour,
          load: t.mental_load,
          title: t.title,
        })),
    [todayTasks],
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
    async (bypassCache = false, opts?: { fromJournal?: boolean }) => {
      setInsightLoading(true);
      const awakeRows = baseResult.rows.filter((r) => r.phase === "awake");
      const currentZone =
        awakeRows[awakeRows.length - 1]?.zone ??
        zoneOf(baseResult.energyAtBed, K);

      const allowJournal = useProfileStore.getState().includeJournalInAi;
      const latestJournal = (
        useDayStore.getState().logs[today]?.journal_text ??
        effectiveLog.journal_text ??
        ""
      ).trim();
      const willSendJournal = allowJournal && latestJournal.length > 0;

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
          ...(willSendJournal ? { journalText: latestJournal } : {}),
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
      if (opts?.fromJournal) {
        setInsightDetailOpen(true);
        const scrollToInsight = () => {
          setMobileZoneManual("lakukan");
          requestAnimationFrame(() => {
            document
              .getElementById("saran")
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          });
        };
        showToast(
          res.source === "ai"
            ? "Catatan dikirim. Saran AI diperbarui."
            : "Saran diperbarui lewat mode lokal (AI sedang tidak aktif).",
          { label: "Lihat saran", onClick: scrollToInsight },
        );
      }
      trackActivity({
        event: "action.ai_insight",
        route: "/hari-ini",
        method: res.source === "ai" ? "ai" : "fallback",
      });
    },
    [
      baseResult,
      K,
      effectiveLog,
      profile.targetSleepHours,
      todayTasks,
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

  // A3: Hanya muat saran otomatis SETELAH ada data (tidak pernah saat kunjungan pertama kosong)
  const initialInsightRanRef = useRef(false);
  useEffect(() => {
    if (
      !hydratedDays ||
      isFirstVisitEmpty ||
      initialInsightRanRef.current ||
      savedInsight
    ) {
      return;
    }
    initialInsightRanRef.current = true;
    void fetchInsight(false);
  }, [hydratedDays, isFirstVisitEmpty, savedInsight, fetchInsight]);

  // Simpan optimistis dari Kalimat hari ini + memicu cue "diperbarui" di Lakukan sekarang
  const handleInlinePatch = (patch: Partial<DailyLogRecord>) => {
    // FR-46: mengisi field yang tertanda "belum diisi" menghapus tandanya
    if (
      patch.screen_hours !== undefined ||
      patch.screen_intensity !== undefined ||
      patch.screen_off_time !== undefined ||
      patch.mental_state !== undefined
    ) {
      setOnboardingUnfilled(false);
    }
    const prevRecoveryCount = baseLog.recovery_entries.length;
    const merged: DailyLogRecord = {
      ...baseLog,
      ...patch,
      log_date: today,
      updated_at: new Date().toISOString(),
    };
    const sim = simulate(toEngineInput(merged, todayTasks, profile), K);
    merged.avg_energy = Math.round(sim.avgEnergy);
    merged.sleep_readiness = Math.round(sim.sleepReadiness);
    setExamplePresetName(null);
    upsertLog(merged, true);
    triggerActionsUpdatedCue();

    // Detail mikro: pil +X% melayang dekat Betra saat tidur siang / jalan kaki baru ditambahkan
    if (
      patch.recovery_entries &&
      patch.recovery_entries.length > prevRecoveryCount
    ) {
      const added = patch.recovery_entries[patch.recovery_entries.length - 1];
      if (added && added.boost > 0) {
        triggerBetraBoostCue(added.boost, added.kind);
      }
    }
  };

  const handleSaveCheckin = (patch: Partial<DailyLogRecord>) => {
    handleInlinePatch(patch);
    setCheckinPreview(null);
    trackActivity({ event: "action.checkin_save", route: "/hari-ini" });
    showToast("Kondisi hari ini tersimpan.");
    void fetchInsight(true);
  };

  const handleApplyScenario = (
    scenario: CmsScenario,
    asExamplePreset = false,
  ) => {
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
          c.mg >= 140
            ? "Es kopi susu (gelas sedang)"
            : "Kopi hitam (1 cangkir)",
      })),
      recovery_entries: p.recovery.map((r) => ({
        time: r.time,
        boost: r.boost,
        verified: true,
        kind: "session" as const,
      })),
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
    setExamplePresetName(asExamplePreset ? scenario.name : null);
    initialInsightRanRef.current = false;
    triggerActionsUpdatedCue();
    trackActivity({
      event: asExamplePreset ? "action.onboarding_skip" : "action.scenario_apply",
      route: "/hari-ini",
      code: scenario.slug.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || undefined,
    });

    showToast(`Contoh hari “${scenario.name}” dipakai.`, {
      label: "Batalkan",
      onClick: () => {
        if (prevLog) {
          upsertLog(prevLog, hasSavedFirstCheckin);
        } else {
          clearDateLog(today);
        }
        replaceTasksForDate(today, prevTasks);
        setExamplePresetName(null);
      },
    });
  };

  // A3: Kosongkan contoh hari kembali ke keadaan awal yang bersih
  const handleClearTodayExample = () => {
    if (whatIfActive) {
      toggleWhatIf({});
    }
    clearDateLog(today);
    replaceTasksForDate(today, []);
    setExamplePresetName(null);
    setMobileZoneManual(null);
    initialInsightRanRef.current = false;
    showToast("Data contoh hari ini sudah dikosongkan.");
  };

  // FR-46: Onboarding 30 detik — jawaban langsung dibangun menjadi log hari ini
  // FR-46: Jawaban onboarding tidak mencakup layar/HP off/mental → tampil "belum diisi"
  // sampai pengguna mengisinya (dipicu dari onboarding; hilang setelah nilai diubah).
  const [onboardingUnfilled, setOnboardingUnfilled] = useState(false);

  const handleOnboardingComplete = (answers: OnboardingAnswers) => {
    const sleepHours = Math.min(10, Math.max(3, answers.sleepHours));
    const nowIso = new Date().toISOString();
    const nextLog: DailyLogRecord = {
      ...createDefaultDailyLog(today),
      wake_hour: answers.wakeHour,
      sleep_hours: sleepHours,
      caffeine_entries:
        answers.coffeeHour !== null
          ? [
              {
                time: answers.coffeeHour,
                mg: 95,
                name: "Kopi hitam (1 cangkir)",
              },
            ]
          : [],
      screen_off_time: (answers.wakeHour + 17) % 24,
      target_bedtime: (answers.wakeHour + 17.5) % 24,
      updated_at: nowIso,
    };
    const sim = simulate(toEngineInput(nextLog, [], profile), K);
    nextLog.avg_energy = Math.round(sim.avgEnergy);
    nextLog.sleep_readiness = Math.round(sim.sleepReadiness);
    upsertLog(nextLog, true);
    setExamplePresetName(null);
    setOnboardingUnfilled(true);
    triggerActionsUpdatedCue();
    trackActivity({ event: "action.onboarding_complete", route: "/hari-ini" });
    showToast(
      "Baterai dihitung dari jawabanmu. Ubah kapan saja di kalimat hari ini.",
    );
  };

  // Field yang belum diisi: netral (layar 6 jam sedang, mental biasa) diisi mesin & disebut di Lihat detail
  const unfilledFields: ("screen" | "screenOff" | "mental")[] =
    onboardingUnfilled ? ["screen", "screenOff", "mental"] : [];

  // FR-46: Lewati → contoh hari 1-klik (pita "Data contoh" otomatis dari asExamplePreset)
  const handleOnboardingSkip = () => {
    handleApplyScenario(DEFAULT_SCENARIOS[0], true);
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

  const scrollToStage = () => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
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
        scrollToStage();
        break;
      case "screen_off":
        openWhatIfWith({
          screenOffTime: (effectiveLog.target_bedtime + 23) % 24,
        });
        scrollToStage();
        break;
      case "nap":
        openWhatIfWith({ napMinutes: 20 });
        scrollToStage();
        break;
      case "reschedule":
        document
          .getElementById("jadwal")
          ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
        break;
    }
  };

  const energyDelta = Math.round(
    shownResult.energyAtBed - baseResult.energyAtBed,
  );
  const sleepDeltaText = `Siap tidur nyenyak ${Math.round(baseResult.sleepReadiness)} → ${Math.round(shownResult.sleepReadiness)}/100.`;
  const sleepDebtHours = Math.max(
    0,
    Number((profile.targetSleepHours - effectiveLog.sleep_hours).toFixed(1)),
  );
  const isUrgent = shownZoneAtBed === "Kritis" || shownZoneAtBed === "Rendah";

  const whatIfLeadClause = useMemo(() => {
    if (whatIfSliders.lastCaffeineTime === null)
      return "Kalau tanpa kopi terakhir";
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

  const redZoneInfo = useMemo(
    () =>
      describeRedZoneOnset(shownResult, effectiveLog.target_bedtime, K),
    [shownResult, effectiveLog.target_bedtime, K],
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

  // FR-48: energi "sekarang" interpolated per menit (aktif hanya saat hari sudah terisi)
  const live = useLiveEnergy(baseResult, !isFirstVisitEmpty && hydratedDays, K);
  const liveClock = live.clock ?? currentClock;

  // FR-48: document.title memuat persen sekarang dengan keterangan waktu
  useEffect(() => {
    if (isFirstVisitEmpty || !hydratedDays || live.zone === null) return;
    document.title = `${Math.round(live.nowPct)}% sekarang · Hari ini — CircaDay`;
    return () => {
      document.title = "Hari ini — CircaDay";
    };
  }, [live.nowPct, live.zone, isFirstVisitEmpty, hydratedDays]);

  // FR-36: target jadwal pengingat dari hasil mesin
  const reminderTargets = useMemo(
    () => ({
      caffeineCutoff:
        effectiveLog.caffeine_entries.length > 0
          ? baseResult.caffeineCutoff
          : null,
      criticalHour:
        baseResult.rows.find(
          (r) => r.phase === "awake" && (r.zone === "Kritis" || r.zone === "Rendah"),
        )?.clock ?? null,
      screenOffTime: effectiveLog.screen_off_time,
    }),
    [effectiveLog.caffeine_entries.length, baseResult, effectiveLog.screen_off_time],
  );

  // A5: Tindakan teratas "Lakukan sekarang" dengan pratinjau efek NYATA dari simulate(applyWhatIf(...))
  const actNowActions = useMemo<ActNowAction[]>(() => {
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

    // Hitung pratinjau efek asli dari mesin
    const simCoffee = simulate(
      applyWhatIf(
        engineInput,
        { lastCaffeineTime: Math.min(13, Math.floor(baseResult.caffeineCutoff)) },
        K,
      ),
      K,
    );
    const coffeeGain = Math.max(
      0,
      Math.round(simCoffee.energyAtBed - baseResult.energyAtBed),
    );
    const simScreen = simulate(
      applyWhatIf(
        engineInput,
        { screenOffTime: (effectiveLog.target_bedtime + 23) % 24 },
        K,
      ),
      K,
    );
    const screenGain = Math.max(
      0,
      Math.round(simScreen.sleepReadiness - baseResult.sleepReadiness),
    );
    const simNap = simulate(applyWhatIf(engineInput, { napMinutes: 20 }, K), K);
    const napGain = Math.max(
      0,
      Math.round(simNap.energyAtBed - baseResult.energyAtBed),
    );

    const buildItem = (kind: AiInsightOutput["suggestedAction"]): ActNowAction => {
      switch (kind) {
        case "caffeine_cutoff":
          return {
            key: "act-caffeine",
            kind,
            label: `Geser kopi terakhir ke ${formatHour(Math.min(13, Math.floor(baseResult.caffeineCutoff)))}`,
            effectPreview:
              coffeeGain > 0 ? `+${coffeeGain} poin` : "Tidur lebih siap",
            href: "/hari-ini",
            onWhatIf: () => handleInsightAction("caffeine_cutoff"),
          };
        case "screen_off":
          return {
            key: "act-screen",
            kind,
            label: `Lepas layar jam ${formatHour((effectiveLog.target_bedtime + 23) % 24)}`,
            effectPreview:
              screenGain > 0 ? `+${screenGain} tidur` : "Jaga ritme",
            href: "/hari-ini",
            onWhatIf: () => handleInsightAction("screen_off"),
          };
        case "nap":
          return {
            key: "act-nap",
            kind,
            label: "Coba tidur siang 20 menit",
            effectPreview: napGain > 0 ? `+${napGain} poin` : "Tahan sore",
            href: "/hari-ini",
            onWhatIf: () => handleInsightAction("nap"),
          };
        case "reschedule":
          return {
            key: "act-reschedule",
            kind,
            label: "Susun ulang jadwal tugas",
            effectPreview: "Cari jam segar",
            href: "/hari-ini#jadwal",
          };
        case "recovery":
        default: {
          const boosts = cms.recoveryProtocols
            .filter((p) => p.is_active !== false)
            .map((p) => p.energy_boost)
            .filter((v) => v > 0);
          const minB = boosts.length > 0 ? Math.min(...boosts) : 2;
          const maxB = boosts.length > 0 ? Math.max(...boosts) : 3;
          const rangeLabel = minB === maxB ? `+${maxB}%` : `+${minB}–${maxB}%`;
          return {
            key: "act-recovery",
            kind: "recovery",
            label: "Sesi pemulihan 30 detik",
            effectPreview:
              recoveryBonusToday < K.R_harian_max ? rangeLabel : "Bonus penuh",
            meta: `${recoveryBonusToday}/${K.R_harian_max}%`,
            href: "/recovery",
          };
        }
      }
    };

    const primary = effectiveInsight.suggestedAction;
    const list: ActNowAction[] = [buildItem(primary)];

    if (primary !== "caffeine_cutoff" && effectiveLog.caffeine_entries.length > 0) {
      list.push(buildItem("caffeine_cutoff"));
    }
    if (sleepDebtHours >= 1 && list.length < 3) {
      list.push({
        key: "act-sleep-debt",
        kind: "nap",
        label: `Bayar utang tidur ${formatNumberId(sleepDebtHours)} jam`,
        effectPreview: "Tidur lebih awal",
        href: "/hari-ini",
        onWhatIf: () => setCheckinOpen(true),
      });
    }
    if (primary !== "recovery" && list.length < 3) {
      list.push(buildItem("recovery"));
    }
    if (primary !== "reschedule" && todayTasks.length > 0 && list.length < 3) {
      list.push(buildItem("reschedule"));
    }
    if (primary !== "screen_off" && list.length < 3) {
      list.push(buildItem("screen_off"));
    }

    return list.slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    savedInsight,
    baseResult,
    K,
    effectiveLog,
    profile,
    todayTasks,
    cms.energyTips,
    cms.recoveryProtocols,
    engineInput,
    recoveryBonusToday,
  ]);

  // G2: Ekspresi tokoh baterai bereaksi live terhadap energi, delta tajam, what-if, dan AI
  const [transientMood, setTransientMood] = useState<
    "shocked" | "relieved" | null
  >(null);
  const [betraBubble, setBetraBubble] = useState<string | null>(null);
  const [floatingBoost, setFloatingBoost] = useState<{
    id: number;
    amount: number;
  } | null>(null);
  const betraTapCountRef = useRef(0);
  const betraBubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const floatingBoostTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const showBetraBubble = useCallback((text: string, durationMs = 3400) => {
    setBetraBubble(text);
    if (betraBubbleTimerRef.current) clearTimeout(betraBubbleTimerRef.current);
    betraBubbleTimerRef.current = setTimeout(() => {
      setBetraBubble(null);
    }, durationMs);
  }, []);

  const triggerBetraBoostCue = useCallback(
    (boost: number, kind?: string) => {
      setFloatingBoost({ id: Date.now(), amount: boost });
      if (floatingBoostTimerRef.current) {
        clearTimeout(floatingBoostTimerRef.current);
      }
      floatingBoostTimerRef.current = setTimeout(() => {
        setFloatingBoost(null);
      }, 1150);
      showBetraBubble(
        kind === "nap"
          ? "Tidur siang singkat bantu meredam lelah sore."
          : kind === "walk"
            ? "Gerak sebentar bikin aliran tenaga ikut naik."
            : "Tambahan energi sudah masuk ke kurva hari ini.",
        3000,
      );
    },
    [showBetraBubble],
  );

  useEffect(() => {
    return () => {
      if (betraBubbleTimerRef.current) clearTimeout(betraBubbleTimerRef.current);
      if (floatingBoostTimerRef.current) {
        clearTimeout(floatingBoostTimerRef.current);
      }
    };
  }, []);

  const handleTapBetra = useCallback(() => {
    const activeZone = live.zone ?? shownZoneAtBed;
    const quote = betraTapQuote(activeZone, betraTapCountRef.current);
    betraTapCountRef.current += 1;
    showBetraBubble(quote, 3400);
  }, [live.zone, shownZoneAtBed, showBetraBubble]);

  const prevWhatIfGoodRef = useRef(false);
  useEffect(() => {
    const isBigGain = whatIfActive && energyDelta >= 5;
    if (isBigGain && !prevWhatIfGoodRef.current) {
      const t = setTimeout(
        () => showBetraBubble("Nah, malamnya jauh lebih lega.", 2800),
        0,
      );
      prevWhatIfGoodRef.current = true;
      return () => clearTimeout(t);
    }
    if (!isBigGain) {
      prevWhatIfGoodRef.current = false;
    }
  }, [whatIfActive, energyDelta, showBetraBubble]);
  const prevEnergyRef = useRef<number | null>(null);
  useEffect(() => {
    if (isFirstVisitEmpty) return;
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
  }, [shownResult.energyAtBed, isFirstVisitEmpty]);

  const stageCharacterState = isFirstVisitEmpty
    ? { zone: "Stabil" as const, expression: "Cukup" as const }
    : characterMood({
        energy: shownResult.energyAtBed,
        mood: insightLoading
          ? { kind: "thinking" }
          : transientMood
            ? { kind: transientMood }
            : whatIfActive && energyDelta > 0
              ? { kind: "relieved" }
              : undefined,
      });

  const handleToggleWhatIfAction = () => {
    if (!whatIfActive) {
      trackActivity({ event: "action.whatif_toggle", route: "/hari-ini" });
    }
    toggleWhatIf({
      lastCaffeineTime:
        originalLastCaffeine !== null
          ? Math.min(13, originalLastCaffeine)
          : undefined,
      napMinutes: 0,
      screenOffTime: effectiveLog.screen_off_time,
    });
  };

  const loggedNap = useMemo(
    () => findActivityEntry(effectiveLog.recovery_entries, "nap"),
    [effectiveLog.recovery_entries],
  );

  // Lapisan Bit (DESIGN 4.10): satu sumber zona energi SEKARANG + pemetaan data untuk 4 kartu
  const ambientZone = zoneToAmbientZone(
    live.zone,
    zoneToAmbientZone(shownZoneAtBed, "segar"),
  );
  const reminderSettings = useReminderStore((s) => s.reminders);
  const breakfastHour = useReminderStore((s) => s.breakfastHour);
  const lunchHour = useReminderStore((s) => s.lunchHour);
  const dinnerHour = useReminderStore((s) => s.dinnerHour);

  const sentenceAmbientData = useMemo<AmbientColumnInput>(
    () => ({
      kind: "progress",
      wakeHour: effectiveLog.wake_hour,
      bedTime: effectiveLog.target_bedtime,
      nowClock: liveClock ?? currentClock ?? effectiveLog.wake_hour,
      columns: 24,
    }),
    [effectiveLog.wake_hour, effectiveLog.target_bedtime, liveClock, currentClock],
  );

  const caffeineAmbientData = useMemo<AmbientColumnInput>(
    () => ({
      kind: "decay",
      entries: effectiveLog.caffeine_entries,
      wakeHour: effectiveLog.wake_hour,
      bedTime: effectiveLog.target_bedtime,
      nowClock: liveClock ?? currentClock ?? effectiveLog.wake_hour,
      halfLifeEff: baseResult.halfLifeEff,
      columns: 12,
    }),
    [
      effectiveLog.caffeine_entries,
      effectiveLog.wake_hour,
      effectiveLog.target_bedtime,
      liveClock,
      currentClock,
      baseResult.halfLifeEff,
    ],
  );

  const taskAmbientData = useMemo<AmbientColumnInput>(
    () => ({
      kind: "ticks",
      wakeHour: effectiveLog.wake_hour,
      bedTime: effectiveLog.target_bedtime,
      columns: 24,
      ticks: todayTasks
        .filter((t) => !t.is_completed && !t.is_deferred && t.scheduled_hour !== null)
        .map((t) => ({
          clock: t.scheduled_hour as number,
          weight: t.mental_load === "heavy" ? 1 : t.mental_load === "medium" ? 0.62 : 0.42,
          heavy: t.mental_load === "heavy",
        })),
    }),
    [effectiveLog.wake_hour, effectiveLog.target_bedtime, todayTasks],
  );

  const reminderAmbientData = useMemo<AmbientColumnInput>(() => {
    const ticks: { clock: number; weight?: number; heavy?: boolean }[] = [];
    if (reminderSettings.coffee && reminderTargets.caffeineCutoff !== null) {
      ticks.push({ clock: reminderTargets.caffeineCutoff, weight: 0.85, heavy: true });
    }
    if (reminderSettings.critical && reminderTargets.criticalHour !== null) {
      ticks.push({
        clock: (reminderTargets.criticalHour - 0.5 + 24) % 24,
        weight: 0.9,
        heavy: true,
      });
    }
    if (reminderSettings.screenOff) {
      ticks.push({ clock: reminderTargets.screenOffTime, weight: 0.75 });
    }
    if (reminderSettings.breakfast) {
      ticks.push({ clock: breakfastHour, weight: 0.65 });
    }
    if (reminderSettings.lunch) {
      ticks.push({ clock: lunchHour, weight: 0.7 });
    }
    if (reminderSettings.dinner) {
      ticks.push({ clock: dinnerHour, weight: 0.65 });
    }
    if (reminderSettings.taskStart) {
      for (const t of todayTasks) {
        if (!t.is_completed && !t.is_deferred && t.mental_load === "heavy" && t.scheduled_hour !== null) {
          ticks.push({ clock: t.scheduled_hour, weight: 0.85, heavy: true });
        }
      }
    }
    if (reminderSettings.nap) {
      const lowBefore4pm = baseResult.rows.find(
        (r) =>
          r.phase === "awake" &&
          (r.zone === "Rendah" || r.zone === "Kritis") &&
          r.clock < 16,
      );
      if (lowBefore4pm) {
        ticks.push({ clock: Math.max(0, lowBefore4pm.clock - 0.5), weight: 0.75 });
      }
    }
    return {
      kind: "ticks",
      wakeHour: effectiveLog.wake_hour,
      bedTime: effectiveLog.target_bedtime,
      columns: 24,
      ticks,
    };
  }, [
    reminderSettings,
    reminderTargets,
    breakfastHour,
    lunchHour,
    dinnerHour,
    todayTasks,
    baseResult.rows,
    effectiveLog.wake_hour,
    effectiveLog.target_bedtime,
  ]);

  // Konten ZONA KONDISIMU: setiap judul menjadi satu kartu Panel terpisah
  const kondisimuZoneContent = (
    <div id="kondisimu" className="flex flex-col gap-4">
      <h2 className="text-section-title !text-[20px] text-ink px-0.5">
        Kondisimu{" "}
        <span className="font-normal text-ink-2">yang mengubah baterai</span>
      </h2>

      <Panel
        ambient="progress"
        ambientZone={ambientZone}
        ambientData={sentenceAmbientData}
        ambientSeed="kalimat-hari-ini"
        className="!p-5 !pb-7"
      >
        <TodaySentencePanel
          log={effectiveLog}
          showDefaultHint={false}
          embedded
          K={K}
          unfilledFields={unfilledFields}
          onPatch={handleInlinePatch}
          onJournalChange={(text) => setJournal(today, text)}
          includeJournalInAi={includeJournalInAi}
          sendingJournalToAi={insightLoading}
          rateLimitSeconds={rateLimitSec}
          onSendJournalToAi={() => void fetchInsight(true, { fromJournal: true })}
          onOpenFullSheet={() => setCheckinOpen(true)}
        />
      </Panel>

      <Panel
        ambient="decay"
        ambientZone={ambientZone}
        ambientData={caffeineAmbientData}
        ambientSeed="kopi-hari-ini"
        className="!p-5"
      >
        <CaffeineSection
          entries={effectiveLog.caffeine_entries}
          presets={cms.caffeinePresets}
          caffeineAtBed={baseResult.caffeineAtBed}
          caffeineCutoff={baseResult.caffeineCutoff}
          embedded
          plan={isFirstVisitEmpty ? undefined : caffeinePlan}
          onAdd={(entry) => {
            setExamplePresetName(null);
            addCaffeine(today, entry);
            triggerActionsUpdatedCue();
            trackActivity({ event: "action.caffeine_add", route: "/hari-ini" });
            showToast(
              `${entry.name || "Kopi"} jam ${formatHour(entry.time)} ditambahkan.`,
            );
          }}
          onRemove={(idx) => {
            removeCaffeine(today, idx);
            triggerActionsUpdatedCue();
          }}
        />
      </Panel>

      {/* Cek kondisimu: 2 baris bergaris (Scan wajah & postur + Cek bising) */}
      <Panel
        id="cek-kondisi"
        ambient="idle"
        ambientZone={ambientZone}
        ambientSeed="cek-kondisi"
        className="!p-5 flex flex-col gap-3"
      >
        <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">
          Cek kondisimu
        </h3>

        <div className="divide-y divide-border border-t border-border">
          <div className="py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <ScanFace
                size={22}
                strokeWidth={1.75}
                absoluteStrokeWidth
                className="text-ink shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[16px] font-medium text-ink">
                  Scan wajah &amp; postur
                </p>
                <p className="text-[14px] text-ink-2 tabular">
                  {effectiveLog.fatigue_score !== null &&
                  effectiveLog.fatigue_time !== null
                    ? `10 detik · lelah ${effectiveLog.fatigue_score}`
                    : "10 detik"}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => setScanOpen(true)}
              className="!h-10 !px-3.5 text-[14px] shrink-0"
            >
              Mulai scan
            </Button>
          </div>

          <div className="pt-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <AudioLines
                size={22}
                strokeWidth={1.75}
                absoluteStrokeWidth
                className="text-ink shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[16px] font-medium text-ink">
                  Cek bising
                </p>
                <p className="text-[14px] text-ink-2 tabular">
                  {effectiveLog.noise_category &&
                  effectiveLog.noise_time !== null
                    ? `5 detik · ${effectiveLog.noise_category.toLowerCase()}`
                    : "5 detik"}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => setNoiseOpen(true)}
              className="!h-10 !px-3.5 text-[14px] shrink-0"
            >
              Mulai cek
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );

  // Konten ZONA LAKUKAN INI: setiap judul menjadi satu kartu Panel terpisah
  const lakukanIniZoneContent = (
    <div id="lakukan-ini" className="flex flex-col gap-4">
      <h2 className="text-section-title !text-[20px] text-ink px-0.5">
        Lakukan ini{" "}
        <span className="font-normal text-ink-2">saran dari bateraimu</span>
      </h2>

      <AnimatePresence mode="wait" initial={false}>
        {isFirstVisitEmpty ? (
          <motion.div
            key="lakukan-empty"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.2, ease: EASE_OUT }
            }
          >
            <Panel className="!p-5 sm:!p-6">
              <p className="text-[16px] text-ink-2 max-w-[46ch] leading-[1.6]">
                Isi kondisimu dulu, sarannya muncul di sini.
              </p>
            </Panel>
          </motion.div>
        ) : (
          <motion.div
            key="lakukan-filled"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.22, ease: EASE_OUT }
            }
            className="flex flex-col gap-4"
          >
            <Panel
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="lakukan-sekarang"
              className="!p-5"
            >
              <ActNowCard
                actions={actNowActions}
                caffeineCutoffLabel={
                  effectiveLog.caffeine_entries.length > 0
                    ? formatHour(baseResult.caffeineCutoff)
                    : null
                }
                recentlyUpdated={actionsUpdatedCue}
              />
            </Panel>

            <Panel
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="saran-untukmu"
              className="!p-5"
            >
              <InsightPanel
                insight={savedInsight}
                source={aiSource}
                loading={insightLoading}
                rateLimitSeconds={rateLimitSec}
                embedded
                detailOpen={insightDetailOpen}
                onDetailOpenChange={setInsightDetailOpen}
                onAction={handleInsightAction}
                onRefresh={() => void fetchInsight(true)}
              />
            </Panel>

            <Panel
              ambient="ticks"
              ambientZone={ambientZone}
              ambientData={taskAmbientData}
              ambientSeed="jadwal-tugas"
              className="!p-5"
            >
              <TaskListPanel
                date={today}
                tasks={todayTasks}
                result={shownResult}
                currentClock={currentClock}
                deferReasons={deferReasons}
                scheduleNote={scheduleNote}
                canUndo={canUndoSchedule}
                scheduleSource={scheduleSource}
                scheduling={scheduling}
                rateLimitSeconds={rateLimitSec}
                embedded
                onAdd={(input) => {
                  setExamplePresetName(null);
                  addTask(input);
                  triggerActionsUpdatedCue();
                }}
                onToggle={toggleComplete}
                onDelete={(id) => {
                  deleteTask(id);
                  triggerActionsUpdatedCue();
                }}
                onAutoSchedule={handleAutoSchedule}
                onUndoSchedule={undoSchedule}
              />
            </Panel>

            {/* FR-36: Pengingat (satu store dengan /settings) */}
            <Panel
              ambient="ticks"
              ambientZone={ambientZone}
              ambientData={reminderAmbientData}
              ambientSeed="pengingat-hari-ini"
              className="!p-5"
            >
              <ReminderRow
                targets={reminderTargets}
                result={baseResult}
                tasks={todayTasks}
                wakeHour={effectiveLog.wake_hour}
                bedTime={effectiveLog.target_bedtime}
                chronotype={profile.chronotype}
                K={K}
              />
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  // Tur Betra: otomatis 1× untuk pengunjung pertama kali (selama belum pernah selesai/dilewati).
  const tourSeen = useTourStore((s) => s.seen);
  const tourPending = useTourStore((s) => s.pending);
  const startTour = useTourStore((s) => s.start);
  useEffect(() => {
    if (!hydratedDays || isFirstVisitEmpty || (tourSeen && !tourPending)) return;
    const t = setTimeout(startTour, 1200);
    return () => clearTimeout(t);
  }, [hydratedDays, isFirstVisitEmpty, tourSeen, tourPending, startTour]);

  return (
    <>
      <BetraTour />

      {/* INSTRUMEN RINGKAS sticky 64px saat panggung keluar viewport (A5, TANPA tokoh) */}
      <CompactInstrumentBar
        visible={!isFirstVisitEmpty && stageOutOfView}
        result={shownResult}
        bedZone={shownZoneAtBed}
        nowPct={live.zone !== null ? live.nowPct : null}
        nowZone={live.zone}
        whatIfActive={whatIfActive}
        onToggleWhatIf={() => {
          handleToggleWhatIfAction();
          scrollToStage();
        }}
        onScrollToStage={scrollToStage}
      />

      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-4 lg:pt-6 pb-16 flex flex-col gap-8 lg:gap-10">
        {/* Subjudul kepala halaman A6 (bukan teks mengambang) */}
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[15px] text-ink-2 max-w-[64ch]">
            Isi kondisimu, lihat baterai energi 24 jam, lalu ambil langkah yang
            paling berdampak.
          </p>
          {!isFirstVisitEmpty ? (
            <div className="hidden lg:flex items-center gap-4 text-[14px] text-ink-2">
              <button
                type="button"
                onClick={() => setScanOpen(true)}
                className="inline-flex items-center gap-1.5 text-ink hover:underline underline-offset-4 cursor-pointer"
              >
                <ScanFace size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                <span>Scan wajah &amp; postur (10 detik)</span>
              </button>
              <span aria-hidden="true" className="text-border">·</span>
              <button
                type="button"
                onClick={() => setNoiseOpen(true)}
                className="inline-flex items-center gap-1.5 text-ink hover:underline underline-offset-4 cursor-pointer"
              >
                <AudioLines size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                <span>Cek bising (5 detik)</span>
              </button>
            </div>
          ) : null}
        </header>

        {/* =================================================================
            ZONA 1 — ENERGIMU: PANGGUNG INSTRUMEN 12 KOLOM (A3 kosong ↔ terisi)
           ================================================================= */}
        <div id="panggung-energi" ref={stageSentinelRef}>
          <SafeViewTransition name="panggung" share="morph" default="none">
            <Stage
              ariaLabel="Panggung baterai energi hari ini"
              withGrid
              className="!gap-y-4 min-h-[520px] sm:min-h-[420px]"
            >
              {!hydratedDays ? (
                /* §2.2 #3: Skeleton 24 sel redup selama hidrasi agar panggung tidak pernah kosong atau berkedip angka bawaan */
                <>
                  <div className="col-span-4 md:col-span-5 lg:col-span-8 flex flex-col gap-3">
                    <div className="h-4 w-48 rounded-[4px] bg-stage-line/60" />
                    <div className="h-16 md:h-24 w-44 rounded-[4px] bg-stage-line/50" />
                    <div className="h-4 w-72 max-w-full rounded-[4px] bg-stage-line/40" />
                  </div>
                  <div className="hidden md:flex md:col-span-3 lg:col-span-4 items-end justify-end">
                    <div className="h-28 w-20 rounded-[16px] bg-stage-line/40" />
                  </div>
                  <div className="col-span-4 md:col-span-8 lg:col-span-12">
                    <div
                      aria-hidden="true"
                      className="h-[80px] md:h-[112px] rounded-[18px] bg-stage-well border-2 border-stage-line p-2 flex items-center gap-[3px]"
                    >
                      {Array.from({ length: 24 }, (_, idx) => (
                        <span
                          key={idx}
                          className="flex-1 h-full rounded-[6px] bg-stage-line/35"
                        />
                      ))}
                    </div>
                  </div>
                </>
              ) : isFirstVisitEmpty ? (
                /* FR-46 ONBOARDING: baterai kosong bergaris putus-putus + panel 3 pertanyaan di dalam panggung */
                <>
                  <div className="col-span-4 md:col-span-8 lg:col-span-12 flex items-start justify-between gap-4 sm:gap-6 min-w-0">
                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <p className="text-stage-label text-on-stage-2">
                        Hari ini belum diisi
                      </p>
                      <h1 className="font-display font-bold text-[clamp(1.65rem,1.2rem+1.6vw,2.5rem)] leading-[1.12] tracking-[-0.025em] text-on-stage text-balance">
                        Tiga pertanyaan,{" "}
                        <span className="font-normal text-on-stage-2">
                          bateraimu jadi
                        </span>
                      </h1>
                      <p className="text-[15px] sm:text-[16px] text-on-stage-2 max-w-[54ch] leading-[1.55]">
                        Setiap jawabanmu langsung mengisi sel baterai — tidak
                        ada angka karangan di sini.
                      </p>
                    </div>

                    <SafeViewTransition name="tokoh" share="morph" default="none">
                      <div className="shrink-0">
                        <Character
                          zone="Stabil"
                          expression="Malu"
                          fill={8}
                          size={96}
                          followCursor
                          onStage
                        />
                      </div>
                    </SafeViewTransition>
                  </div>

                  {/* Panel pertanyaan (di dalam panggung, bukan modal) + baterai kosong yang ikut terisi per jawaban */}
                  <div className="col-span-4 md:col-span-8 lg:col-span-12 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start">
                    <div className="md:col-span-7 lg:col-span-7 min-w-0 rounded-[4px] bg-stage-well border border-stage-line p-4 sm:p-5">
                      <OnboardingQuestions
                        onComplete={handleOnboardingComplete}
                        onSkip={handleOnboardingSkip}
                        onAnswersChange={setOnboardingAnswers}
                      />
                    </div>

                    {/* Pratinjau baterai dari jawaban sementara — sel menyala dari jam bangun */}
                    <div className="md:col-span-5 lg:col-span-5 min-w-0 flex flex-col gap-2">
                      <span className="text-[14px] text-on-stage-2">
                        Baterai dari jawabanmu
                      </span>
                      <OnboardingPreviewBattery answers={onboardingAnswers} />
                    </div>
                  </div>
                </>
              ) : (
                /* KEADAAN TERISI: Angka panggung + Tokoh reaktif + Baterai 24 sel + Garis waktu */
                <>
                  {/* Label Data contoh + tombol Kosongkan saat memakai contoh hari 1-klik (A3) */}
                  {examplePresetName && !isDemoMode ? (
                    <div className="col-span-4 md:col-span-8 lg:col-span-12 pb-3 border-b border-stage-line flex flex-wrap items-center justify-between gap-2 text-[14px]">
                      <span className="text-on-stage-2">
                        <strong className="font-medium text-on-stage">
                          Data contoh
                        </strong>{" "}
                        · {examplePresetName}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearTodayExample}
                        className="btn-text-clean text-[14px] font-medium text-on-stage hover:text-stage-segar cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    </div>
                  ) : null}

                  {/* Kolom 1–8: Label + Angka panggung + Kata zona + Penyebab + 2 tombol aksi */}
                  <div className="col-span-4 md:col-span-5 lg:col-span-8 flex flex-col justify-between gap-3 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        data-tour="angka"
                        className="min-w-0 flex-1 flex flex-col gap-2.5"
                        aria-live="polite"
                      >
                        <h1 className="sr-only">
                          {whatIfActive
                            ? `${whatIfLeadClause}, perkiraan energi saat tidur jam ${formatHour(effectiveLog.target_bedtime)} jadi ${formatPct(shownResult.energyAtBed)}. ${live.zone !== null ? `Energimu sekarang ${formatPct(live.nowPct)}. ` : ""}${redZoneInfo.sentence}`
                            : `${live.zone !== null ? `Energimu sekarang ${formatPct(live.nowPct)}. ` : ""}${shortName ? `${shortName}, perkiraan energi` : "Perkiraan energi"} saat tidur jam ${formatHour(effectiveLog.target_bedtime)} ${isUrgent ? "tinggal" : "masih"} ${formatPct(baseResult.energyAtBed)}. ${redZoneInfo.sentence}`}
                        </h1>

                        {(() => {
                          const isAwakeNow =
                            live.zone !== null &&
                            liveClock !== null &&
                            rel(liveClock, effectiveLog.wake_hour) <
                              baseResult.awakeHours;
                          const showNowAsPrimary = !whatIfActive && isAwakeNow;

                          const wibGreeting = greetingByWibClock(liveClock);
                          const primaryTitle = whatIfActive
                            ? whatIfLeadClause
                            : showNowAsPrimary
                              ? wibGreeting
                                ? shortName
                                  ? `${wibGreeting}, ${shortName} · energimu sekarang`
                                  : `${wibGreeting} · energimu sekarang`
                                : shortName
                                  ? `${shortName}, energimu sekarang`
                                  : "Energimu sekarang"
                              : wibGreeting
                                ? shortName
                                  ? `${wibGreeting}, ${shortName} · perkiraan saat tidur`
                                  : `${wibGreeting} · perkiraan saat tidur`
                                : shortName
                                  ? `${shortName}, perkiraan saat tidur`
                                  : "Perkiraan saat tidur";
                          const primaryMeta = showNowAsPrimary
                            ? liveClock !== null
                              ? `Sekarang · ${formatHour(liveClock)}`
                              : "Sekarang"
                            : `Saat tidur nanti · ${formatHour(effectiveLog.target_bedtime)}`;
                          const primaryPct = showNowAsPrimary
                            ? Math.round(live.nowPct)
                            : shownBedPct;
                          const primaryZone: Zone = showNowAsPrimary
                            ? live.zone ?? shownZoneAtBed
                            : shownZoneAtBed;
                          const primaryColorCls = showNowAsPrimary
                            ? stageNowColorClass(primaryZone)
                            : primaryZone === "Kritis"
                              ? "text-accent"
                              : "text-on-stage";

                          const secondaryLabel = showNowAsPrimary
                            ? `Saat tidur nanti · ${formatHour(effectiveLog.target_bedtime)}`
                            : liveClock !== null
                              ? `Sekarang · ${formatHour(liveClock)}`
                              : "Sekarang";
                          const secondaryPct = showNowAsPrimary
                            ? shownBedPct
                            : live.zone !== null
                              ? Math.round(live.nowPct)
                              : null;
                          const secondaryZone: Zone | null = showNowAsPrimary
                            ? shownZoneAtBed
                            : live.zone;
                          const secondaryColorCls =
                            secondaryZone === "Kritis"
                              ? "text-accent"
                              : secondaryZone !== null && !showNowAsPrimary
                                ? stageNowColorClass(secondaryZone)
                                : "text-on-stage";

                          return (
                            <AnimatePresence mode="popLayout" initial={false}>
                              <motion.div
                                key={
                                  whatIfActive
                                    ? "stage-head-whatif"
                                    : showNowAsPrimary
                                      ? "stage-head-now"
                                      : "stage-head-bed"
                                }
                                initial={
                                  reduced
                                    ? false
                                    : { opacity: 0, filter: "blur(2px)" }
                                }
                                animate={{ opacity: 1, filter: "blur(0px)" }}
                                exit={
                                  reduced
                                    ? undefined
                                    : { opacity: 0, filter: "blur(2px)" }
                                }
                                transition={
                                  reduced
                                    ? { duration: 0.01 }
                                    : { duration: 0.2, ease: EASE_OUT }
                                }
                                className="flex flex-col gap-2.5"
                              >
                                <div className="flex flex-wrap items-end gap-x-6 sm:gap-x-8 gap-y-2.5">
                                  {/* SATU ANGKA UTAMA BESAR (P1-1) */}
                                  <div className="flex flex-col gap-1 min-w-0">
                                    <div className="flex flex-col gap-0.5">
                                      <p className="hidden sm:block text-[14px] font-medium text-on-stage-2 leading-snug">
                                        {primaryTitle}
                                      </p>
                                      <p className="text-stage-label font-semibold text-on-stage tabular">
                                        {primaryMeta}
                                      </p>
                                    </div>
                                    <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
                                      <span
                                        className={`text-stage-num !text-[48px] sm:!text-[clamp(3.5rem,5.2vw,4.5rem)] ${primaryColorCls}`}
                                      >
                                        <RollingNumber
                                          value={String(primaryPct)}
                                          unit="%"
                                          zoneKey={primaryZone}
                                          className="[&>span:last-child]:-mr-[0.68em]"
                                        />
                                      </span>
                                      <span className="text-[16px] sm:text-[19px] font-medium leading-none text-on-stage">
                                        {ZONE_LABEL[primaryZone]}
                                      </span>
                                    </div>
                                  </div>

                                  {/* ANGKA SEKUNDER (<= 40% ukuran utama, dipisah garis tegas — P1-1) */}
                                  <div className="flex flex-col gap-1 border-l border-stage-line pl-4 sm:pl-6 pb-1 min-w-0">
                                    <p className="text-[14px] text-on-stage-2 tabular leading-snug">
                                      {secondaryLabel}
                                    </p>
                                    <div className="flex items-baseline gap-1.5 flex-wrap">
                                      <span
                                        className={`font-display font-bold text-[20px] sm:text-[22px] leading-none tracking-[-0.02em] tabular ${secondaryColorCls}`}
                                      >
                                        {secondaryPct !== null ? (
                                          <RollingNumber
                                            value={String(secondaryPct)}
                                            unit="%"
                                            zoneKey={secondaryZone ?? undefined}
                                            className="[&>span:last-child]:-mr-[0.12em]"
                                          />
                                        ) : (
                                          "—"
                                        )}
                                      </span>
                                      {secondaryZone !== null ? (
                                        <span className="text-[14px] font-medium leading-none text-on-stage-2">
                                          {ZONE_LABEL[secondaryZone]}
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>

                                {/* P1-2: Peringatan utang tidur bila >= 1 jam */}
                                {sleepDebtHours >= 1 ? (
                                  <p className="inline-flex items-center gap-2 self-start rounded-[4px] border border-stage-line bg-stage-well px-3 py-1.5 text-[14px] text-on-stage tabular">
                                    <span
                                      aria-hidden="true"
                                      className="w-2 h-2 rounded-full bg-accent shrink-0"
                                    />
                                    <span>
                                      Utang tidur {formatNumberId(sleepDebtHours)} jam — energi pagimu mulai dari{" "}
                                      {Math.round(shownResult.E0)}%
                                    </span>
                                  </p>
                                ) : null}

                                <p className="hidden md:block text-[15px] text-on-stage-2 max-w-[60ch] tabular">
                                  {whatIfActive ? (
                                    <>
                                      {energyDelta >= 0
                                        ? `Naik ${energyDelta} poin saat tidur dari ${formatPct(baseResult.energyAtBed)}.`
                                        : `Turun ${Math.abs(energyDelta)} poin saat tidur dari ${formatPct(baseResult.energyAtBed)}.`}{" "}
                                      {sleepDeltaText} {redZoneInfo.sentence}
                                    </>
                                  ) : (
                                    redZoneInfo.sentence
                                  )}
                                </p>
                              </motion.div>
                            </AnimatePresence>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Mobile: sebab / selisih penuh */}
                    <p className="md:hidden text-[15px] text-on-stage-2 leading-[1.45] tabular">
                      {whatIfActive
                        ? `${energyDelta >= 0 ? `Naik ${energyDelta}` : `Turun ${Math.abs(energyDelta)}`} poin saat tidur dari ${formatPct(baseResult.energyAtBed)}. ${sleepDeltaText} ${redZoneInfo.sentence}`
                        : redZoneInfo.sentence}
                    </p>

                    {/* A1: Tombol menyebut hasilnya ("Coba ubah kebiasaan" + keterangan "lihat bedanya di baterai") */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-x-3 pt-0.5">
                      <div className="inline-flex flex-wrap items-center gap-2">
                        <Button
                          variant="primary"
                          surface="stage"
                          aria-pressed={whatIfActive}
                          className="!h-11 !px-4 sm:!h-12 sm:!px-5 text-[14px] sm:text-[15px] whitespace-nowrap"
                          onClick={handleToggleWhatIfAction}
                        >
                          {whatIfActive
                            ? "Selesai simulasi"
                            : "Coba ubah kebiasaan"}
                        </Button>
                        <span className="hidden sm:inline text-[14px] text-on-stage-2">
                          {whatIfActive
                            ? "geser penanda di bawah"
                            : "lihat bedanya di baterai"}
                        </span>
                      </div>

                      <Popover.Root
                        open={scenarioMenuOpen}
                        onOpenChange={setScenarioMenuOpen}
                      >
                        <Popover.Trigger asChild>
                          <Button
                            variant="secondary"
                            surface="stage"
                            className="group !h-11 !px-3 sm:!h-12 sm:!px-5 text-[14px] sm:text-[15px] whitespace-nowrap"
                          >
                            <span>Contoh hari</span>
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
                            className="z-50 w-[min(360px,calc(100vw-32px))] rounded-[4px] bg-surface border border-border shadow-float p-2 flex flex-col gap-1"
                          >
                            {scenarioPreviews.map(
                              ({ scenario: sc, result: preview }) => (
                                <button
                                  key={sc.slug}
                                  type="button"
                                  onClick={() => handleApplyScenario(sc, true)}
                                  className="text-left px-3 py-2.5 rounded-[4px] hover:bg-bg cursor-pointer flex flex-col gap-2 transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="text-[15px] font-medium text-ink">
                                      {sc.name}
                                    </span>
                                    <span className="text-[14px] font-medium text-ink-2 tabular shrink-0">
                                      {Math.round(preview.energyAtBed)}% saat tidur
                                    </span>
                                  </div>
                                  <MiniBattery result={preview} />
                                  {sc.description ? (
                                    <span className="text-[14px] text-ink-2">
                                      {sc.description}
                                    </span>
                                  ) : null}
                                </button>
                              ),
                            )}
                          </Popover.Content>
                        </Popover.Portal>
                      </Popover.Root>
                    </div>
                  </div>

                  {/* Kolom 9–12: Siap tidur nyenyak + tooltip + Lihat detail + SATU tokoh unik */}
                  <div className="col-span-4 md:col-span-3 lg:col-span-4 flex items-center md:items-end justify-between md:justify-end gap-3 md:gap-5 border-t border-stage-line pt-2.5 md:border-t-0 md:pt-0">
                    <div className="flex flex-col items-start md:items-end gap-0.5 sm:gap-1 pb-0.5 shrink-0">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="text-[14px] text-on-stage-2 whitespace-nowrap">
                          Siap tidur nyenyak
                        </span>
                        <Popover.Root>
                          <Popover.Trigger asChild>
                            <button
                              type="button"
                              aria-label="Penjelasan skor siap tidur nyenyak"
                              className="hit inline-flex items-center justify-center w-6 h-6 rounded-full text-on-stage-2 hover:text-on-stage cursor-pointer"
                            >
                              <HelpCircle
                                size={15}
                                strokeWidth={1.75}
                                absoluteStrokeWidth
                                aria-hidden="true"
                              />
                            </button>
                          </Popover.Trigger>
                          <Popover.Portal>
                            <Popover.Content
                              align="end"
                              sideOffset={8}
                              className="z-50 w-[min(280px,calc(100vw-32px))] rounded-[4px] bg-surface border border-border shadow-float px-3.5 py-2.5 text-[14px] text-ink leading-[1.5]"
                            >
                              Dihitung dari sisa kafein, jeda layar sebelum tidur, dan jam tidurmu hari ini.
                            </Popover.Content>
                          </Popover.Portal>
                        </Popover.Root>
                      </div>
                      <div className="flex items-baseline gap-3 md:flex-col md:items-end md:gap-1">
                        <span className="text-med-num text-on-stage tabular inline-flex items-baseline gap-0.5">
                          <RollingNumber
                            value={String(Math.round(shownResult.sleepReadiness))}
                          />
                          <span className="text-[16px] font-normal text-on-stage-2">
                            /100
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailOpen(true)}
                          className="hit btn-text-clean inline-flex items-center gap-1 min-h-11 sm:min-h-0 text-[14px] font-medium text-on-stage-2 hover:text-on-stage cursor-pointer"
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
                    </div>

                    <SafeViewTransition name="tokoh" share="morph" default="none">
                      <div className="relative shrink-0 origin-right scale-[0.76] sm:scale-100 -my-3 sm:my-0">
                        {/* Balon ucapan singkat saat Betra diketuk / bereaksi (tidak menggeser layout) */}
                        <AnimatePresence>
                          {betraBubble ? (
                            <motion.div
                              key={betraBubble}
                              role="status"
                              aria-live="polite"
                              initial={reduced ? false : { opacity: 0, y: 6, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={reduced ? undefined : { opacity: 0, y: -4, scale: 0.97 }}
                              transition={
                                reduced
                                  ? { duration: 0.01 }
                                  : { duration: 0.18, ease: EASE_OUT }
                              }
                              className="pointer-events-none absolute -top-3 right-0 -translate-y-full z-30 w-[min(230px,62vw)] rounded-[4px] border border-stage-line bg-stage-well px-3 py-2 text-[14px] leading-[1.4] text-on-stage shadow-float"
                            >
                              {betraBubble}
                            </motion.div>
                          ) : null}
                        </AnimatePresence>

                        {/* Pil +X% melayang singkat saat aktivitas pemulihan ditambahkan */}
                        <AnimatePresence>
                          {floatingBoost && !reduced ? (
                            <motion.span
                              key={floatingBoost.id}
                              aria-hidden="true"
                              initial={{ opacity: 0, y: 8, scale: 0.85 }}
                              animate={{
                                opacity: [0, 1, 1, 0],
                                y: [8, -12, -20, -24],
                                scale: [0.85, 1.08, 1, 0.92],
                              }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 1.0, ease: EASE_OUT }}
                              className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-30 font-display font-bold text-[18px] text-stage-segar tabular whitespace-nowrap"
                            >
                              +{floatingBoost.amount}%
                            </motion.span>
                          ) : null}
                        </AnimatePresence>

                        <button
                          type="button"
                          onClick={handleTapBetra}
                          aria-label="Sapa tokoh baterai Betra"
                          title="Ketuk untuk menyapa Betra"
                          className="block rounded-[16px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-stage"
                        >
                          <Character
                            zone={stageCharacterState.zone}
                            fill={shownResult.energyAtBed}
                            size={120}
                            expression={stageCharacterState.expression}
                            followCursor
                            breathing
                            onStage
                          />
                        </button>
                      </div>
                    </SafeViewTransition>
                  </div>

                  {/* Kolom 1–12: Baterai 24 sel penuh + garis waktu seret langsung */}
                  <div data-tour="baterai" className="col-span-4 md:col-span-8 lg:col-span-12">
                    <Battery24
                      result={baseResult}
                      compareResult={compareResult}
                      bedTime={effectiveLog.target_bedtime}
                      screenOffTime={shownScreenOff}
                      currentClock={currentClock}
                      lastCaffeineTime={shownCoffeeForTimeline}
                      napTime={
                        whatIfActive
                          ? napTime
                          : (loggedNap?.time ?? napTime)
                      }
                      napMinutes={
                        whatIfActive
                          ? (whatIfSliders.napMinutes ?? 0)
                          : (loggedNap?.minutes ?? 0)
                      }
                      tasks={timelineTasks}
                      whatIfActive={whatIfActive}
                      isDragging={isDraggingSlider}
                      variant="stage-full"
                      animateEntrance
                      onCoffeeChange={(t) =>
                        setWhatIfSliders({ lastCaffeineTime: t })
                      }
                      onScreenOffChange={(t) =>
                        setWhatIfSliders({ screenOffTime: t })
                      }
                      onNapChange={({ time, minutes }) => {
                        if (time !== undefined) setNapTime(time);
                        setWhatIfSliders({ napMinutes: minutes });
                      }}
                      onDragStateChange={setDraggingSlider}
                      onOpenDetail={() => setDetailOpen(true)}
                    />
                  </div>

                  {/* Baris ringkas simulasi + Kembalikan seperti semula */}
                  <AnimatePresence initial={false}>
                    {whatIfActive ? (
                      <motion.div
                        key="whatif-summary-bar"
                        initial={reduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduced ? undefined : { opacity: 0, height: 0 }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.2, ease: EASE_OUT }
                        }
                        className="col-span-4 md:col-span-8 lg:col-span-12 overflow-hidden"
                      >
                        <div className="pt-2.5 border-t border-stage-line flex flex-wrap items-center justify-between gap-3 text-[14px] text-on-stage-2">
                          <p className="tabular">{whatIfSummaryLine}</p>
                          <button
                            type="button"
                            onClick={() => {
                              setNapTime(13);
                              resetWhatIfSliders({
                                lastCaffeineTime:
                                  originalLastCaffeine ?? undefined,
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
                            <span>Kembalikan seperti semula</span>
                          </button>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </>
              )}
            </Stage>
          </SafeViewTransition>
        </div>

        {/* =================================================================
            ZONA 2 & 3 — DESKTOP/TABLET (md: 6+6, lg: 5+7) KONDISIMU | LAKUKAN INI
           ================================================================= */}
        <section
          aria-label="Kondisimu dan langkah yang bisa dilakukan"
          className="hidden md:grid md:grid-cols-12 gap-6 lg:gap-8 items-start"
        >
          <div className="md:col-span-6 lg:col-span-5 md:sticky md:top-[140px]">
            {kondisimuZoneContent}
          </div>
          <div className="md:col-span-6 lg:col-span-7">
            {lakukanIniZoneContent}
          </div>
        </section>

        {/* =================================================================
            ZONA 2 & 3 — MOBILE (< 768px): SEGMEN STICKY + GESER HORIZONTAL & USAP
           ================================================================= */}
        <section
          aria-label="Kondisimu dan langkah yang bisa dilakukan"
          className="md:hidden flex flex-col gap-4"
        >
          {/* Kontrol bersegmen sticky Kondisimu | Lakukan ini */}
          <div
            style={{
              top:
                !isFirstVisitEmpty && stageOutOfView
                  ? "calc(var(--app-header-offset, 48px) + 64px)"
                  : "var(--app-header-offset, 48px)",
            }}
            className="sticky z-20 bg-bg/95 py-2 -mx-4 px-4 border-b border-border"
          >
            <div
              role="tablist"
              aria-label="Pilih zona tampilan"
              className="grid grid-cols-2 p-1 rounded-full bg-band border border-border"
            >
              {(
                [
                  { id: "kondisimu", label: "Kondisimu" },
                  { id: "lakukan", label: "Lakukan ini" },
                ] as const
              ).map((tab) => {
                const active = activeMobileZone === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMobileZone(tab.id)}
                    className={`relative h-10 rounded-full text-[14px] font-medium cursor-pointer transition-colors ${
                      active ? "text-on-ink" : "text-ink-2"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="mobile-zone-segment"
                        transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-ink"
                      />
                    ) : null}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Area isi dengan geser horizontal mulus & dukungan usap jari */}
          <div
            className="overflow-x-hidden"
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (!t) return;
              touchStartRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const start = touchStartRef.current;
              const t = e.changedTouches[0];
              touchStartRef.current = null;
              if (!start || !t) return;
              const dx = t.clientX - start.x;
              const dy = t.clientY - start.y;
              if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
              if (dx < 0 && activeMobileZone === "kondisimu") {
                switchMobileZone("lakukan");
              } else if (dx > 0 && activeMobileZone === "lakukan") {
                switchMobileZone("kondisimu");
              }
            }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={activeMobileZone}
                initial={
                  reduced
                    ? false
                    : { opacity: 0, x: mobileSlideDir * 28 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  reduced
                    ? undefined
                    : { opacity: 0, x: -mobileSlideDir * 28 }
                }
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.22, ease: EASE_OUT }
                }
              >
                {activeMobileZone === "kondisimu"
                  ? kondisimuZoneContent
                  : lakukanIniZoneContent}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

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
          neutralNotes={
            onboardingUnfilled
              ? [
                  "durasi layar 6 jam (sedang)",
                  "HP off 22.00",
                  "kondisi pikiran biasa",
                ]
              : undefined
          }
        />

        <FatigueScanDialog
          open={scanOpen}
          onOpenChange={setScanOpen}
          date={today}
          onCompleted={() => {
            setExamplePresetName(null);
            triggerActionsUpdatedCue();
            void fetchInsight(true);
          }}
        />

        <NoiseCheckDialog
          open={noiseOpen}
          onOpenChange={setNoiseOpen}
          date={today}
          onCompleted={() => {
            setExamplePresetName(null);
            triggerActionsUpdatedCue();
            void fetchInsight(true);
          }}
        />
      </div>
    </>
  );
}
