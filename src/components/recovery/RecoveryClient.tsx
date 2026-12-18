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
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Character } from "@/components/battery/Character";
import { AmbientPlayer } from "@/components/recovery/AmbientPlayer";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { Button } from "@/components/ui/Button";
import { EnergySplash, type SplashZone } from "@/components/ui/EnergySplash";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Sheet } from "@/components/ui/Sheet";
import { Stage } from "@/components/ui/Stage";
import { trackActivity } from "@/lib/activityLog";
import {
  betraRecoveryCheer,
  betraRecoveryDoneLine,
} from "@/lib/betraVoice";
import type { CmsRecoveryProtocol } from "@/lib/cms/fallback";
import { type Zone, zoneOf } from "@/lib/engine/engine";
import { currentClockWib, formatHour, ZONE_LABEL } from "@/lib/format";
import { zoneToAmbientZone } from "@/lib/ambient";
import { useLiveAmbientZone } from "@/lib/hooks/useLiveAmbientZone";
import { useTodaySimulation } from "@/lib/hooks/useTodaySimulation";
import { EASE_IN_OUT, EASE_OUT, SPRING_BOUNCY } from "@/lib/motion";
import {
  createFaceLandmarker,
  waitForVideoElement,
} from "@/lib/sensors/faceLandmarker";
import { extractHeadAngles } from "@/lib/sensors/fatigue";
import {
  type CameraErrorKind,
  cameraErrorMessage,
  classifyMediaError,
  type ManagedMediaStream,
  openCameraStream,
  openMicStream,
  reportCameraError,
} from "@/lib/sensors/mediaStream";
import { computeDbfs } from "@/lib/sensors/noise";
import { createPoseLandmarker } from "@/lib/sensors/poseLandmarker";
import {
  createShrugRepState,
  drawPoseOverlay,
  getPoseCoachingCue,
  type PoseOverlayColors,
  readPoseOverlayColors,
  type ShrugRepState,
  updateShrugRepState,
} from "@/lib/sensors/poseVerify";
import {
  computeRecoveryBonus,
  formatRecoveryCompletion,
  formatRecoveryPreview,
  type RecoveryBonusResult,
} from "@/lib/recoveryBonus";
import {
  createCameraHoldState,
  createExhaleTrackerState,
  type ExhaleTrackerState,
  isCameraTargetPresent,
  isStepConditionMet,
  type SensorReading,
  updateCameraHoldState,
  updateExhaleTracker,
} from "@/lib/sensors/recoveryVerify";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { useDayStore } from "@/lib/stores/dayStore";
import { useStatusStore } from "@/lib/stores/statusStore";

type SessionPhase =
  | "idle"
  | "consent"
  | "loading"
  | "camera_error"
  | "running"
  | "done";

const subscribeNoop = () => () => {};
const getClientTrue = () => true;
const getServerFalse = () => false;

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
  if (sensor === "camera" || sensor === "camera_pose") return "Kamera";
  if (sensor === "mic") return "Mikrofon";
  return "Pengatur waktu";
}

function isCameraSensor(sensor: CmsRecoveryProtocol["sensor_type"]): boolean {
  return sensor === "camera" || sensor === "camera_pose";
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
  const cms = useCmsStore((s) => s.cms);
  const addRecovery = useDayStore((s) => s.addRecovery);
  const showToast = useStatusStore((s) => s.showToast);
  const setDebug = useStatusStore((s) => s.setDebug);

  const {
    today,
    hasStoredLog,
    effectiveLog: log,
    K,
    result: simResult,
    zoneAtBed: currentZone,
  } = useTodaySimulation();

  const ambientZone = useLiveAmbientZone(zoneToAmbientZone(currentZone, "segar"));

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

  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientTrue,
    getServerFalse,
  );
  const [clockTick, setClockTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setClockTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);
  const nowClock = useMemo(() => {
    void clockTick;
    return isClient ? currentClockWib() : 12;
  }, [isClient, clockTick]);

  const [selected, setSelected] = useState<CmsRecoveryProtocol | null>(null);
  const [phase, setPhase] = useState<SessionPhase>("idle");
  const [cameraError, setCameraError] = useState<CameraErrorKind | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [hideVideo, setHideVideo] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [holdProgressSec, setHoldProgressSec] = useState(0);
  const [conditionMet, setConditionMet] = useState(false);
  const [cameraResetNotice, setCameraResetNotice] = useState(false);
  const [shrugReps, setShrugReps] = useState(0);
  const [poseCue, setPoseCue] = useState("Menyiapkan deteksi postur…");
  const [exhaleIntensity, setExhaleIntensity] = useState(0);
  const [completedBoost, setCompletedBoost] = useState(0);
  const [completedBonusResult, setCompletedBonusResult] =
    useState<RecoveryBonusResult | null>(null);
  const [completedAtClock, setCompletedAtClock] = useState(0);
  const [energyBeforeSession, setEnergyBeforeSession] = useState(0);
  const [doneShownEnergy, setDoneShownEnergy] = useState(0);
  const [stepJustDone, setStepJustDone] = useState(false);
  const prevStepIdxRef = useRef(0);

  // Kilas ekspresi Lega & ucapan semangat singkat setiap kali 1 langkah berhasil diselesaikan
  useEffect(() => {
    if (phase !== "running") {
      prevStepIdxRef.current = 0;
      const tOff = setTimeout(() => setStepJustDone(false), 0);
      return () => clearTimeout(tOff);
    }
    if (stepIdx > prevStepIdxRef.current) {
      prevStepIdxRef.current = stepIdx;
      const tOn = setTimeout(() => setStepJustDone(true), 0);
      const tOff = setTimeout(() => setStepJustDone(false), 950);
      return () => {
        clearTimeout(tOn);
        clearTimeout(tOff);
      };
    }
    prevStepIdxRef.current = stepIdx;
  }, [phase, stepIdx]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<ManagedMediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const readingRef = useRef<SensorReading>({});
  const landmarkerRef = useRef<{ close?: () => void } | null>(null);
  const attemptIdRef = useRef(0);
  const phaseRef = useRef<SessionPhase>(phase);
  const stepIdxRef = useRef(stepIdx);
  const effectiveManualRef = useRef(false);
  const reducedRef = useRef(Boolean(reduced));
  const shrugStateRef = useRef<ShrugRepState>(createShrugRepState());
  const exhaleStateRef = useRef<ExhaleTrackerState>(createExhaleTrackerState());
  const poseCueRef = useRef(poseCue);
  const poseColorsRef = useRef<PoseOverlayColors>(readPoseOverlayColors());

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    stepIdxRef.current = stepIdx;
    // Reset pelacak repetisi bahu & hembusan berkelanjutan tiap pindah langkah
    shrugStateRef.current = createShrugRepState();
    exhaleStateRef.current = createExhaleTrackerState();
  }, [stepIdx]);

  useEffect(() => {
    reducedRef.current = Boolean(reduced);
  }, [reduced]);

  // Sinkronkan warna overlay kerangka dengan token CSS saat tema berubah (tanpa hex di komponen)
  useEffect(() => {
    poseColorsRef.current = readPoseOverlayColors();
    if (typeof MutationObserver === "undefined" || typeof document === "undefined") {
      return;
    }
    const obs = new MutationObserver(() => {
      poseColorsRef.current = readPoseOverlayColors();
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => obs.disconnect();
  }, []);

  const cleanupSensors = useCallback(() => {
    attemptIdRef.current += 1;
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
      const isManual =
        effectiveManualRef.current || protocol.sensor_type === "timer";
      const bonusResult = computeRecoveryBonus({
        entries: log.recovery_entries,
        protocol,
        nowClock: clock,
        wakeHour: log.wake_hour,
        bedTime: log.target_bedtime,
        manual: isManual,
        K,
      });
      const before = Math.round(simResult.energyAtBed);
      setEnergyBeforeSession(before);
      setDoneShownEnergy(before);
      addRecovery(today, {
        time: clock,
        boost: bonusResult.boost,
        protocol_id: protocol.id,
        verified: !isManual,
      });
      setCompletedBoost(bonusResult.boost);
      setCompletedBonusResult(bonusResult);
      setCompletedAtClock(clock);
      setClockTick((t) => t + 1);
      setPhase("done");
      trackActivity({
        event: "action.recovery_complete",
        route: "/recovery",
        method: isManual ? "manual" : "sensor",
        code: protocol.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || undefined,
      });
      const completion = formatRecoveryCompletion(
        bonusResult,
        protocol.title,
        K.R_harian_max,
      );
      showToast(completion.toast);
    },
    [
      cleanupSensors,
      log.recovery_entries,
      log.wake_hour,
      log.target_bedtime,
      K,
      simResult.energyAtBed,
      addRecovery,
      today,
      showToast,
    ],
  );

  const failCamera = useCallback(
    (kind: CameraErrorKind) => {
      cleanupSensors();
      setCameraError(kind);
      setPhase("camera_error");
      reportCameraError("recovery", kind);
    },
    [cleanupSensors],
  );

  const beginRunning = useCallback(
    async (protocol: CmsRecoveryProtocol, useManual: boolean) => {
      cleanupSensors();
      const attemptId = ++attemptIdRef.current;
      setCameraError(null);
      let effectiveManual = useManual || protocol.sensor_type === "timer";
      effectiveManualRef.current = effectiveManual;
      setManualMode(effectiveManual);
      setStepIdx(0);
      stepIdxRef.current = 0;
      setHoldProgressSec(0);
      setConditionMet(false);
      setCameraResetNotice(false);
      setShrugReps(0);
      shrugStateRef.current = createShrugRepState();
      exhaleStateRef.current = createExhaleTrackerState();
      setPoseCue("Badanmu belum terlihat, mundur sedikit");
      poseCueRef.current = "Badanmu belum terlihat, mundur sedikit";
      poseColorsRef.current = readPoseOverlayColors();
      setHideVideo(false);
      setEnergyBeforeSession(Math.round(simResult.energyAtBed));
      trackActivity({
        event: "action.recovery_start",
        route: "/recovery",
        method: effectiveManual ? "manual" : "sensor",
        code: protocol.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || undefined,
      });

      if (!effectiveManual) {
        setPhase("loading");
      }

      if (!effectiveManual && protocol.sensor_type === "camera") {
        let managed: ManagedMediaStream;
        try {
          managed = await openCameraStream();
          if (attemptId !== attemptIdRef.current) {
            managed.stop();
            return;
          }
          streamRef.current = managed;
        } catch (err) {
          if (attemptId !== attemptIdRef.current) return;
          failCamera(classifyMediaError(err));
          return;
        }

        let landmarker: Awaited<ReturnType<typeof createFaceLandmarker>>["landmarker"];
        try {
          const loaded = await createFaceLandmarker();
          if (attemptId !== attemptIdRef.current) {
            loaded.landmarker.close?.();
            managed.stop();
            return;
          }
          landmarker = loaded.landmarker;
          landmarkerRef.current = landmarker;
        } catch {
          if (attemptId !== attemptIdRef.current) return;
          failCamera("model");
          return;
        }

        setPhase("running");
        const videoEl = await waitForVideoElement(() => videoRef.current);
        if (attemptId !== attemptIdRef.current) {
          managed.stop();
          return;
        }
        if (!videoEl || !streamRef.current) {
          failCamera("unknown");
          return;
        }

        videoEl.srcObject = managed.stream;
        try {
          await videoEl.play();
        } catch (err) {
          if (attemptId !== attemptIdRef.current) return;
          if ((err as { name?: string } | null)?.name === "AbortError") {
            await new Promise((r) => setTimeout(r, 120));
            if (attemptId !== attemptIdRef.current) return;
            try {
              await videoEl.play();
            } catch (retryErr) {
              failCamera(classifyMediaError(retryErr));
              return;
            }
          } else {
            failCamera(classifyMediaError(err));
            return;
          }
        }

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
              const pts = res.faceLandmarks?.[0];
              const faceDetected = Boolean(pts && pts.length > 0);
              if (faceDetected) {
                const mat = res.facialTransformationMatrixes?.[0]?.data;
                const angles = mat ? extractHeadAngles(mat) : { yawDeg: 0, pitchDeg: 0 };
                const blendshapes: Record<string, number> = {};
                for (const c of res.faceBlendshapes?.[0]?.categories ?? []) {
                  blendshapes[c.categoryName] = c.score;
                }
                const lastBlinkAvg =
                  ((blendshapes.eyeBlinkLeft ?? 0) + (blendshapes.eyeBlinkRight ?? 0)) / 2;
                const lastEyeLookUpAvg =
                  ((blendshapes.eyeLookUpLeft ?? 0) + (blendshapes.eyeLookUpRight ?? 0)) / 2;
                readingRef.current = {
                  faceDetected: true,
                  yawDeg: angles.yawDeg,
                  pitchDeg: angles.pitchDeg,
                  blendshapes,
                };
                setDebug({
                  lastYawDeg: angles.yawDeg,
                  lastPitchDeg: angles.pitchDeg,
                  lastBlinkAvg,
                  lastEyeLookUpAvg,
                });
              } else {
                readingRef.current = { faceDetected: false };
              }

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
        return;
      }

      if (!effectiveManual && protocol.sensor_type === "camera_pose") {
        let managed: ManagedMediaStream;
        try {
          managed = await openCameraStream();
          if (attemptId !== attemptIdRef.current) {
            managed.stop();
            return;
          }
          streamRef.current = managed;
        } catch (err) {
          if (attemptId !== attemptIdRef.current) return;
          failCamera(classifyMediaError(err));
          return;
        }

        let landmarker: Awaited<ReturnType<typeof createPoseLandmarker>>["landmarker"];
        try {
          const loaded = await createPoseLandmarker();
          if (attemptId !== attemptIdRef.current) {
            loaded.landmarker.close?.();
            managed.stop();
            return;
          }
          landmarker = loaded.landmarker;
          landmarkerRef.current = landmarker;
        } catch {
          if (attemptId !== attemptIdRef.current) return;
          failCamera("model");
          return;
        }

        setPhase("running");
        const videoEl = await waitForVideoElement(() => videoRef.current);
        if (attemptId !== attemptIdRef.current) {
          managed.stop();
          return;
        }
        if (!videoEl || !streamRef.current) {
          failCamera("unknown");
          return;
        }

        videoEl.srcObject = managed.stream;
        try {
          await videoEl.play();
        } catch (err) {
          if (attemptId !== attemptIdRef.current) return;
          if ((err as { name?: string } | null)?.name === "AbortError") {
            await new Promise((r) => setTimeout(r, 120));
            if (attemptId !== attemptIdRef.current) return;
            try {
              await videoEl.play();
            } catch (retryErr) {
              failCamera(classifyMediaError(retryErr));
              return;
            }
          } else {
            failCamera(classifyMediaError(err));
            return;
          }
        }

        poseColorsRef.current = readPoseOverlayColors();
        let lastDetect = 0;
        let lastDetectTs = -1;

        const loopPose = (now: number) => {
          const curVideo = videoRef.current;
          if (!curVideo || !streamRef.current) return;
          if (
            curVideo.readyState >= 2 &&
            curVideo.videoWidth > 0 &&
            curVideo.videoHeight > 0 &&
            now - lastDetect >= 33
          ) {
            lastDetect = now;
            try {
              const ts = Math.max(lastDetectTs + 1, Math.floor(now));
              lastDetectTs = ts;
              const res = landmarker.detectForVideo(curVideo, ts);
              const landmarks = res.landmarks?.[0];
              const curStep =
                protocol.steps[stepIdxRef.current] ?? protocol.steps[0];

              if (curStep.check.type === "shoulder_shrug_reps") {
                const prevReps = shrugStateRef.current.reps;
                const nextState = updateShrugRepState(
                  shrugStateRef.current,
                  landmarks,
                  now,
                );
                shrugStateRef.current = nextState;
                if (nextState.reps !== prevReps) {
                  setShrugReps(nextState.reps);
                }
              }

              readingRef.current = {
                poseLandmarks: landmarks,
                shrugReps: shrugStateRef.current.reps,
              };

              const metNow = isStepConditionMet(
                curStep,
                readingRef.current,
                false,
              );
              const nextCue = getPoseCoachingCue(
                curStep,
                landmarks,
                metNow,
                shrugStateRef.current,
              );
              if (nextCue !== poseCueRef.current) {
                poseCueRef.current = nextCue;
                setPoseCue(nextCue);
              }

              const canvas = canvasRef.current;
              if (canvas) {
                drawPoseOverlay({
                  canvas,
                  videoWidth: curVideo.videoWidth,
                  videoHeight: curVideo.videoHeight,
                  landmarks,
                  step: curStep,
                  conditionMet: metNow,
                  colors: poseColorsRef.current,
                  nowMs: now,
                  lastRepAtMs: shrugStateRef.current.lastRepAtMs,
                  reducedMotion: reducedRef.current,
                });
              }
            } catch {
              // Lewati frame bermasalah
            }
          }
          rafRef.current = requestAnimationFrame(loopPose);
        };
        rafRef.current = requestAnimationFrame(loopPose);
        return;
      }

      if (!effectiveManual && protocol.sensor_type === "mic") {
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

          const sampleMic = (now: number) => {
            if (!streamRef.current) return;
            analyser.getFloatTimeDomainData(buf);
            const dbfs = computeDbfs(buf);
            if (initFrames < 10) {
              baseline = (baseline * initFrames + dbfs) / (initFrames + 1);
              initFrames += 1;
            }
            const curStep =
              protocol.steps[stepIdxRef.current] ?? protocol.steps[0];
            if (curStep.check.type === "mic_exhale") {
              const threshold = curStep.check.min_db_above_baseline ?? 10;
              exhaleStateRef.current = updateExhaleTracker(
                exhaleStateRef.current,
                dbfs - baseline >= threshold,
                now,
              );
            } else if (exhaleStateRef.current.startedAtMs !== null) {
              exhaleStateRef.current = createExhaleTrackerState();
            }
            readingRef.current = {
              micDbfs: dbfs,
              micBaselineDbfs: baseline,
              micExhaleSustained: exhaleStateRef.current.sustained,
              micExhaleDurationMs: exhaleStateRef.current.sustainedMs,
            };
            setExhaleIntensity(
              Math.max(0, Math.min(1, (dbfs - baseline) / 18)),
            );
            rafRef.current = requestAnimationFrame(sampleMic);
          };
          rafRef.current = requestAnimationFrame(sampleMic);
        } catch {
          cleanupSensors();
          effectiveManual = true;
          effectiveManualRef.current = true;
          setManualMode(true);
        }
      }

      setPhase("running");
    },
    [cleanupSensors, failCamera, simResult.energyAtBed, setDebug],
  );

  // Interval verifikasi langkah (tiap 200ms)
  useEffect(() => {
    if (phase !== "running" || !selected) return;
    const step = selected.steps[stepIdx];
    if (!step) return;

    let acc = 0;
    let camHold = createCameraHoldState();
    const isPoseRepsStep =
      step.check.type === "shoulder_shrug_reps" && !manualMode;
    const isCameraHoldStep =
      !manualMode &&
      !isPoseRepsStep &&
      step.check.type !== "timer" &&
      isCameraSensor(selected.sensor_type);
    const isMicExhaleStep = !manualMode && step.check.type === "mic_exhale";
    let repDoneTicks = 0;

    tickRef.current = setInterval(() => {
      const nowMs = Date.now();
      const met = isStepConditionMet(step, readingRef.current, manualMode);
      setConditionMet(met);

      if (isPoseRepsStep) {
        const target = Math.max(1, step.check.count ?? 5);
        const curReps = Math.min(target, readingRef.current.shrugReps ?? 0);
        setHoldProgressSec((curReps / target) * step.hold_sec);
        if (met) {
          repDoneTicks += 1;
          // Jeda singkat 400ms agar angka "5 dari 5" dan 5 sel menyala terbaca sebelum lanjut
          if (repDoneTicks >= 2) {
            if (tickRef.current) {
              clearInterval(tickRef.current);
              tickRef.current = null;
            }
            if (stepIdx + 1 >= selected.steps.length) {
              finishSession(selected);
            } else {
              shrugStateRef.current = createShrugRepState();
              setShrugReps(0);
              setHoldProgressSec(0);
              setStepIdx((prev) => prev + 1);
            }
          }
        }
        return;
      }

      if (isCameraHoldStep) {
        const present = isCameraTargetPresent(step, readingRef.current);
        camHold = updateCameraHoldState(camHold, present, met, nowMs, 0.2);
        setCameraResetNotice(camHold.wasReset);
        setHoldProgressSec(Math.min(step.hold_sec, camHold.holdSec));
        if (camHold.holdSec >= step.hold_sec) {
          if (tickRef.current) {
            clearInterval(tickRef.current);
            tickRef.current = null;
          }
          if (stepIdx + 1 >= selected.steps.length) {
            finishSession(selected);
          } else {
            setCameraResetNotice(false);
            setHoldProgressSec(0);
            setStepIdx((prev) => prev + 1);
          }
        }
        return;
      }

      if (met) {
        if (isMicExhaleStep) {
          const sustainedSec =
            (readingRef.current.micExhaleDurationMs ?? 0) / 1000;
          acc = Math.max(acc + 0.2, Math.min(step.hold_sec, sustainedSec));
        } else {
          acc += 0.2;
        }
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
    const runningBonus = computeRecoveryBonus({
      entries: log.recovery_entries,
      protocol: selected,
      nowClock,
      wakeHour: log.wake_hour,
      bedTime: log.target_bedtime,
      manual: manualMode || selected.sensor_type === "timer",
      K,
    });
    const potentialGain = runningBonus.boost;
    const liveGain = Math.round(potentialGain * overallProgress);
    const liveCharFill = Math.min(100, energyBeforeSession + liveGain);
    const liveCharZone = zoneOf(liveCharFill, K);

    const isBreath = selected.category === "breathing";
    const isExhaleStep = step.check.type === "mic_exhale";
    const isPoseProtocol = selected.sensor_type === "camera_pose";
    const isRepsStep = step.check.type === "shoulder_shrug_reps" && !manualMode;
    const targetReps = Math.max(1, step.check.count ?? 5);
    const shownReps = Math.min(targetReps, shrugReps);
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
              {!manualMode && isCameraSensor(selected.sensor_type) ? (
                <>
                  <div className="relative w-full aspect-[4/3] rounded-[4px] overflow-hidden bg-stage-well border border-stage-line">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover scale-x-[-1] ${
                        hideVideo ? "opacity-0" : "opacity-100"
                      }`}
                    />
                    {/* Overlay landmark wajah / kerangka tubuh atas (FR-12, tetap tampil saat video disembunyikan) */}
                    <canvas
                      ref={canvasRef}
                      width={480}
                      height={360}
                      aria-hidden="true"
                      className={`absolute inset-0 w-full h-full scale-x-[-1] pointer-events-none ${
                        isPoseProtocol ? "" : "object-cover"
                      }`}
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
                      <div
                        className={`pointer-events-none absolute inset-x-0 p-3 text-center ${
                          isPoseProtocol
                            ? "bottom-2"
                            : "inset-0 flex items-center justify-center p-4"
                        }`}
                      >
                        <p className="text-[14px] text-on-stage-2 max-w-[34ch] mx-auto">
                          {isPoseProtocol
                            ? "Video disembunyikan. Kerangka dibaca lokal di perangkatmu."
                            : "Video disembunyikan. Gerakan tetap diverifikasi lokal di perangkatmu."}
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
                        className="text-[28px] font-display font-bold text-on-stage leading-none tracking-[-0.02em]"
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
              {/* Baris atas kanan: Tokoh tunggal yang terisi pelan + Hitung mundur besar / Counter reps */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-stage-line">
                <div className="flex flex-col gap-1.5 min-w-0">
                  {isRepsStep ? (
                    <>
                      <span className="text-[14px] text-on-stage-2">
                        Hitungan angkat bahu
                      </span>
                      <div className="flex items-baseline gap-2 tabular">
                        <span className="font-display font-bold text-[48px] leading-none tracking-[-0.03em] text-on-stage">
                          <RollingNumber value={String(shownReps)} />
                        </span>
                        <span className="text-[20px] font-medium text-on-stage-2">
                          dari {targetReps}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="flex items-center gap-1.5 pt-1"
                      >
                        {Array.from({ length: targetReps }, (_, i) => {
                          const lit = i < shownReps;
                          return (
                            <span
                              key={i}
                              className={`h-2.5 w-7 rounded-[2px] border transition-colors duration-[var(--dur-select)] ${
                                lit
                                  ? "bg-stage-segar border-stage-segar"
                                  : "bg-stage-well border-stage-line"
                              }`}
                            />
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="text-[14px] text-on-stage-2">
                        Sisa waktu langkah
                      </span>
                      <span className="font-display font-bold text-[48px] leading-none tracking-[-0.03em] text-on-stage tabular">
                        <RollingNumber value={String(remainingSec)} unit="d" />
                      </span>
                    </>
                  )}
                  <span className="text-[14px] text-stage-segar font-medium tabular pt-0.5">
                    {potentialGain > 0
                      ? `Terisi +${liveGain} dari +${potentialGain}%${manualMode && selected.sensor_type !== "timer" ? " · tanpa sensor" : ""}`
                      : runningBonus.reasonCode === "di_luar_jam_bangun"
                        ? "Mode relaksasi · di luar jam bangun"
                        : runningBonus.reasonCode === "terlalu_dekat"
                          ? "Mode relaksasi · jeda belum 20 menit"
                          : "Mode relaksasi · batas harian penuh"}
                  </span>
                </div>

                <div className="shrink-0">
                  <motion.div
                    animate={
                      stepJustDone && !reduced
                        ? { y: [0, -5, 0], scale: [1, 1.04, 1] }
                        : { y: 0, scale: 1 }
                    }
                    transition={{ duration: 0.42, ease: EASE_OUT }}
                  >
                    <Character
                      zone={liveCharZone}
                      fill={liveCharFill}
                      size={96}
                      expression={
                        stepJustDone || overallProgress >= 0.85
                          ? "Lega"
                          : undefined
                      }
                      breathing
                      onStage
                    />
                  </motion.div>
                </div>
              </div>

              {/* Balon semangat langsung dari Betra selama sesi berlangsung */}
              {(() => {
                const cheer = betraRecoveryCheer({
                  protocolId: selected.id,
                  category: selected.category,
                  stepIdx,
                  totalSteps,
                  conditionMet,
                  isRepsStep,
                  reps: shownReps,
                  targetReps,
                  justAdvancedStep: stepJustDone,
                });
                return (
                  <div
                    aria-live="polite"
                    className={`rounded-[4px] border px-3.5 py-2 text-[14px] leading-[1.45] transition-colors ${
                      stepJustDone || conditionMet
                        ? "bg-stage-well border-stage-segar/40 text-on-stage"
                        : "bg-stage-well/70 border-stage-line text-on-stage-2"
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p
                        key={cheer}
                        initial={reduced ? false : { opacity: 0, y: 3 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -3 }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.16, ease: EASE_OUT }
                        }
                      >
                        <span className="font-medium text-stage-segar">Betra:</span>{" "}
                        {cheer}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                );
              })()}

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

              {/* Garis progres langkah & petunjuk langsung */}
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="h-2.5 w-full rounded-full bg-stage-well border border-stage-line overflow-hidden">
                  <div
                    style={{ width: `${stepPct}%` }}
                    className="h-full bg-stage-segar transition-[width] duration-150"
                  />
                </div>
                {isPoseProtocol && !manualMode ? (
                  <div className="min-h-[24px]" aria-live="polite">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p
                        key={poseCue}
                        initial={reduced ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -4 }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.18, ease: EASE_OUT }
                        }
                        className={`text-[15px] tabular ${
                          conditionMet
                            ? "text-stage-segar font-medium"
                            : "text-on-stage-2"
                        }`}
                      >
                        {poseCue}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                ) : (
                  <p
                    className="text-[15px] text-on-stage-2 tabular"
                    aria-live="polite"
                  >
                    {cameraResetNotice && !conditionMet
                      ? "Wajah tidak terlihat lebih dari 2 detik, hitungan diulang dari awal."
                      : conditionMet
                        ? isBreath
                          ? `${breathWord}… ${remainingSec} detik lagi`
                          : `Tahan… ${remainingSec} detik lagi`
                        : isExhaleStep && !manualMode
                          ? "Hembuskan perlahan dan terus-menerus minimal 1,5 detik."
                          : step.check.type === "blendshape" &&
                              step.check.name === "eyeLookUp" &&
                              !manualMode
                            ? "Arahkan bola mata ke tepi atas layar atau langit-langit."
                            : step.check.type === "blendshape" &&
                                (step.check.name === "eyeLookOut" ||
                                  step.check.name === "eyeLookIn") &&
                                !manualMode
                              ? "Lirik penuh ke samping tanpa menolehkan kepala."
                              : step.check.type === "blendshape" &&
                                  step.check.name === "eyeBlink" &&
                                  !manualMode
                                ? "Pejamkan kedua mata dengan rileks."
                                : "Ikuti arah gerakan di atas agar hitungan berjalan."}
                  </p>
                )}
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
    const doneZone: Zone = zoneOf(doneShownEnergy);
    const doneSplashZone: SplashZone =
      doneZone === "Puncak"
        ? "segar"
        : doneZone === "Stabil"
          ? "cukup"
          : doneZone === "Rendah"
            ? "lelah"
            : "habis";
    return (
      <div className="relative overflow-hidden">
        {/* Percikan energi (DESIGN 4.9): muncul sekali (scale 0.9→1, 400ms) lalu bergerak pelan, sesuai zona energi baru */}
        <EnergySplash
          zone={doneSplashZone}
          seed={53}
          entrance
          className="absolute -top-4 -right-6 md:right-6 lg:right-[10%] w-[50vw] max-w-[200px] md:max-w-none md:w-[250px] z-0"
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

              {/* Percikan micro-sparks LED halus (6 titik token --stage-segar, bukan konfeti) */}
              {!reduced ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
                >
                  {[
                    { x: -46, y: -44, d: 0.04 },
                    { x: 48, y: -40, d: 0.08 },
                    { x: -58, y: -8, d: 0.12 },
                    { x: 58, y: -12, d: 0.1 },
                    { x: -26, y: -56, d: 0.06 },
                    { x: 28, y: -54, d: 0.14 },
                  ].map((sp, i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                      animate={{
                        opacity: [0, 0.9, 0],
                        x: sp.x,
                        y: sp.y,
                        scale: [0.4, 1.15, 0.5],
                      }}
                      transition={{
                        duration: 0.78,
                        delay: sp.d,
                        ease: EASE_OUT,
                      }}
                      className="absolute w-1.5 h-1.5 rounded-[1px] bg-stage-segar"
                    />
                  ))}
                </div>
              ) : null}

              <motion.div
                initial={reduced ? false : { scale: 0.92, y: 6 }}
                animate={
                  reduced
                    ? { scale: 1, y: 0 }
                    : { scale: [0.92, 1.04, 1], y: [6, -8, 0] }
                }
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

            {/* Balon semangat personal dari Betra setelah sesi berhasil */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.24, delay: 0.14, ease: EASE_OUT }
              }
              className="rounded-[4px] border border-stage-segar/35 bg-stage-well px-4 py-2.5 text-[15px] text-on-stage max-w-[44ch] leading-[1.5]"
            >
              <span className="font-medium text-stage-segar">Betra:</span>{" "}
              {betraRecoveryDoneLine({
                protocolId: selected.id,
                category: selected.category,
                boost: completedBoost,
                remainingCap,
                doneCountToday: log.recovery_entries.length,
              })}
            </motion.div>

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
                {completedBonusResult
                  ? formatRecoveryCompletion(
                      completedBonusResult,
                      selected.title,
                      K.R_harian_max,
                    ).detail
                  : completedBoost > 0
                    ? `Protokol “${selected.title}” sudah tercatat di baterai hari ini.`
                    : `Sesi selesai. Bonus harian sudah mencapai batas ${K.R_harian_max}%.`}
              </p>
            </div>

            {/* Konfirmasi sensor sudah mati (FR-12 & DESIGN 12) */}
            {selected.sensor_type !== "timer" ? (
              <div className="inline-flex items-center gap-2 text-[14px] text-on-stage-2 border border-stage-line rounded-full px-3.5 py-1.5">
                {isCameraSensor(selected.sensor_type) ? (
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
  // KEADAAN AWAL: SPLIT 5+7 SEIMBANG + STRIP SUARA LATAR 12 KOLOM (A7)
  // =========================================================================
  return (
    <div className="relative overflow-x-clip">
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-10 pb-16 flex flex-col gap-6 lg:gap-8">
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
                    {hasStoredLog ? (
                      <>
                        Perkiraan saat tidur:{" "}
                        <strong className="font-medium text-on-stage tabular">
                          {Math.round(simResult.energyAtBed)}% (
                          {ZONE_LABEL[currentZone]})
                        </strong>
                      </>
                    ) : (
                      <>
                        Belum ada catatan hari ini.{" "}
                        <Link
                          href="/hari-ini"
                          className="text-on-stage underline underline-offset-4"
                        >
                          Isi kondisi hari ini
                        </Link>
                      </>
                    )}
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
                      {log.recovery_entries.slice(-3).map((entry, i) => {
                        const kindLabel =
                          entry.kind === "nap"
                            ? `Tidur siang ${entry.minutes ?? 20} mnt · ${formatHour(entry.time)}`
                            : entry.kind === "walk"
                              ? `Jalan kaki ${entry.minutes ?? 15} mnt · ${formatHour(entry.time)}`
                              : `Jam ${formatHour(entry.time)}`;
                        return (
                          <li key={`${entry.time}-${i}`}>
                            {kindLabel} ·{" "}
                            {entry.boost > 0 ? (
                              <span className="text-stage-segar font-medium">
                                +{entry.boost}%
                              </span>
                            ) : (
                              <span className="text-on-stage-2">Relaksasi</span>
                            )}
                            {entry.kind !== "nap" &&
                            entry.kind !== "walk" &&
                            entry.verified === false
                              ? " · manual"
                              : ""}
                          </li>
                        );
                      })}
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
                  <span>
                    1 sel ={" "}
                    {Number.isInteger(K.R_harian_max / 10)
                      ? K.R_harian_max / 10
                      : (K.R_harian_max / 10).toFixed(1).replace(".", ",")}
                    % bonus
                  </span>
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

          {/* Kanan 7 kolom: Daftar sesi tanpa nomor indeks — sejajar impas dengan panggung kiri */}
          <div className="col-span-4 md:col-span-8 lg:col-span-7 flex flex-col">
            <Panel
              id="daftar-protokol"
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="recovery-protocols"
              className="flex-1 flex flex-col"
            >
              <div className="flex flex-col gap-4 flex-1">
                <h2 className="text-section-title text-ink">
                  Pilih sesi{" "}
                  <span className="font-normal text-ink-2">30 detik</span>
                </h2>

                <ul className="divide-y divide-border flex-1 flex flex-col justify-center">
                  {cms.recoveryProtocols.map((protocol, idx) => {
                    const isDone = doneProtocolIds.has(protocol.id);
                    const isPrimary = idx === firstUndoneIdx;
                    const preview = computeRecoveryBonus({
                      entries: log.recovery_entries,
                      protocol,
                      nowClock,
                      wakeHour: log.wake_hour,
                      bedTime: log.target_bedtime,
                      manual: protocol.sensor_type === "timer",
                      K,
                    });
                    const previewText = formatRecoveryPreview(preview);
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
                              {protocol.duration_sec} dtk
                            </p>
                            <p
                              className={`text-[14px] tabular ${
                                preview.boost > 0
                                  ? "text-ink font-medium"
                                  : "text-ink-2"
                              }`}
                            >
                              {previewText}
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
          </div>
        </div>

        {/* Strip Suara latar lebar penuh 12 kolom di bawah baris utama agar kedua kolom atas seimbang */}
        <AmbientPlayer />

        {/* Modal privasi FR-10 sebelum izin kamera/mikrofon + status menyiapkan & error kamera */}
        <Sheet
          open={
            (phase === "consent" ||
              phase === "loading" ||
              phase === "camera_error") &&
            selected !== null
          }
          onOpenChange={(open) => {
            if (!open) {
              cleanupSensors();
              setCameraError(null);
              setPhase("idle");
            }
          }}
          title={selected ? `Mulai ${selected.title}` : "Izin sensor"}
          description="Pilih memakai sensor lokal atau mode pengatur waktu tanpa sensor."
        >
          {phase === "loading" && selected ? (
            <div className="rounded-[4px] bg-stage text-on-stage border border-stage-line py-10 px-5 flex flex-col items-center gap-3 text-center">
              <p className="text-[16px] font-medium text-on-stage">
                {isCameraSensor(selected.sensor_type)
                  ? "Menyiapkan kamera…"
                  : "Menyiapkan mikrofon…"}
              </p>
              <p className="text-[14px] text-on-stage-2 max-w-[38ch]">
                Memuat pratinjau sensor dan model deteksi secara lokal di perangkatmu.
              </p>
            </div>
          ) : phase === "camera_error" && selected && cameraError ? (
            <div className="flex flex-col gap-4">
              <div
                role="alert"
                data-camera-error={cameraError}
                className="rounded-[4px] bg-stage text-on-stage border border-stage-line px-5 py-8 flex flex-col items-center gap-3 text-center"
              >
                <CameraOff
                  size={28}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  className="text-accent"
                  aria-hidden="true"
                />
                <p className="text-[15px] text-on-stage leading-[1.55] max-w-[40ch]">
                  {cameraErrorMessage(cameraError)}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="secondary"
                  onClick={() => void beginRunning(selected, true)}
                >
                  Lanjut tanpa kamera
                </Button>
                <Button
                  variant="primary"
                  onClick={() => void beginRunning(selected, false)}
                >
                  Coba lagi
                </Button>
              </div>
            </div>
          ) : selected && selected.sensor_type !== "timer" ? (
            <PrivacyConsentView
              sensor={isCameraSensor(selected.sensor_type) ? "camera" : "mic"}
              purpose={
                selected.sensor_type === "camera_pose"
                  ? "Kamera membaca posisi bahu dan tangan secara lokal di perangkatmu."
                  : selected.sensor_type === "camera"
                    ? `Kamera memverifikasi gerakan untuk “${selected.title}” secara lokal di perangkatmu.`
                    : `Mikrofon mendeteksi hembusan napas untuk “${selected.title}” secara lokal di perangkatmu.`
              }
              manualLabel="Tanpa sensor · bonus setengah"
              onAllow={() => void beginRunning(selected, false)}
              onUseManual={() => void beginRunning(selected, true)}
            />
          ) : null}
        </Sheet>
      </div>
    </div>
  );
}
