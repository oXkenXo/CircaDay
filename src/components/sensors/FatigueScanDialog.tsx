"use client";

import { Eye, EyeOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { Button } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Sheet } from "@/components/ui/Sheet";
import { Slider } from "@/components/ui/Slider";
import { currentClockWib } from "@/lib/format";
import {
  computeFatigueFromFrames,
  extractHeadAngles,
  type FatigueFrameSample,
  fatigueSummarySentence,
} from "@/lib/sensors/fatigue";
import { type ManagedMediaStream, openCameraStream } from "@/lib/sensors/mediaStream";
import { useDayStore } from "@/lib/stores/dayStore";
import { useStatusStore } from "@/lib/stores/statusStore";

interface FatigueScanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  onCompleted?: () => void;
}

type Stage = "consent" | "loading" | "scanning" | "retry" | "result" | "manual";

const SCAN_DURATION_SEC = 10;

export function FatigueScanDialog({
  open,
  onOpenChange,
  date,
  onCompleted,
}: FatigueScanDialogProps) {
  const [stage, setStage] = useState<Stage>("consent");
  const [secondsLeft, setSecondsLeft] = useState<number>(SCAN_DURATION_SEC);
  const [hideVideo, setHideVideo] = useState(false);
  const [resultScore, setResultScore] = useState<number>(40);
  const [manualScore, setManualScore] = useState<number>(45);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<ManagedMediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const landmarkerRef = useRef<{ close?: () => void } | null>(null);

  const setFatigue = useDayStore((s) => s.setFatigue);
  const setDebug = useStatusStore((s) => s.setDebug);
  const showToast = useStatusStore((s) => s.showToast);

  const cleanupMedia = useCallback(() => {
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
      setSecondsLeft(SCAN_DURATION_SEC);
      setHideVideo(false);
    }
    onOpenChange(nextOpen);
  };

  const startCameraScan = async () => {
    setStage("loading");
    setSecondsLeft(SCAN_DURATION_SEC);

    let managed: ManagedMediaStream;
    try {
      managed = await openCameraStream();
      streamRef.current = managed;
    } catch {
      // Izin ditolak atau tanpa kamera -> langsung mode manual tanpa pesan error (FR-15)
      cleanupMedia();
      setStage("manual");
      return;
    }

    // Muat MediaPipe FaceLandmarker secara lazy (hanya saat scan dimulai)
    let landmarker: {
      detectForVideo: (
        video: HTMLVideoElement,
        timestampMs: number,
      ) => {
        faceLandmarks?: { x: number; y: number }[][];
        faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[];
        facialTransformationMatrixes?: { data: Float32Array | number[] }[];
      };
      close?: () => void;
    } | null = null;

    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "/mediapipe/wasm",
      );
      landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: "/mediapipe/face_landmarker.task",
          delegate: "GPU",
        },
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
        runningMode: "VIDEO",
        numFaces: 1,
      });
      landmarkerRef.current = landmarker;
    } catch {
      // Jika aset WASM/model belum tersedia di /public/mediapipe, tetap jalankan mode manual mulus
      cleanupMedia();
      setStage("manual");
      return;
    }

    setStage("scanning");

    // Tunggu elemen video mount satu frame
    await new Promise((r) => requestAnimationFrame(r));
    const videoEl = videoRef.current;
    if (!videoEl || !streamRef.current) {
      cleanupMedia();
      setStage("manual");
      return;
    }

    videoEl.srcObject = managed.stream;
    try {
      await videoEl.play();
    } catch {
      cleanupMedia();
      setStage("manual");
      return;
    }

    const frames: FatigueFrameSample[] = [];
    const startedAt = performance.now();
    let lastSampleTime = 0;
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
        setResultScore(summary.score);
        setFatigue(date, summary.score, currentClockWib());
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
        now - lastSampleTime >= 120
      ) {
        lastSampleTime = now;
        try {
          const detection = landmarker.detectForVideo(videoRef.current, now);
          const hasFace = Boolean(
            detection.faceLandmarks && detection.faceLandmarks.length > 0,
          );

          const shapes = detection.faceBlendshapes?.[0]?.categories ?? [];
          const byName = new Map(shapes.map((c) => [c.categoryName, c.score]));
          const eyeBlinkAvg =
            ((byName.get("eyeBlinkLeft") ?? 0) + (byName.get("eyeBlinkRight") ?? 0)) / 2;
          const eyeSquintAvg =
            ((byName.get("eyeSquintLeft") ?? 0) + (byName.get("eyeSquintRight") ?? 0)) / 2;
          const browDownAvg =
            ((byName.get("browDownLeft") ?? 0) + (byName.get("browDownRight") ?? 0)) / 2;
          const jawOpen = byName.get("jawOpen") ?? 0;

          frames.push({
            faceDetected: hasFace,
            eyeBlinkAvg,
            eyeSquintAvg,
            browDownAvg,
            jawOpen,
          });

          const mat = detection.facialTransformationMatrixes?.[0]?.data;
          if (mat) {
            const angles = extractHeadAngles(mat);
            setDebug({
              lastYawDeg: angles.yawDeg,
              lastPitchDeg: angles.pitchDeg,
              lastBlinkAvg: eyeBlinkAvg,
            });
          } else {
            setDebug({ lastBlinkAvg: eyeBlinkAvg });
          }

          // Gambar overlay landmark tipis pada canvas (FR-12)
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              const pts = detection.faceLandmarks?.[0];
              if (pts) {
                const cellColor = getComputedStyle(document.documentElement)
                  .getPropertyValue("--cell-segar")
                  .trim();
                if (cellColor) ctx.fillStyle = cellColor;
                for (let i = 0; i < pts.length; i += 6) {
                  const p = pts[i];
                  ctx.beginPath();
                  ctx.arc(p.x * canvas.width, p.y * canvas.height, 1.8, 0, Math.PI * 2);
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
    setResultScore(manualScore);
    showToast(`Tingkat lelah ${manualScore} tersimpan.`);
    onCompleted?.();
    handleOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Scan tingkat lelah"
      description={
        stage === "manual"
          ? "Isi tingkat lelah secara manual tanpa kamera."
          : "Pengukuran singkat 10 detik untuk menyesuaikan baterai energimu."
      }
    >
      {stage === "consent" ? (
        <PrivacyConsentView
          sensor="camera"
          purpose="Kamera dipakai 10 detik untuk membaca kedipan, penyempitan mata, dan tanda lelah wajah secara lokal."
          onAllow={startCameraScan}
          onUseManual={() => setStage("manual")}
        />
      ) : null}

      {stage === "loading" ? (
        <div className="py-10 flex flex-col items-center gap-3 text-center">
          <p className="text-[16px] text-ink">Menyiapkan kamera…</p>
          <p className="text-[14px] text-ink-2">
            Jika model kamera tidak tersedia, kamu bisa langsung isi manual.
          </p>
        </div>
      ) : null}

      {stage === "scanning" ? (
        <div className="flex flex-col gap-4">
          <div className="relative w-full aspect-[4/3] rounded-[16px] overflow-hidden bg-band border border-border">
            <video
              ref={videoRef}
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
              className="absolute inset-0 w-full h-full scale-x-[-1] pointer-events-none"
            />
            {hideVideo ? (
              <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
                <p className="text-[15px] text-ink-2">
                  Pratinjau video disembunyikan. Titik wajah tetap dipantau di perangkatmu.
                </p>
              </div>
            ) : null}
          </div>

          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[15px] text-ink">
              Lihat ke kamera dan berkedip seperti biasa.
            </p>
            <span className="text-big-num text-ink">{secondsLeft}d</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              variant="secondary"
              onClick={() => setHideVideo((prev) => !prev)}
            >
              {hideVideo ? (
                <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              )}
              {hideVideo ? "Tampilkan video" : "Sembunyikan video"}
            </Button>
            <Button variant="text" onClick={() => handleOpenChange(false)}>
              Batal
            </Button>
          </div>
        </div>
      ) : null}

      {stage === "retry" ? (
        <div className="flex flex-col gap-4 py-2">
          <p className="text-[16px] text-ink">
            Wajahmu kurang terlihat. Coba di tempat yang lebih terang atau isi manual.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button variant="secondary" onClick={() => setStage("manual")}>
              Isi manual
            </Button>
            <Button variant="primary" onClick={startCameraScan}>
              Coba lagi
            </Button>
          </div>
        </div>
      ) : null}

      {stage === "result" ? (
        <div className="flex flex-col gap-4 py-2">
          <div className="flex items-baseline gap-3">
            <span className="text-[15px] text-ink-2">Tingkat lelah</span>
            <RollingNumber
              value={String(resultScore)}
              className="text-big-num text-ink"
            />
            <span className="text-[15px] text-ink-2">dari 100</span>
          </div>
          <p className="text-[16px] text-ink">
            {fatigueSummarySentence(resultScore)}
          </p>
          <div className="flex justify-end pt-2">
            <Button variant="primary" onClick={() => handleOpenChange(false)}>
              Selesai
            </Button>
          </div>
        </div>
      ) : null}

      {stage === "manual" ? (
        <form onSubmit={handleSaveManual} className="flex flex-col gap-5">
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
            <Button variant="secondary" onClick={() => handleOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary">
              Simpan tingkat lelah
            </Button>
          </div>
        </form>
      ) : null}
    </Sheet>
  );
}
