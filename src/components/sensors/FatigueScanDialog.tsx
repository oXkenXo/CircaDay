"use client";

import { CameraOff, Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { Button } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Sheet } from "@/components/ui/Sheet";
import { Slider } from "@/components/ui/Slider";
import { trackActivity } from "@/lib/activityLog";
import { currentClockWib } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import {
  createFaceLandmarker,
  type FaceLandmarkerInstance,
  waitForVideoElement,
} from "@/lib/sensors/faceLandmarker";
import {
  computeFatigueFromFrames,
  extractHeadAngles,
  type FatigueFrameSample,
  fatigueSummarySentence,
} from "@/lib/sensors/fatigue";
import {
  type CameraErrorKind,
  cameraErrorMessage,
  classifyMediaError,
  type ManagedMediaStream,
  openCameraStream,
  reportCameraError,
} from "@/lib/sensors/mediaStream";
import {
  classifyWorkPosture,
  type WorkPostureFrame,
  type WorkPostureResult,
} from "@/lib/sensors/workMode";
import { useDayStore } from "@/lib/stores/dayStore";
import { useStatusStore } from "@/lib/stores/statusStore";

interface FatigueScanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  onCompleted?: () => void;
}

type ScanStage =
  | "consent"
  | "loading"
  | "scanning"
  | "error"
  | "retry"
  | "result"
  | "manual";

const SCAN_DURATION_SEC = 10;

export function FatigueScanDialog({
  open,
  onOpenChange,
  date,
  onCompleted,
}: FatigueScanDialogProps) {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<ScanStage>("consent");
  const [cameraError, setCameraError] = useState<CameraErrorKind | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(SCAN_DURATION_SEC);
  const [hideVideo, setHideVideo] = useState(false);
  const [resultScore, setResultScore] = useState<number>(40);
  const [postureResult, setPostureResult] = useState<WorkPostureResult | null>(null);
  const [manualScore, setManualScore] = useState<number>(45);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<ManagedMediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const landmarkerRef = useRef<{ close?: () => void } | null>(null);
  const attemptIdRef = useRef(0);

  const setFatigue = useDayStore((s) => s.setFatigue);
  const setDebug = useStatusStore((s) => s.setDebug);
  const showToast = useStatusStore((s) => s.showToast);

  const cleanupMedia = useCallback(() => {
    attemptIdRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.stop();
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (landmarkerRef.current?.close) {
      try {
        landmarkerRef.current.close();
      } catch {
        // Abaikan
      }
      landmarkerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!open) {
      cleanupMedia();
      return;
    }

    const onVisChange = () => {
      if (document.visibilityState === "hidden") {
        cleanupMedia();
        onOpenChange(false);
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisChange);
      cleanupMedia();
    };
  }, [open, cleanupMedia, onOpenChange]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      cleanupMedia();
    } else {
      setStage("consent");
      setCameraError(null);
      setSecondsLeft(SCAN_DURATION_SEC);
      setHideVideo(false);
      setPostureResult(null);
    }
    onOpenChange(nextOpen);
  };

  const failCamera = (kind: CameraErrorKind) => {
    cleanupMedia();
    setCameraError(kind);
    setStage("error");
    reportCameraError("fatigue_scan", kind);
  };

  const startCameraScan = async () => {
    cleanupMedia();
    const attemptId = ++attemptIdRef.current;
    setCameraError(null);
    setStage("loading");
    setSecondsLeft(SCAN_DURATION_SEC);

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

    // Muat MediaPipe FaceLandmarker secara lazy (dipisahkan dari error kamera)
    let landmarker: FaceLandmarkerInstance | null = null;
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

    setStage("scanning");

    // Tunggu elemen video mount agar aman pada perangkat lambat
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
      // Coba ulang sekali bila AbortError transien saat DOM baru mount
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

    const frames: FatigueFrameSample[] = [];
    const postureFrames: WorkPostureFrame[] = [];
    const startedAt = performance.now();
    let lastSampleTime = 0;
    let lastDetectTs = -1;
    let frameCounter = 0;
    let fpsWindowStart = startedAt;

    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((performance.now() - startedAt) / 1000);
      const rem = Math.max(0, SCAN_DURATION_SEC - elapsed);
      setSecondsLeft(rem);

      if (elapsed >= SCAN_DURATION_SEC) {
        cleanupMedia();
        const summary = computeFatigueFromFrames(frames, SCAN_DURATION_SEC);
        if (!summary.valid) {
          setStage("retry");
          return;
        }
        const posture = classifyWorkPosture(postureFrames);
        setPostureResult(posture.valid ? posture : null);
        setResultScore(summary.score);
        setFatigue(date, summary.score, currentClockWib());
        trackActivity({
          event: "action.fatigue_scan",
          route: "/hari-ini",
          method: "sensor",
        });
        setStage("result");
        onCompleted?.();
      }
    }, 250);

    const loop = (now: number) => {
      if (!streamRef.current || !videoRef.current || !landmarker) return;

      frameCounter += 1;
      if (now - fpsWindowStart >= 1000) {
        setDebug({ fps: frameCounter });
        frameCounter = 0;
        fpsWindowStart = now;
      }

      if (
        videoRef.current.readyState >= 2 &&
        videoRef.current.videoWidth > 0 &&
        videoRef.current.videoHeight > 0 &&
        now - lastSampleTime >= 45
      ) {
        lastSampleTime = now;
        try {
          const ts = Math.max(lastDetectTs + 1, Math.floor(now));
          lastDetectTs = ts;
          const detection = landmarker.detectForVideo(videoRef.current, ts);
          const hasFace = Boolean(
            detection.faceLandmarks && detection.faceLandmarks.length > 0,
          );

          const shapes = detection.faceBlendshapes?.[0]?.categories ?? [];
          const byName = new Map(shapes.map((c) => [c.categoryName, c.score]));
          const eyeBlinkAvg =
            ((byName.get("eyeBlinkLeft") ?? 0) +
              (byName.get("eyeBlinkRight") ?? 0)) /
            2;
          const eyeSquintAvg =
            ((byName.get("eyeSquintLeft") ?? 0) +
              (byName.get("eyeSquintRight") ?? 0)) /
            2;
          const browDownAvg =
            ((byName.get("browDownLeft") ?? 0) +
              (byName.get("browDownRight") ?? 0)) /
            2;
          const jawOpen = byName.get("jawOpen") ?? 0;

          frames.push({
            faceDetected: hasFace,
            eyeBlinkAvg,
            eyeSquintAvg,
            browDownAvg,
            jawOpen,
          });

          const mat = detection.facialTransformationMatrixes?.[0]?.data;
          const angles = mat ? extractHeadAngles(mat) : { pitchDeg: 0, yawDeg: 0 };
          const pts = detection.faceLandmarks?.[0];
          const faceWidthRatio =
            pts && pts.length > 454 ? Math.abs(pts[454].x - pts[234].x) : 0;

          postureFrames.push({
            faceDetected: hasFace,
            pitchDeg: angles.pitchDeg,
            faceWidthRatio,
          });

          if (mat) {
            setDebug({
              lastYawDeg: angles.yawDeg,
              lastPitchDeg: angles.pitchDeg,
              lastBlinkAvg: eyeBlinkAvg,
            });
          } else {
            setDebug({ lastBlinkAvg: eyeBlinkAvg });
          }

          const canvas = canvasRef.current;
          if (canvas && videoRef.current) {
            if (
              canvas.width !== videoRef.current.videoWidth ||
              canvas.height !== videoRef.current.videoHeight
            ) {
              canvas.width = videoRef.current.videoWidth;
              canvas.height = videoRef.current.videoHeight;
            }
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              if (pts) {
                const cellColor = getComputedStyle(document.documentElement)
                  .getPropertyValue("--stage-segar")
                  .trim();
                if (cellColor) ctx.fillStyle = cellColor;
                const radius = Math.max(1.8, canvas.width / 260);
                for (let i = 0; i < pts.length; i += 6) {
                  const p = pts[i];
                  ctx.beginPath();
                  ctx.arc(
                    p.x * canvas.width,
                    p.y * canvas.height,
                    radius,
                    0,
                    Math.PI * 2,
                  );
                  ctx.fill();
                }
              }
            }
          }
        } catch {
          // Lewati satu frame bermasalah
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    setFatigue(date, manualScore, currentClockWib());
    trackActivity({
      event: "action.fatigue_scan",
      route: "/hari-ini",
      method: "manual",
    });
    setResultScore(manualScore);
    setPostureResult(null);
    showToast(`Tingkat lelah ${manualScore} tersimpan.`);
    onCompleted?.();
    handleOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Scan wajah & postur"
      description={
        stage === "manual"
          ? "Isi tingkat lelah secara manual tanpa kamera."
          : "Cek tingkat lelah dan postur kepala dalam 10 detik."
      }
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {stage === "consent" ? (
          <motion.div
            key="scan-consent"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
          >
            <PrivacyConsentView
              sensor="camera"
              purpose="Kamera dipakai 10 detik untuk membaca kedipan, tanda lelah wajah, serta postur kepala dan jarak layar secara lokal."
              onAllow={startCameraScan}
              onUseManual={() => setStage("manual")}
            />
          </motion.div>
        ) : null}

        {stage === "loading" ? (
          <motion.div
            key="scan-loading"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
            className="rounded-[4px] bg-stage text-on-stage border border-stage-line py-12 px-5 flex flex-col items-center gap-3 text-center"
          >
            <p className="text-[16px] font-medium text-on-stage">
              Menyiapkan kamera…
            </p>
            <p className="text-[14px] text-on-stage-2 max-w-[36ch]">
              Memuat pratinjau kamera dan model deteksi di perangkatmu.
            </p>
          </motion.div>
        ) : null}

        {stage === "error" && cameraError ? (
          <motion.div
            key="scan-error"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={
              reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }
            }
            className="flex flex-col gap-4"
          >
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
              <Button variant="secondary" onClick={() => setStage("manual")}>
                Lanjut tanpa kamera
              </Button>
              <Button variant="primary" onClick={() => void startCameraScan()}>
                Coba lagi
              </Button>
            </div>
          </motion.div>
        ) : null}

        {stage === "scanning" ? (
          <motion.div
            key="scan-active"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
            className="flex flex-col gap-4"
          >
            {/* Bingkai panggung kamera dengan 4 penanda sudut + hitung mundur 48px di kiri bawah (FRONTEND 8.3 & DESIGN 12) */}
            <div className="relative w-full aspect-[4/3] rounded-[4px] overflow-hidden bg-stage border border-stage-line">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover scale-x-[-1] ${
                  hideVideo ? "opacity-0" : "opacity-100"
                }`}
              />
              <canvas
                ref={canvasRef}
                width={480}
                height={360}
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none"
              />
              <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-stage-segar rounded-tl-[4px]" />
              <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-stage-segar rounded-tr-[4px]" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-stage-segar rounded-bl-[4px]" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-stage-segar rounded-br-[4px]" />

              {hideVideo ? (
                <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
                  <p className="text-[15px] text-on-stage-2">
                    Pratinjau video disembunyikan. Titik wajah tetap dipantau di
                    perangkatmu.
                  </p>
                </div>
              ) : null}

              <div className="absolute bottom-3 left-3 rounded-[4px] bg-stage/80 border border-stage-line px-3 py-1.5 backdrop-blur-xs">
                <RollingNumber
                  value={String(secondsLeft)}
                  unit="d"
                  className="font-display font-bold text-[36px] leading-none text-on-stage tabular"
                />
              </div>
            </div>

            <p className="text-[15px] text-ink">
              Lihat ke kamera dan berkedip seperti biasa.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button
                variant="secondary"
                onClick={() => setHideVideo((prev) => !prev)}
              >
                {hideVideo ? (
                  <Eye size={18} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                ) : (
                  <EyeOff size={18} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                )}
                {hideVideo ? "Tampilkan video" : "Sembunyikan video"}
              </Button>
              <Button variant="text" onClick={() => handleOpenChange(false)}>
                Batal
              </Button>
            </div>
          </motion.div>
        ) : null}

        {stage === "retry" ? (
          <motion.div
            key="scan-retry"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
            className="flex flex-col gap-4 py-2"
          >
            <p className="text-[16px] text-ink">
              Wajahmu kurang terlihat. Coba di tempat yang lebih terang atau isi
              manual.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button variant="secondary" onClick={() => setStage("manual")}>
                Isi manual
              </Button>
              <Button variant="primary" onClick={startCameraScan}>
                Coba lagi
              </Button>
            </div>
          </motion.div>
        ) : null}

        {stage === "result" ? (
          <motion.div
            key="scan-result"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
            className="flex flex-col gap-4"
          >
            <div className="rounded-[4px] bg-stage text-on-stage border border-stage-line p-6 flex flex-col gap-3">
              <div className="flex items-baseline gap-3">
                <span className="text-[15px] text-on-stage-2">
                  Tingkat lelah
                </span>
                <RollingNumber
                  value={String(resultScore)}
                  className="font-display font-bold text-[48px] leading-none text-on-stage tabular"
                />
                <span className="text-[15px] text-on-stage-2">dari 100</span>
              </div>
              <p className="text-[16px] text-on-stage">
                {fatigueSummarySentence(resultScore)}
              </p>
              {postureResult ? (
                <p className="text-[14px] text-on-stage-2 border-t border-stage-line pt-2.5">
                  {postureResult.headDown && postureResult.tooClose
                    ? "Postur: Kepala menunduk dan wajah terlalu dekat ke layar. Tegakkan kepala dan beri jarak sedikit."
                    : postureResult.headDown
                      ? `Postur: Kepala cenderung menunduk (${postureResult.medianPitch}°). Tegakkan pandangan sejajar layar.`
                      : postureResult.tooClose
                        ? "Postur: Wajah terlalu dekat ke layar. Mundur sedikit untuk menjaga jarak pandang."
                        : "Postur: Posisi kepala dan jarak layar sudah aman."}
                </p>
              ) : null}
              <span className="inline-flex items-center gap-2 text-[14px] text-on-stage-2 pt-1">
                <CameraOff size={15} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                <span>Kamera mati</span>
              </span>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={() => handleOpenChange(false)}>
                Selesai
              </Button>
            </div>
          </motion.div>
        ) : null}

        {stage === "manual" ? (
          <motion.form
            key="scan-manual"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
            onSubmit={handleSaveManual}
            className="flex flex-col gap-5"
          >
            <Slider
              id="manual-fatigue"
              label="Seberapa lelah kamu sekarang?"
              valueText={`${manualScore} dari 100`}
              value={manualScore}
              min={0}
              max={100}
              step={1}
              minLabel="Segar"
              maxLabel="Sangat lelah"
              onChange={setManualScore}
            />
            <div className="flex items-center justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => handleOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary">
                Simpan tingkat lelah
              </Button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </Sheet>
  );
}
