"use client";

import { Eye, EyeOff, Timer, UserRound, Wind } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Character } from "@/components/battery/Character";
import { AmbientPlayer } from "@/components/recovery/AmbientPlayer";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Sheet } from "@/components/ui/Sheet";
import type { CmsRecoveryProtocol } from "@/lib/cms/fallback";
import { DEFAULT_CONSTANTS, withConstants } from "@/lib/engine/engine";
import { currentClockWib, formatHour } from "@/lib/format";
import { useTodayIsoWib } from "@/lib/hooks/useClientClock";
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
import { isStepConditionMet, type SensorReading } from "@/lib/sensors/recoveryVerify";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { createDefaultDailyLog, useDayStore } from "@/lib/stores/dayStore";
import { useStatusStore } from "@/lib/stores/statusStore";

type SessionPhase = "idle" | "consent" | "loading" | "running" | "done";

function ProtocolIcon({ category }: { category: CmsRecoveryProtocol["category"] }) {
  switch (category) {
    case "eye":
      return <Eye className="w-5 h-5 text-ink shrink-0" strokeWidth={1.75} aria-hidden="true" />;
    case "breathing":
      return <Wind className="w-5 h-5 text-ink shrink-0" strokeWidth={1.75} aria-hidden="true" />;
    default:
      return <UserRound className="w-5 h-5 text-ink shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
}

function sensorLabel(sensor: CmsRecoveryProtocol["sensor_type"]): string {
  if (sensor === "camera") return "Kamera";
  if (sensor === "mic") return "Mikrofon";
  return "Pengatur waktu";
}

export function RecoveryClient() {
  const today = useTodayIsoWib();
  const cms = useCmsStore((s) => s.cms);
  const storedLog = useDayStore((s) => s.logs[today]);
  const addRecovery = useDayStore((s) => s.addRecovery);
  const showToast = useStatusStore((s) => s.showToast);
  const setDebug = useStatusStore((s) => s.setDebug);

  const K = useMemo(
    () => withConstants(cms.engineConstants ?? DEFAULT_CONSTANTS),
    [cms.engineConstants],
  );
  const log = storedLog ?? createDefaultDailyLog(today);
  const usedBoost = log.recovery_entries.reduce((sum, r) => sum + r.boost, 0);
  const cappedUsed = Math.min(K.R_harian_max, usedBoost);
  const remainingCap = Math.max(0, K.R_harian_max - usedBoost);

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

  const finishSession = useCallback(
    (protocol: CmsRecoveryProtocol) => {
      // Kamera/mikrofon WAJIB sudah mati sebelum layar selesai muncul (FRONTEND.md 8.2)
      cleanupSensors();
      const clock = currentClockWib();
      const effectiveBoost = Math.min(protocol.energy_boost, remainingCap);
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
    [cleanupSensors, remainingCap, addRecovery, today, showToast],
  );

  const beginRunning = useCallback(
    async (protocol: CmsRecoveryProtocol, useManual: boolean) => {
      cleanupSensors();
      setManualMode(useManual);
      setStepIdx(0);
      setHoldProgressSec(0);
      setConditionMet(false);
      setHideVideo(false);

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
            setExhaleIntensity(Math.max(0, Math.min(1, (dbfs - baseline) / 18)));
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
    [cleanupSensors, setDebug],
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

  // LAYAR SESI BERJALAN (min-h 100svh, fokus penuh)
  if (phase === "running" && selected) {
    const step = selected.steps[stepIdx] ?? selected.steps[0];
    const totalSteps = selected.steps.length;
    const remainingSec = Math.max(0, Math.ceil(step.hold_sec - holdProgressSec));
    const stepPct = Math.min(100, (holdProgressSec / Math.max(1, step.hold_sec)) * 100);
    const isBreath = selected.category === "breathing";
    const isExhaleStep = step.check.type === "mic_exhale";

    return (
      <div className="min-h-[100svh] bg-bg text-ink flex flex-col">
        <div className="mx-auto w-full max-w-[960px] px-4 md:px-6 lg:px-8 py-6 flex-1 flex flex-col gap-6">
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
            <p className="text-[15px] text-ink-2 tabular">
              Langkah {stepIdx + 1} dari {totalSteps}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center flex-1">
            {/* Visual kiri/atas: kamera, lingkaran napas, atau timer */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center gap-4">
              {!manualMode && selected.sensor_type === "camera" ? (
                <>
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
                      className="absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none"
                    />
                    {hideVideo ? (
                      <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
                        <p className="text-[15px] text-ink-2">
                          Video disembunyikan. Gerakan tetap diverifikasi di perangkatmu.
                        </p>
                      </div>
                    ) : null}
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => setHideVideo((v) => !v)}
                  >
                    {hideVideo ? (
                      <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    {hideVideo ? "Tampilkan video" : "Sembunyikan video"}
                  </Button>
                </>
              ) : isBreath ? (
                /* Lingkaran napas interaktif 240px (FR-16, FRONTEND.md 8.2) */
                <div className="h-[260px] flex items-center justify-center">
                  <motion.div
                    animate={{
                      scale: isExhaleStep
                        ? 0.8 + exhaleIntensity * 0.14
                        : step.text.toLowerCase().includes("tarik")
                          ? 1.15
                          : 1,
                    }}
                    transition={{
                      duration: isExhaleStep ? 0.25 : 4,
                      ease: [0.645, 0.045, 0.355, 1],
                    }}
                    className="w-[220px] h-[220px] rounded-full bg-cell-lelah border-[2.5px] border-ink flex items-center justify-center text-center p-4"
                  >
                    <span className="text-section-title text-ink">
                      {isExhaleStep ? "Hembuskan" : step.text}
                    </span>
                  </motion.div>
                </div>
              ) : (
                <div className="w-[200px] h-[200px] rounded-full bg-surface border-[2.5px] border-ink flex flex-col items-center justify-center gap-1">
                  <Timer className="w-6 h-6 text-ink" strokeWidth={1.75} aria-hidden="true" />
                  <span className="text-big-num text-ink">{remainingSec}d</span>
                </div>
              )}
            </div>

            {/* Instruksi kanan/bawah */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <p className="text-[14px] text-ink-2">{selected.title}</p>
              <h1 className="text-page-title text-ink">{step.text}</h1>

              {/* Garis progres langkah */}
              <div className="flex flex-col gap-2">
                <div className="h-2 w-full rounded-full bg-border overflow-hidden">
                  <div
                    style={{ width: `${stepPct}%` }}
                    className="h-full bg-ink transition-[width] duration-150"
                  />
                </div>
                <p className="text-[15px] text-ink-2 tabular" aria-live="polite">
                  {conditionMet
                    ? `Tahan… ${remainingSec} detik lagi`
                    : "Ikuti arah gerakan di atas agar hitungan berjalan."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LAYAR AKHIR SESI (momen puncak — FRONTEND.md 8.2)
  if (phase === "done" && selected) {
    return (
      <div className="mx-auto max-w-[640px] px-4 md:px-6 py-14 flex flex-col items-center text-center gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          className="flex flex-col items-center gap-4"
        >
          <Character zone="Puncak" fill={82} size={112} />
          <h1 className="text-page-title text-ink">
            {completedBoost > 0
              ? `Energimu naik ${completedBoost}% jam ${formatHour(completedAtClock)}`
              : "Sesi pemulihan selesai"}
          </h1>
          <p className="text-[16px] text-ink-2 max-w-[46ch]">
            {completedBoost > 0
              ? `Protokol “${selected.title}” sudah tercatat di baterai hari ini.`
              : "Bonus energi hari ini sudah mencapai batas maksimal 40%, tapi jeda tetap baik untuk tubuhmu."}
          </p>
        </motion.div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/hari-ini"
            className="btn-press btn-trim inline-flex items-center justify-center h-12 px-5 rounded-full bg-ink text-on-ink font-medium text-[15px] no-underline"
          >
            Kembali ke hari ini
          </Link>
          <Button variant="secondary" onClick={() => setPhase("idle")}>
            Sesi lain
          </Button>
        </div>
      </div>
    );
  }

  // KEADAAN AWAL: DAFTAR PROTOKOL + SUARA LATAR
  return (
    <div className="mx-auto max-w-[1120px] px-4 md:px-6 lg:px-8 pt-8 lg:pt-12 flex flex-col gap-6">
      <div className="flex flex-col gap-3 max-w-[65ch]">
        <h1 className="text-page-title text-ink">Isi ulang energi</h1>
        <p className="text-[16px] lg:text-[17px] text-ink-2">
          Sesi singkat sekitar 30 detik. Energimu naik sesuai jenis sesi, maksimal{" "}
          {K.R_harian_max}% per hari.
        </p>

        <div className="flex flex-col gap-2 pt-1 max-w-[400px]">
          <div className="flex items-baseline justify-between text-[15px] tabular">
            <span className="text-ink-2">Bonus hari ini</span>
            <span className="font-medium text-ink">
              {cappedUsed} dari {K.R_harian_max}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-border overflow-hidden">
            <div
              style={{ width: `${(cappedUsed / K.R_harian_max) * 100}%` }}
              className="h-full bg-ink transition-[width] duration-[var(--dur-base)] ease-[var(--ease-in-out)]"
            />
          </div>
          {remainingCap === 0 ? (
            <p className="text-[14px] text-ink-2">
              Sesi tetap bisa dilakukan, bonus hari ini sudah penuh.
            </p>
          ) : null}
        </div>
      </div>

      <Panel id="daftar-protokol" title="Pilih sesi">
        <ul className="divide-y divide-border">
          {cms.recoveryProtocols.map((protocol) => (
            <li
              key={protocol.id}
              className="min-h-14 py-3 flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="mt-0.5">
                  <ProtocolIcon category={protocol.category} />
                </span>
                <div className="min-w-0">
                  <p className="text-[16px] font-medium text-ink clamp-2">
                    {protocol.title}
                  </p>
                  <p className="text-[14px] text-ink-2 tabular">
                    {sensorLabel(protocol.sensor_type)} · {protocol.duration_sec} detik · +
                    {protocol.energy_boost}%
                  </p>
                </div>
              </div>

              <Button
                variant="text"
                onClick={() => handleChooseProtocol(protocol)}
              >
                Mulai
              </Button>
            </li>
          ))}
        </ul>
      </Panel>

      <AmbientPlayer />

      {/* Modal privasi sebelum izin kamera/mikrofon (FR-10) */}
      <Sheet
        open={(phase === "consent" || phase === "loading") && selected !== null}
        onOpenChange={(open) => {
          if (!open) {
            cleanupSensors();
            setPhase("idle");
          }
        }}
        title={selected ? `Mulai ${selected.title}` : "Izin sensor"}
      >
        {phase === "loading" && selected ? (
          <div className="py-10 flex flex-col items-center gap-3 text-center">
            <p className="text-[16px] text-ink">
              {selected.sensor_type === "camera"
                ? "Menyiapkan kamera…"
                : "Menyiapkan mikrofon…"}
            </p>
            <p className="text-[14px] text-ink-2">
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
  );
}
