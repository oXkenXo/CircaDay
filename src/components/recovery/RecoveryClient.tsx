"use client";

import {
  CameraOff,
  Check,
  Eye,
  EyeOff,
  MicOff,
  Timer,
  UserRound,
  Wind,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Character } from "@/components/battery/Character";
import { AmbientPlayer } from "@/components/recovery/AmbientPlayer";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { AccentVector } from "@/components/ui/AccentVector";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Sheet } from "@/components/ui/Sheet";
import { Stage } from "@/components/ui/Stage";
import { toEngineInput } from "@/lib/adapters/toEngineInput";
import type { CmsRecoveryProtocol } from "@/lib/cms/fallback";
import {
  DEFAULT_CONSTANTS,
  simulate,
  withConstants,
  zoneOf,
} from "@/lib/engine/engine";
import { currentClockWib, formatHour, ZONE_LABEL } from "@/lib/format";
import { useTodayIsoWib } from "@/lib/hooks/useClientClock";
import { EASE_IN_OUT, EASE_OUT, SPRING_BOUNCY } from "@/lib/motion";
import {
  createFaceLandmarker,
  waitForVideoElement,
} from "@/lib/sensors/faceLandmarker";
import { extractHeadAngles } from "@/lib/sensors/fatigue";
import {
  type ManagedMediaStream,
  openCameraStream,
  openMicStream,
} from "@/lib/sensors/mediaStream";
import { computeDbfs } from "@/lib/sensors/noise";
import {
  isStepConditionMet,
  type SensorReading,
} from "@/lib/sensors/recoveryVerify";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { createDefaultDailyLog, useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";

type SessionPhase = "idle" | "consent" | "loading" | "running" | "done";

function ProtocolIcon({
  category,
}: {
  category: CmsRecoveryProtocol["category"];
}) {
  switch (category) {
    case "eye":
      return (
        <Eye
          size={24}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0"
          aria-hidden="true"
        />
      );
    case "breathing":
      return (
        <Wind
          size={24}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0"
          aria-hidden="true"
        />
      );
    default:
      return (
        <UserRound
          size={24}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0"
          aria-hidden="true"
        />
      );
  }
}

function sensorLabel(sensor: CmsRecoveryProtocol["sensor_type"]): string {
  if (sensor === "camera") return "Kamera";
  if (sensor === "mic") return "Mikrofon";
  return "Pengatur waktu";
}

function breathingPhaseWord(
  stepText: string,
  isExhaleStep: boolean,
): "Tarik" | "Tahan" | "Buang" {
  const low = stepText.toLowerCase();
  if (isExhaleStep || low.includes("hembus") || low.includes("buang")) {
    return "Buang";
  }
  if (low.includes("tahan")) return "Tahan";
  return "Tarik";
}

/**
 * Halaman `/recovery` (LANGKAH B, FRONTEND.md 8.2, DESIGN 4.2, 4.7, 4.9, 8.4, 9.5):
 * - Keadaan awal: split 5+7, Stage meter bonus 10 sel + 1 Character + vektor ruang sepi `orbit`, daftar sesi 4px tanpa nomor indeks, AmbientPlayer A7.
 * - Sesi berjalan: Stage sudut terpotong (7+5) dengan hitung mundur besar RollingNumber, Napas kotak memuai-menyusut sinkron Tarik/Tahan/Buang, Character terisi pelan, "Langkah X dari Y".
 * - Selesai: Stage + kutub baterai, M9 "+X%" melengkung ke Character Lega, RollingNumber energi naik live, konfirmasi sensor mati (FR-12).
 */
export function RecoveryClient() {
  const reduced = useReducedMotion();
  const today = useTodayIsoWib();
  const cms = useCmsStore((s) => s.cms);
  const storedLog = useDayStore((s) => s.logs[today]);
  const addRecovery = useDayStore((s) => s.addRecovery);
  const allTasks = useTaskStore((s) => s.tasks);
  const chronotype = useProfileStore((s) => s.chronotype);
  const caffeineSensitivity = useProfileStore((s) => s.caffeineSensitivity);
  const targetSleepHours = useProfileStore((s) => s.targetSleepHours);
  const showToast = useStatusStore((s) => s.showToast);
  const setDebug = useStatusStore((s) => s.setDebug);

  const K = useMemo(
    () => withConstants(cms.engineConstants ?? DEFAULT_CONSTANTS),
    [cms.engineConstants],
  );
  const log = useMemo(
    () => storedLog ?? createDefaultDailyLog(today),
    [storedLog, today],
  );
  const todayTasks = useMemo(
    () => allTasks.filter((t) => t.log_date === today),
    [allTasks, today],
  );
  const simResult = useMemo(
    () =>
      simulate(
        toEngineInput(log, todayTasks, {
          chronotype,
          caffeineSensitivity,
          targetSleepHours,
        }),
        K,
      ),
    [log, todayTasks, chronotype, caffeineSensitivity, targetSleepHours, K],
  );
  const currentZone = zoneOf(simResult.energyAtBed, K);

  const usedBoost = log.recovery_entries.reduce((sum, r) => sum + r.boost, 0);
  const cappedUsed = Math.min(K.R_harian_max, usedBoost);
  const remainingCap = Math.max(0, K.R_harian_max - usedBoost);
  const filledCells = Math.min(
    10,
    Math.round((cappedUsed / K.R_harian_max) * 10),
  );

  const doneProtocolIds = useMemo(
    () =>
      new Set(log.recovery_entries.map((r) => r.protocol_id).filter(Boolean)),
    [log.recovery_entries],
  );
  const firstUndoneIdx = useMemo(() => {
    const idx = cms.recoveryProtocols.findIndex(
      (p) => !doneProtocolIds.has(p.id),
    );
    return idx >= 0 ? idx : 0;
  }, [cms.recoveryProtocols, doneProtocolIds]);

  const [selected, setSelected] = useState<CmsRecoveryProtocol | null>(null);
  const [phase, setPhase] = useState<SessionPhase>("idle");
  const [manualMode, setManualMode] = useState(false);
  const [hideVideo, setHideVideo] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [holdProgressSec, setHoldProgressSec] = useState(0);
  const [conditionMet, setConditionMet] = useState(false);
  const [exhaleIntensity, setExhaleIntensity] = useState(0);
  const [completedBoost, setCompletedBoost] = useState(0);
  const [completedAtClock, setCompletedAtClock] = useState(0);
  const [energyBeforeSession, setEnergyBeforeSession] = useState(0);
  const [doneShownEnergy, setDoneShownEnergy] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<ManagedMediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const readingRef = useRef<SensorReading>({});
  const landmarkerRef = useRef<{ close?: () => void } | null>(null);
  const phaseRef = useRef<SessionPhase>(phase);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const cleanupSensors = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (tickRef.current !== null) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.stop();
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (landmarkerRef.current?.close) {
      try {
        landmarkerRef.current.close();
      } catch {
        // Abaikan
      }
      landmarkerRef.current = null;
    }
    readingRef.current = {};
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (
        document.visibilityState === "hidden" &&
        (phaseRef.current === "running" || phaseRef.current === "loading")
      ) {
        cleanupSensors();
        setPhase("idle");
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      cleanupSensors();
    };
  }, [cleanupSensors]);

  // Gulirkan RollingNumber energi naik setelah masuk layar selesai (M9)
  useEffect(() => {
    if (phase !== "done") return;
    const target = Math.min(100, Math.round(energyBeforeSession + completedBoost));
    const t = setTimeout(() => {
      setDoneShownEnergy(target);
    }, reduced ? 10 : 180);
    return () => clearTimeout(t);
  }, [phase, energyBeforeSession, completedBoost, reduced]);

  const finishSession = useCallback(
    (protocol: CmsRecoveryProtocol) => {
      // Kamera/mikrofon WAJIB sudah mati sebelum layar selesai muncul (FR-12 & FRONTEND.md 8.2)
      cleanupSensors();
      const clock = currentClockWib();
      const effectiveBoost = Math.min(protocol.energy_boost, remainingCap);
      const before = Math.round(simResult.energyAtBed);
      setEnergyBeforeSession(before);
      setDoneShownEnergy(before);
      addRecovery(today, {
        time: clock,
        boost: effectiveBoost,
        protocol_id: protocol.id.includes("-") ? undefined : protocol.id,
      });
      setCompletedBoost(effectiveBoost);
      setCompletedAtClock(clock);
      setPhase("done");
      showToast(
        effectiveBoost > 0
          ? `Bonus energi +${effectiveBoost}% ditambahkan.`
          : "Sesi selesai. Bonus harian sudah mencapai batas 40%.",
      );
    },
    [
      cleanupSensors,
      remainingCap,
      simResult.energyAtBed,
      addRecovery,
      today,
      showToast,
    ],
  );

  const beginRunning = useCallback(
    async (protocol: CmsRecoveryProtocol, useManual: boolean) => {
      cleanupSensors();
      setManualMode(useManual);
      setStepIdx(0);
      setHoldProgressSec(0);
      setConditionMet(false);
      setHideVideo(false);
      setEnergyBeforeSession(Math.round(simResult.energyAtBed));

      let effectiveManual = useManual || protocol.sensor_type === "timer";
      if (!effectiveManual) {
        setPhase("loading");
      }

      if (!effectiveManual && protocol.sensor_type === "camera") {
        try {
          const managed = await openCameraStream();
          streamRef.current = managed;

          const { landmarker } = await createFaceLandmarker();
          landmarkerRef.current = landmarker;

          setPhase("running");
          const videoEl = await waitForVideoElement(() => videoRef.current);
          if (!videoEl || !streamRef.current) {
            throw new Error("VIDEO_NOT_READY");
          }

          videoEl.srcObject = managed.stream;
          await videoEl.play();

          let lastDetect = 0;
          let lastDetectTs = -1;
          const loop = (now: number) => {
            const curVideo = videoRef.current;
            if (!curVideo || !streamRef.current) return;
            if (
              curVideo.readyState >= 2 &&
              curVideo.videoWidth > 0 &&
              curVideo.videoHeight > 0 &&
              now - lastDetect >= 60
            ) {
              lastDetect = now;
              try {
                const ts = Math.max(lastDetectTs + 1, Math.floor(now));
                lastDetectTs = ts;
                const res = landmarker.detectForVideo(curVideo, ts);
                const mat = res.facialTransformationMatrixes?.[0]?.data;
                const angles = mat ? extractHeadAngles(mat) : { yawDeg: 0, pitchDeg: 0 };
                const blendshapes: Record<string, number> = {};
                for (const c of res.faceBlendshapes?.[0]?.categories ?? []) {
                  blendshapes[c.categoryName] = c.score;
                }
                const lastBlinkAvg =
                  ((blendshapes.eyeBlinkLeft ?? 0) + (blendshapes.eyeBlinkRight ?? 0)) / 2;
                readingRef.current = {
                  yawDeg: angles.yawDeg,
                  pitchDeg: angles.pitchDeg,
                  blendshapes,
                };
                setDebug({
                  lastYawDeg: angles.yawDeg,
                  lastPitchDeg: angles.pitchDeg,
                  lastBlinkAvg,
                });

                // Gambar overlay landmark tipis pada canvas (FR-12)
                const canvas = canvasRef.current;
                if (canvas) {
                  if (
                    canvas.width !== curVideo.videoWidth ||
                    canvas.height !== curVideo.videoHeight
                  ) {
                    canvas.width = curVideo.videoWidth;
                    canvas.height = curVideo.videoHeight;
                  }
                  const ctx = canvas.getContext("2d");
                  if (ctx) {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    const pts = res.faceLandmarks?.[0];
                    if (pts) {
                      const cellColor = getComputedStyle(document.documentElement)
                        .getPropertyValue("--cell-segar")
                        .trim();
                      if (cellColor) ctx.fillStyle = cellColor;
                      const radius = Math.max(1.8, canvas.width / 260);
                      for (let i = 0; i < pts.length; i += 6) {
                        const p = pts[i];
                        ctx.beginPath();
                        ctx.arc(p.x * canvas.width, p.y * canvas.height, radius, 0, Math.PI * 2);
                        ctx.fill();
                      }
                    }
                  }
                }
              } catch {
                // Lewati frame bermasalah
              }
            }
            rafRef.current = requestAnimationFrame(loop);
          };
          rafRef.current = requestAnimationFrame(loop);
        } catch {
          cleanupSensors();
          effectiveManual = true;
          setManualMode(true);
        }
      } else if (!effectiveManual && protocol.sensor_type === "mic") {
        try {
          const managed = await openMicStream();
          streamRef.current = managed;
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(managed.stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 2048;
          src.connect(analyser);

          const buf = new Float32Array(analyser.fftSize);
          let baseline = -55;
          let initFrames = 0;

          const sampleMic = () => {
            if (!streamRef.current) return;
            analyser.getFloatTimeDomainData(buf);
            const dbfs = computeDbfs(buf);
            if (initFrames < 10) {
              baseline = (baseline * initFrames + dbfs) / (initFrames + 1);
              initFrames += 1;
            }
            readingRef.current = { micDbfs: dbfs, micBaselineDbfs: baseline };
            setExhaleIntensity(
              Math.max(0, Math.min(1, (dbfs - baseline) / 18)),
            );
            rafRef.current = requestAnimationFrame(sampleMic);
          };
          rafRef.current = requestAnimationFrame(sampleMic);
        } catch {
          cleanupSensors();
          effectiveManual = true;
          setManualMode(true);
        }
      }

      setPhase("running");
    },
    [cleanupSensors, simResult.energyAtBed, setDebug],
  );

  // Interval verifikasi langkah (tiap 200ms)
  useEffect(() => {
    if (phase !== "running" || !selected) return;
    const step = selected.steps[stepIdx];
    if (!step) return;

    let acc = 0;

    tickRef.current = setInterval(() => {
      const met = isStepConditionMet(step, readingRef.current, manualMode);
      setConditionMet(met);
      if (met) {
        acc += 0.2;
        setHoldProgressSec(Math.min(step.hold_sec, acc));
        if (acc >= step.hold_sec) {
          if (tickRef.current) {
            clearInterval(tickRef.current);
            tickRef.current = null;
          }
          if (stepIdx + 1 >= selected.steps.length) {
            finishSession(selected);
          } else {
            setHoldProgressSec(0);
            setStepIdx((prev) => prev + 1);
          }
        }
      }
    }, 200);

    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [phase, selected, stepIdx, manualMode, finishSession]);

  const handleChooseProtocol = (protocol: CmsRecoveryProtocol) => {
    setSelected(protocol);
    if (protocol.sensor_type === "timer") {
      void beginRunning(protocol, true);
    } else {
      setPhase("consent");
    }
  };

  // =========================================================================
  // LAYAR SESI BERJALAN (min-h 100svh, panggung sudut terpotong 7+5 + Character terisi pelan)
  // =========================================================================
  if (phase === "running" && selected) {
    const step = selected.steps[stepIdx] ?? selected.steps[0];
    const totalSteps = selected.steps.length;
    const remainingSec = Math.max(0, Math.ceil(step.hold_sec - holdProgressSec));
    const stepPct = Math.min(
      100,
      (holdProgressSec / Math.max(1, step.hold_sec)) * 100,
    );

    // Hitung progres total sesi (0..1) agar isi Character naik pelan secara kontinu
    const totalHoldSec = selected.steps.reduce((s, st) => s + st.hold_sec, 0);
    const doneHoldSec = selected.steps
      .slice(0, stepIdx)
      .reduce((s, st) => s + st.hold_sec, 0);
    const overallProgress = Math.min(
      1,
      (doneHoldSec + holdProgressSec) / Math.max(1, totalHoldSec),
    );
    const potentialGain = Math.min(selected.energy_boost, remainingCap);
    const liveGain = Math.round(potentialGain * overallProgress);
    const liveCharFill = Math.min(100, energyBeforeSession + liveGain);
    const liveCharZone = zoneOf(liveCharFill, K);

    const isBreath = selected.category === "breathing";
    const isExhaleStep = step.check.type === "mic_exhale";
    const breathWord = breathingPhaseWord(step.text, isExhaleStep);

    // Tentukan skala target Napas kotak yang sinkron dengan fase sebelumnya:
    // Tarik -> memuai ke 1.12; Tahan setelah Tarik -> tahan 1.12; Buang -> menyusut ke 0.74; Tahan setelah Buang -> tahan 0.74
    const prevStep = stepIdx > 0 ? selected.steps[stepIdx - 1] : null;
    const prevWord = prevStep
      ? breathingPhaseWord(prevStep.text, prevStep.check.type === "mic_exhale")
      : "Buang";
    const breathTargetScale =
      breathWord === "Tarik"
        ? 1.12
        : breathWord === "Buang"
          ? 0.74 + exhaleIntensity * 0.1
          : prevWord === "Tarik"
            ? 1.12
            : 0.74;
    const breathTargetRadius =
      breathWord === "Tarik" || (breathWord === "Tahan" && prevWord === "Tarik")
        ? "50%"
        : "28%";
    const breathDuration =
      breathWord === "Tahan"
        ? 0.35
        : isExhaleStep && !manualMode
          ? 0.25
          : Math.max(1.2, step.hold_sec);

    return (
      <div className="relative overflow-x-clip min-h-[calc(100svh-120px)] bg-bg text-ink flex flex-col justify-center">
        <div className="mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8 py-5 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <Button
              variant="text"
              onClick={() => {
                cleanupSensors();
                setPhase("idle");
              }}
            >
              Hentikan
            </Button>
            <div className="flex items-center gap-3">
              <span className="text-[14px] text-ink-2 hidden sm:inline">
                {selected.title}
              </span>
              <span className="text-[14px] text-ink font-medium tabular">
                Langkah {stepIdx + 1} dari {totalSteps}
              </span>
            </div>
          </div>

          <Stage
            ariaLabel={`Sesi pemulihan ${selected.title}`}
            withGrid
            className="min-h-[460px] lg:min-h-[520px] items-center"
          >
            {/* Kiri 7 kolom: kamera berbingkai 4px / Napas kotak memuai-menyusut / hitung mundur besar */}
            <div className="col-span-4 md:col-span-8 lg:col-span-7 flex flex-col items-center justify-center gap-4">
              {!manualMode && selected.sensor_type === "camera" ? (
                <>
                  <div className="relative w-full aspect-[4/3] rounded-[4px] overflow-hidden bg-stage-well border border-stage-line">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className={`w-full h-full object-cover scale-x-[-1] ${
                        hideVideo ? "opacity-0" : "opacity-100"
                      }`}
                    />
                    {/* Overlay titik landmark tipis (FR-12, tetap tampil saat video disembunyikan) */}
                    <canvas
                      ref={canvasRef}
                      width={480}
                      height={360}
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none"
                    />
                    {/* 4 penanda sudut kamera teknis (DESIGN 12) */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-stage-segar"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-stage-segar"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-stage-segar"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-stage-segar"
                    />
                    {hideVideo ? (
                      <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
                        <p className="text-[15px] text-on-stage-2 max-w-[34ch]">
                          Video disembunyikan. Gerakan tetap diverifikasi lokal
                          di perangkatmu.
                        </p>
                      </div>
                    ) : null}
                  </div>
                  <Button
                    variant="secondary"
                    surface="stage"
                    onClick={() => setHideVideo((v) => !v)}
                  >
                    {hideVideo ? (
                      <Eye
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        aria-hidden="true"
                      />
                    ) : (
                      <EyeOff
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        aria-hidden="true"
                      />
                    )}
                    {hideVideo ? "Tampilkan video" : "Sembunyikan video"}
                  </Button>
                </>
              ) : isBreath ? (
                /* Napas kotak: bentuk memuai-menyusut sinkron Tarik / Tahan / Buang (FR-16 & LANGKAH B) */
                <div className="relative h-[236px] w-[236px] sm:h-[296px] sm:w-[296px] flex items-center justify-center">
                  {/* Cincin panduan luar statis */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute w-[216px] h-[216px] sm:w-[264px] sm:h-[264px] rounded-full border border-dashed border-stage-line"
                  />
                  {/* Bentuk napas memuai-menyusut */}
                  <motion.div
                    data-breath-phase={breathWord}
                    initial={false}
                    animate={
                      reduced
                        ? { scale: 1, borderRadius: "50%" }
                        : {
                            scale: breathTargetScale,
                            borderRadius: breathTargetRadius,
                          }
                    }
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: breathDuration, ease: EASE_IN_OUT }
                    }
                    className="w-[176px] h-[176px] sm:w-[216px] sm:h-[216px] bg-stage-cukup/25 border-2 border-stage-segar flex flex-col items-center justify-center gap-1.5 text-center p-4"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={breathWord}
                        initial={reduced ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -4 }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.18, ease: EASE_OUT }
                        }
                        className="text-[30px] font-display font-bold text-on-stage leading-none tracking-[-0.02em]"
                      >
                        {breathWord}
                      </motion.span>
                    </AnimatePresence>
                    <span className="text-[16px] text-on-stage-2 tabular">
                      {remainingSec} detik
                    </span>
                  </motion.div>
                </div>
              ) : (
                /* Hitung mundur besar di panggung (timer / mode tanpa kamera) */
                <div className="relative w-[240px] h-[240px] rounded-[4px] bg-stage-well border border-stage-line flex flex-col items-center justify-center gap-2">
                  <Timer
                    size={22}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="text-stage-segar"
                    aria-hidden="true"
                  />
                  <span className="text-stage-num text-on-stage tabular">
                    <RollingNumber value={String(remainingSec)} unit="d" />
                  </span>
                  <span className="text-[14px] text-on-stage-2 tabular">
                    Langkah {stepIdx + 1} dari {totalSteps}
                  </span>
                </div>
              )}
            </div>

            {/* Kanan 5 kolom: Tokoh terisi pelan + Hitung mundur besar + Instruksi langkah + Progres */}
            <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-5">
              {/* Baris atas kanan: Tokoh tunggal yang terisi pelan seiring progres sesi + hitung mundur besar */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-stage-line">
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[14px] text-on-stage-2">
                    Sisa waktu langkah
                  </span>
                  <span className="font-display font-bold text-[52px] leading-none tracking-[-0.03em] text-on-stage tabular">
                    <RollingNumber value={String(remainingSec)} unit="d" />
                  </span>
                  <span className="text-[14px] text-stage-segar font-medium tabular pt-0.5">
                    {potentialGain > 0
                      ? `Terisi +${liveGain} dari +${potentialGain}%`
                      : "Bonus harian sudah penuh"}
                  </span>
                </div>

                <div className="shrink-0">
                  <Character
                    zone={liveCharZone}
                    fill={liveCharFill}
                    size={96}
                    expression={overallProgress >= 0.85 ? "Lega" : undefined}
                    breathing
                    onStage
                  />
                </div>
              </div>

              <AnimatePresence mode="popLayout" initial={false}>
                <motion.h1
                  key={stepIdx}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 0.22, ease: EASE_OUT }
                  }
                  className="text-page-title text-on-stage"
                >
                  {step.text}
                </motion.h1>
              </AnimatePresence>

              {/* Garis progres langkah & progres keseluruhan */}
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="h-2.5 w-full rounded-full bg-stage-well border border-stage-line overflow-hidden">
                  <div
                    style={{ width: `${stepPct}%` }}
                    className="h-full bg-stage-segar transition-[width] duration-150"
                  />
                </div>
                <p
                  className="text-[15px] text-on-stage-2 tabular"
                  aria-live="polite"
                >
                  {conditionMet
                    ? isBreath
                      ? `${breathWord}… ${remainingSec} detik lagi`
                      : `Tahan… ${remainingSec} detik lagi`
                    : "Ikuti arah gerakan di atas agar hitungan berjalan."}
                </p>
              </div>
            </div>
          </Stage>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYAR AKHIR SESI (M9 — bonus "+X%" melengkung ke tokoh Lega + RollingNumber naik)
  // =========================================================================
  if (phase === "done" && selected) {
    return (
      <div className="relative overflow-x-clip">
        <AccentVector
          variant="orbit"
          className="hidden xl:block absolute right-8 bottom-8 w-[180px] z-0"
        />
        <div className="relative z-10 mx-auto max-w-[760px] px-4 md:px-6 py-10 lg:py-16">
        <Stage ariaLabel="Sesi pemulihan selesai" batteryTerminal>
          <div className="flex flex-col items-center text-center gap-6 py-4">
            <div className="relative flex flex-col items-center">
              {/* M9: "+X%" melengkung naik lalu masuk ke tokoh */}
              {completedBoost > 0 && !reduced ? (
                <motion.span
                  initial={{ opacity: 0, y: 24, x: -36, scale: 0.85 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    y: [24, -18, -24, 6],
                    x: [-36, -12, 0, 0],
                    scale: [0.85, 1.1, 1, 0.7],
                  }}
                  transition={{ duration: 1.1, ease: EASE_OUT }}
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 z-20 font-display font-bold text-[24px] text-stage-segar tabular"
                >
                  +{completedBoost}%
                </motion.span>
              ) : null}

              <motion.div
                initial={reduced ? false : { scale: 0.94 }}
                animate={{ scale: 1 }}
                transition={reduced ? { duration: 0.01 } : SPRING_BOUNCY}
              >
                <Character
                  zone="Puncak"
                  fill={doneShownEnergy}
                  size={128}
                  expression="Lega"
                  breathing
                  onStage
                />
              </motion.div>
            </div>

            {/* RollingNumber naik dari energi saat tidur sebelum → sesudah */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-stage-label text-on-stage-2">
                Perkiraan saat tidur
              </span>
              <div className="flex items-baseline gap-3 tabular">
                <span className="text-stage-num text-on-stage">
                  <RollingNumber value={String(doneShownEnergy)} unit="%" />
                </span>
                {completedBoost > 0 ? (
                  <span className="text-[18px] font-medium text-stage-segar">
                    +{completedBoost}%
                  </span>
                ) : null}
              </div>

              <h1 className="text-page-title text-on-stage">
                {completedBoost > 0
                  ? `Energimu naik ${completedBoost}% jam ${formatHour(completedAtClock)}`
                  : "Sesi pemulihan selesai"}
              </h1>
              <p className="text-[16px] text-on-stage-2 max-w-[46ch]">
                {completedBoost > 0
                  ? `Protokol “${selected.title}” sudah tercatat di baterai hari ini.`
                  : "Bonus energi hari ini sudah mencapai batas maksimal 40%, tapi jeda tetap baik untuk tubuhmu."}
              </p>
            </div>

            {/* Konfirmasi sensor sudah mati (FR-12 & DESIGN 12) */}
            {selected.sensor_type !== "timer" ? (
              <div className="inline-flex items-center gap-2 text-[14px] text-on-stage-2 border border-stage-line rounded-full px-3.5 py-1.5">
                {selected.sensor_type === "camera" ? (
                  <>
                    <CameraOff
                      size={15}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                    <span>Kamera mati</span>
                  </>
                ) : (
                  <>
                    <MicOff
                      size={15}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                    <span>Mikrofon mati</span>
                  </>
                )}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/hari-ini"
                className="btn-press btn-trim inline-flex items-center justify-center h-12 px-6 rounded-full bg-on-stage text-stage font-medium text-[15px] no-underline whitespace-nowrap"
              >
                Kembali ke hari ini
              </Link>
              <Button
                variant="secondary"
                surface="stage"
                onClick={() => setPhase("idle")}
              >
                Sesi lain
              </Button>
            </div>
          </div>
        </Stage>
        </div>
      </div>
    );
  }

  // =========================================================================
  // KEADAAN AWAL: SPLIT 5+7 + VEKTOR ORBIT RUANG SEPI + AMBIENT PLAYER A7
  // =========================================================================
  return (
    <div className="relative overflow-x-clip">
      {/* Vektor kreatif ruang sepi (DESIGN 4.9): orbit murni di ruang kosong kiri luar panggung (tidak menumpuk kartu) */}
      <AccentVector
        variant="orbit"
        className="hidden xl:block absolute left-3 bottom-6 w-[132px] z-0"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-10 pb-16 flex flex-col gap-8">
        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Kiri 5 kolom: Kepala halaman + Panggung meter bonus 10 sel LED + 1 Tokoh */}
          <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <h1 className="text-page-title text-ink">
                Isi ulang <span className="font-normal text-ink-2">energi</span>
              </h1>
              <p className="text-[16px] text-ink-2 leading-[1.6] max-w-[46ch]">
                Sesi singkat sekitar 30 detik yang diverifikasi di perangkat.
                Energimu naik sesuai jenis sesi, maksimal {K.R_harian_max}% per
                hari.
              </p>
            </div>

            <Stage
              ariaLabel="Meter bonus pemulihan hari ini"
              className="flex-1 flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[14px] text-on-stage-2">
                    Bonus hari ini
                  </span>
                  <div className="flex items-baseline gap-2 tabular">
                    <span className="font-display font-bold text-[44px] leading-none text-on-stage">
                      <RollingNumber value={String(cappedUsed)} />
                    </span>
                    <span className="text-[16px] text-on-stage-2">
                      dari {K.R_harian_max}%
                    </span>
                  </div>
                  <p className="text-[14px] text-on-stage-2 pt-1">
                    Perkiraan saat tidur:{" "}
                    <strong className="font-medium text-on-stage tabular">
                      {Math.round(simResult.energyAtBed)}% (
                      {ZONE_LABEL[currentZone]})
                    </strong>
                  </p>
                </div>

                <div className="shrink-0">
                  <Character
                    zone={currentZone}
                    fill={simResult.energyAtBed}
                    size={104}
                    followCursor
                    breathing
                    onStage
                  />
                </div>
              </div>

              {/* Ringkasan riwayat pemulihan hari ini — radius tegas 4px (DESIGN 4.2) */}
              <div className="rounded-[4px] bg-stage-well border border-stage-line p-4 flex flex-col gap-2">
                {log.recovery_entries.length === 0 ? (
                  <>
                    <p className="text-[14px] font-medium text-on-stage">
                      Belum ada sesi selesai hari ini
                    </p>
                    <p className="text-[14px] text-on-stage-2 leading-[1.5]">
                      Satu sesi 30 detik menambah daya segera tanpa menyisakan
                      kafein saat waktu tidur.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[14px] font-medium text-on-stage">
                      Sesi tercatat hari ini ({log.recovery_entries.length})
                    </p>
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-on-stage-2 tabular">
                      {log.recovery_entries.slice(-3).map((entry, i) => (
                        <li key={`${entry.time}-${i}`}>
                          Jam {formatHour(entry.time)} ·{" "}
                          <span className="text-stage-segar font-medium">
                            +{entry.boost}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              {/* Meter bonus: 10 sel LED mendatar (tiap sel = 4% — FRONTEND.md 8.2 & DESIGN 12) */}
              <div className="flex flex-col gap-2.5">
                <div
                  role="progressbar"
                  aria-label="Bonus pemulihan harian"
                  aria-valuemin={0}
                  aria-valuemax={K.R_harian_max}
                  aria-valuenow={cappedUsed}
                  aria-valuetext={`${cappedUsed} dari ${K.R_harian_max} persen`}
                  className="flex items-center gap-1.5 h-12 rounded-[6px] bg-stage-well border border-stage-line p-2"
                >
                  {Array.from({ length: 10 }, (_, idx) => {
                    const active = idx < filledCells;
                    return (
                      <span
                        key={idx}
                        aria-hidden="true"
                        className={`flex-1 h-full rounded-[3px] transition-colors duration-[var(--dur-base)] ${
                          active
                            ? "bg-stage-segar cell-sheen cell-glow-segar"
                            : "bg-stage-tidur/50 border border-stage-line"
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[14px] text-on-stage-2 tabular">
                  <span>1 sel = 4% bonus</span>
                  <span>
                    {remainingCap === 0
                      ? "Batas harian penuh"
                      : `Sisa ruang +${remainingCap}%`}
                  </span>
                </div>
                {remainingCap === 0 ? (
                  <p className="text-[14px] text-on-stage-2">
                    Sesi tetap bisa dilakukan, bonus hari ini sudah penuh.
                  </p>
                ) : null}
              </div>
            </Stage>
          </div>

          {/* Kanan 7 kolom: Daftar sesi tanpa nomor indeks + Strip suara latar A7 */}
          <div className="col-span-4 md:col-span-8 lg:col-span-7 flex flex-col gap-5 justify-between">
            <Panel id="daftar-protokol" className="flex-1 flex flex-col">
              <div className="flex flex-col gap-4 flex-1">
                <h2 className="text-section-title text-ink">
                  Pilih sesi{" "}
                  <span className="font-normal text-ink-2">30 detik</span>
                </h2>

                <ul className="divide-y divide-border flex-1 flex flex-col justify-center">
                  {cms.recoveryProtocols.map((protocol, idx) => {
                    const isDone = doneProtocolIds.has(protocol.id);
                    const isPrimary = idx === firstUndoneIdx;
                    return (
                      <li
                        key={protocol.id}
                        className="min-h-[82px] py-3.5 flex items-center justify-between gap-3 sm:gap-4"
                      >
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-[4px] bg-bg border border-border inline-flex items-center justify-center shrink-0">
                            <ProtocolIcon category={protocol.category} />
                          </span>
                          <div className="min-w-0 flex flex-col gap-0.5">
                            <div className="flex items-center gap-2">
                              <p className="text-[16px] sm:text-[18px] font-medium text-ink leading-[1.25] clamp-2">
                                {protocol.title}
                              </p>
                              {isDone ? (
                                <Check
                                  size={16}
                                  strokeWidth={2}
                                  absoluteStrokeWidth
                                  className="text-ink-2 shrink-0"
                                  aria-label="Sudah dilakukan hari ini"
                                />
                              ) : null}
                            </div>
                            <p className="text-[14px] sm:text-[15px] text-ink-2 tabular">
                              {sensorLabel(protocol.sensor_type)} ·{" "}
                              {protocol.duration_sec} dtk · +
                              {protocol.energy_boost}%
                            </p>
                          </div>
                        </div>

                        <Button
                          variant={isPrimary ? "primary" : "secondary"}
                          onClick={() => handleChooseProtocol(protocol)}
                          className="shrink-0 !h-10 !px-3.5 sm:!h-11 sm:!px-5 text-[14px] sm:text-[15px]"
                        >
                          <span className="sm:hidden">Mulai</span>
                          <span className="hidden sm:inline">Mulai sesi</span>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Panel>

            {/* Strip Suara latar manusiawi dari A7 */}
            <AmbientPlayer />
          </div>
        </div>

        {/* Modal privasi FR-10 sebelum izin kamera/mikrofon + status menyiapkan sensor */}
        <Sheet
          open={
            (phase === "consent" || phase === "loading") && selected !== null
          }
          onOpenChange={(open) => {
            if (!open) {
              cleanupSensors();
              setPhase("idle");
            }
          }}
          title={selected ? `Mulai ${selected.title}` : "Izin sensor"}
          description="Pilih memakai sensor lokal atau mode pengatur waktu tanpa sensor."
        >
          {phase === "loading" && selected ? (
            <div className="rounded-[4px] bg-stage text-on-stage border border-stage-line py-10 px-5 flex flex-col items-center gap-3 text-center">
              <p className="text-[16px] font-medium text-on-stage">
                {selected.sensor_type === "camera"
                  ? "Menyiapkan kamera…"
                  : "Menyiapkan mikrofon…"}
              </p>
              <p className="text-[14px] text-on-stage-2 max-w-[38ch]">
                Jika sensor tidak tersedia, sesi otomatis beralih ke mode manual.
              </p>
            </div>
          ) : selected && selected.sensor_type !== "timer" ? (
            <PrivacyConsentView
              sensor={selected.sensor_type}
              purpose={
                selected.sensor_type === "camera"
                  ? `Kamera memverifikasi gerakan untuk “${selected.title}” secara lokal di perangkatmu.`
                  : `Mikrofon mendeteksi hembusan napas untuk “${selected.title}” secara lokal di perangkatmu.`
              }
              onAllow={() => void beginRunning(selected, false)}
              onUseManual={() => void beginRunning(selected, true)}
            />
          ) : null}
        </Sheet>
      </div>
    </div>
  );
}
