"use client";

import { CameraOff, Laptop, Pause, Play, Square } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { activeDayIsoWib, currentClockWib } from "@/lib/format";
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
} from "@/lib/sensors/fatigue";
import {
  type CameraErrorKind,
  cameraErrorMessage,
  cameraErrorShortStatus,
  classifyMediaError,
  type ManagedMediaStream,
  openCameraStream,
  reportCameraError,
} from "@/lib/sensors/mediaStream";
import {
  classifyWorkPosture,
  computeWorkSchedule,
  detectWorkTrigger,
  formatClockFromMs,
  formatRemainingMinutes,
  nextWorkCheck,
  workTriggerMessage,
  type WorkPostureFrame,
  type WorkTriggerReason,
} from "@/lib/sensors/workMode";
import { useDayStore } from "@/lib/stores/dayStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useWorkModeStore } from "@/lib/stores/workModeStore";

const CHECK_DURATION_SEC = 10;

function avg2(map: Map<string, number>, a: string, b: string): number {
  return ((map.get(a) ?? 0) + (map.get(b) ?? 0)) / 2;
}

/**
 * Pemicu Mode kerja di zona KONDISIMU. Boleh dirender lebih dari sekali (desktop & mobile):
 * hanya membaca/menulis store, tidak memegang kamera.
 */
export function WorkModeTrigger() {
  const running = useWorkModeStore((s) => s.running);
  const intervalMin = useWorkModeStore((s) => s.intervalMin);
  const setSetupOpen = useWorkModeStore((s) => s.setSetupOpen);

  return (
    <div className="py-3.5 flex items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <Laptop
          size={22}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-[16px] font-medium text-ink">Mode kerja</p>
          <p className="text-[14px] text-ink-2">
            {running
              ? "Aktif · kendalikan dari pita bawah"
              : `Cek tiap ${intervalMin} menit`}
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        onClick={() => setSetupOpen(true)}
        disabled={running}
        className="!h-10 !px-3.5 text-[14px] shrink-0"
      >
        Mulai
      </Button>
    </div>
  );
}

/**
 * Mode kerja (FR-49, README 5.5). Dipasang SEKALI di /hari-ini.
 * - Modal privasi FR-12 dulu, lalu sesi 25/50 menit & jarak cek 15/25 menit.
 * - Tiap interval: cek 10 detik dengan pipeline scan yang sama (blendshape asli + sudut kepala + lebar wajah),
 *   lalu semua track dihentikan. Di antara cek, kamera mati.
 * - Tab tersembunyi saat jadwal cek tiba → cek ditunda sampai tab terlihat lagi.
 * - Pita menempel di bawah layar (tidak bertabrakan dengan instrumen ringkas & segmen mobile di atas),
 *   ikon jeda/stop, pratinjau 160×120 muncul di atas pita saat cek.
 */
export function WorkModeBar() {
  const reduced = useReducedMotion();
  const router = useRouter();
  const showToast = useStatusStore((s) => s.showToast);
  const markBreakNotified = useStatusStore((s) => s.markBreakNotified);
  const setDebug = useStatusStore((s) => s.setDebug);
  const setFatigue = useDayStore((s) => s.setFatigue);

  const running = useWorkModeStore((s) => s.running);
  const setRunning = useWorkModeStore((s) => s.setRunning);
  const intervalMin = useWorkModeStore((s) => s.intervalMin);
  const setIntervalMin = useWorkModeStore((s) => s.setIntervalMin);
  const setupOpen = useWorkModeStore((s) => s.setupOpen);
  const setSetupOpen = useWorkModeStore((s) => s.setSetupOpen);

  const [consentGiven, setConsentGiven] = useState(false);
  const [sessionMin, setSessionMin] = useState(25);
  const [paused, setPaused] = useState(false);
  const [nextCheckAt, setNextCheckAt] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [waitingVisible, setWaitingVisible] = useState(false);
  const [checkSecondsLeft, setCheckSecondsLeft] = useState(CHECK_DURATION_SEC);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<CameraErrorKind | null>(null);
  const [cameraMuted, setCameraMuted] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<ManagedMediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarkerInstance | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const checkingRef = useRef(false);
  const cameraMutedRef = useRef(false);
  const lastLoggedCameraErrorRef = useRef<CameraErrorKind | null>(null);
  const checkCountRef = useRef(0);
  const pauseCountRef = useRef(0);

  const stopAllMedia = useCallback(() => {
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
    if (videoRef.current) videoRef.current.srcObject = null;
    if (landmarkerRef.current?.close) {
      try {
        landmarkerRef.current.close();
      } catch {
        // Abaikan
      }
    }
    landmarkerRef.current = null;
    checkingRef.current = false;
    setChecking(false);
  }, []);

  // Kamera tidak boleh tertinggal menyala saat halaman ditinggalkan.
  useEffect(() => () => stopAllMedia(), [stopAllMedia]);
  useEffect(() => () => setRunning(false), [setRunning]);

  const notify = useCallback(
    (reason: WorkTriggerReason) => {
      const message = workTriggerMessage(reason);
      markBreakNotified();
      try {
        if ("Notification" in window && Notification.permission === "granted") {
          const n = new Notification("CircaDay", {
            body: message,
            tag: "circaday-break",
          });
          n.onclick = () => {
            window.focus();
            router.push("/recovery");
          };
        }
      } catch {
        // Notifikasi gagal tidak boleh memunculkan error
      }
      showToast(message, {
        label: "Isi ulang energi",
        onClick: () => router.push("/recovery"),
      });
    },
    [markBreakNotified, router, showToast],
  );

  const finishCheck = useCallback(
    (fatigueFrames: FatigueFrameSample[], postureFrames: WorkPostureFrame[]) => {
      stopAllMedia();
      const posture = classifyWorkPosture(postureFrames);
      const fatigue = computeFatigueFromFrames(fatigueFrames, CHECK_DURATION_SEC);
      if (fatigue.valid) {
        setFatigue(
          activeDayIsoWib(useDayStore.getState().logs),
          fatigue.score,
          currentClockWib(),
        );
      }

      const parts: string[] = [];
      if (fatigue.valid) {
        parts.push(
          fatigue.score >= 60
            ? "Mata lelah"
            : fatigue.score >= 35
              ? "Mata lelah ringan"
              : "Mata segar",
        );
      }
      if (posture.valid) {
        parts.push(
          posture.headDown
            ? "kepala menunduk"
            : posture.tooClose
              ? "terlalu dekat layar"
              : "kepala tegak",
        );
      }
      setLastResult(parts.length > 0 ? parts.join(" · ") : "Wajah tidak terbaca");
      checkCountRef.current += 1;
      setDebug({ lastPitchDeg: posture.medianPitch });

      const reason = detectWorkTrigger({
        fatigueScore: fatigue.valid ? fatigue.score : null,
        posture,
      });
      if (reason) {
        pauseCountRef.current += 1;
        notify(reason);
      }
    },
    [notify, setDebug, setFatigue, stopAllMedia],
  );

  const handleCheckCameraError = useCallback(
    (kind: CameraErrorKind) => {
      stopAllMedia();
      setCameraError(kind);
      // Jangan spam notifikasi/toast maupun log berulang untuk error yang sama
      if (lastLoggedCameraErrorRef.current !== kind) {
        lastLoggedCameraErrorRef.current = kind;
        reportCameraError("work_mode", kind);
      }
    },
    [stopAllMedia],
  );

  // Satu cek 10 detik: buka kamera → sampling → hentikan semua track.
  const runCheck = useCallback(async () => {
    if (checkingRef.current || cameraMutedRef.current) return;
    checkingRef.current = true;
    setCameraError(null);
    setChecking(true);
    setCheckSecondsLeft(CHECK_DURATION_SEC);

    try {
      streamRef.current = await openCameraStream();
    } catch (err) {
      handleCheckCameraError(classifyMediaError(err));
      return;
    }

    try {
      landmarkerRef.current = (await createFaceLandmarker()).landmarker;
    } catch {
      handleCheckCameraError("model");
      return;
    }

    const videoEl = await waitForVideoElement(() => videoRef.current);
    const stream = streamRef.current;
    if (!videoEl || !stream) {
      handleCheckCameraError("unknown");
      return;
    }
    videoEl.srcObject = stream.stream;
    try {
      await videoEl.play();
    } catch (err) {
      handleCheckCameraError(classifyMediaError(err));
      return;
    }
    lastLoggedCameraErrorRef.current = null;

    const fatigueFrames: FatigueFrameSample[] = [];
    const postureFrames: WorkPostureFrame[] = [];
    const startedAt = performance.now();
    let lastSample = 0;
    let lastTs = -1;

    tickRef.current = setInterval(() => {
      const elapsed = Math.floor((performance.now() - startedAt) / 1000);
      setCheckSecondsLeft(Math.max(0, CHECK_DURATION_SEC - elapsed));
      if (elapsed >= CHECK_DURATION_SEC) {
        finishCheck(fatigueFrames, postureFrames);
      }
    }, 250);

    const loop = (now: number) => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;
      if (!streamRef.current || !video || !landmarker) return;
      if (video.readyState >= 2 && video.videoWidth > 0 && now - lastSample >= 45) {
        lastSample = now;
        try {
          const ts = Math.max(lastTs + 1, Math.floor(now));
          lastTs = ts;
          const detection = landmarker.detectForVideo(video, ts);
          const pts = detection.faceLandmarks?.[0];
          const hasFace = Boolean(pts && pts.length > 0);

          const shapes = detection.faceBlendshapes?.[0]?.categories ?? [];
          const byName = new Map(shapes.map((c) => [c.categoryName, c.score]));
          fatigueFrames.push({
            faceDetected: hasFace,
            eyeBlinkAvg: avg2(byName, "eyeBlinkLeft", "eyeBlinkRight"),
            eyeSquintAvg: avg2(byName, "eyeSquintLeft", "eyeSquintRight"),
            browDownAvg: avg2(byName, "browDownLeft", "browDownRight"),
            jawOpen: byName.get("jawOpen") ?? 0,
          });

          const mat = detection.facialTransformationMatrixes?.[0]?.data;
          const angles = mat ? extractHeadAngles(mat) : { pitchDeg: 0, yawDeg: 0 };
          // Lebar wajah: pipi kiri (234) – kanan (454), koordinat ternormalisasi 0..1 = rasio lebar frame.
          const faceWidthRatio =
            pts && pts.length > 454 ? Math.abs(pts[454].x - pts[234].x) : 0;
          postureFrames.push({
            faceDetected: hasFace,
            pitchDeg: angles.pitchDeg,
            faceWidthRatio,
          });
        } catch {
          // Lewati satu frame bermasalah
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [finishCheck, handleCheckCameraError]);

  const endSession = useCallback(
    (message: string) => {
      stopAllMedia();
      setRunning(false);
      setPaused(false);
      setWaitingVisible(false);
      setCameraError(null);
      setCameraMuted(false);
      cameraMutedRef.current = false;
      lastLoggedCameraErrorRef.current = null;
      setNextCheckAt(null);
      setEndsAt(null);
      showToast(message);
    },
    [setRunning, showToast, stopAllMedia],
  );

  const startSession = () => {
    const schedule = computeWorkSchedule(Date.now(), intervalMin, sessionMin);
    checkCountRef.current = 0;
    pauseCountRef.current = 0;
    cameraMutedRef.current = false;
    lastLoggedCameraErrorRef.current = null;
    setCameraError(null);
    setCameraMuted(false);
    setNextCheckAt(schedule.nextCheckAt);
    setEndsAt(schedule.endsAt);
    setNowMs(Date.now());
    setLastResult(null);
    setPaused(false);
    setRunning(true);
    setSetupOpen(false);
    showToast("Mode kerja dimulai. Kamera hanya menyala 10 detik per cek.");
  };

  // Jam pita (detik) selama sesi + ruang di bawah halaman agar pita tidak menutupi footer.
  useEffect(() => {
    if (!running) return;
    const clock = setInterval(() => setNowMs(Date.now()), 1000);
    const prevPadding = document.body.style.paddingBottom;
    document.body.style.paddingBottom = "calc(56px + env(safe-area-inset-bottom))";
    // Toast naik di atas pita (Toast.tsx membaca --workmode-offset).
    document.documentElement.style.setProperty("--workmode-offset", "56px");
    return () => {
      clearInterval(clock);
      document.body.style.paddingBottom = prevPadding;
      document.documentElement.style.removeProperty("--workmode-offset");
    };
  }, [running]);

  // Akhir sesi: berhenti tepat di `endsAt`, tidak bergantung pada jadwal cek.
  useEffect(() => {
    if (!running || endsAt === null) return;
    const t = setTimeout(() => {
      endSession(
        `Sesi Mode kerja selesai · ${checkCountRef.current} cek · ${pauseCountRef.current} saran jeda.`,
      );
    }, Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(t);
  }, [running, endsAt, endSession]);

  // Jadwal cek berikutnya.
  useEffect(() => {
    if (!running || paused || nextCheckAt === null || endsAt === null) return;
    const t = setTimeout(() => {
      const now = Date.now();
      setNextCheckAt(nextWorkCheck({ nextCheckAt: now, endsAt }, now, intervalMin));
      if (document.visibilityState === "hidden") {
        // Kamera hanya dibuka saat tab terlihat.
        setWaitingVisible(true);
        try {
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("CircaDay", {
              body: "Cek kondisi tertunda. Buka tab CircaDay untuk melanjutkan.",
            });
          }
        } catch {
          // Abaikan
        }
        return;
      }
      void runCheck();
    }, Math.max(1000, nextCheckAt - Date.now()));
    return () => clearTimeout(t);
  }, [running, paused, nextCheckAt, endsAt, intervalMin, runCheck]);

  // Tab: hentikan kamera saat tersembunyi; jalankan cek yang tertunda saat kembali.
  useEffect(() => {
    if (!running) return;
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        if (checkingRef.current) {
          stopAllMedia();
          setWaitingVisible(true);
        }
      } else if (waitingVisible && !paused) {
        setWaitingVisible(false);
        void runCheck();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [running, paused, waitingVisible, runCheck, stopAllMedia]);

  const togglePause = () => {
    if (!paused) stopAllMedia();
    setPaused((v) => !v);
  };

  const remainingMs = endsAt !== null && nowMs !== null ? Math.max(0, endsAt - nowMs) : 0;
  const statusText = checking
    ? `Sedang cek · ${checkSecondsLeft} detik`
    : cameraError
      ? cameraErrorShortStatus(cameraError)
      : cameraMuted
        ? "Tanpa kamera"
        : paused
          ? "Dijeda"
          : waitingVisible
            ? "Cek tertunda"
            : nextCheckAt !== null
              ? `Cek berikutnya ${formatClockFromMs(nextCheckAt)}`
              : "Tidak ada cek lagi";

  const statusTextShort = checking
    ? `Cek · ${checkSecondsLeft}d`
    : cameraError
      ? cameraErrorShortStatus(cameraError)
      : cameraMuted
        ? "Tanpa kamera"
        : paused
          ? "Dijeda"
          : waitingVisible
            ? "Tertunda"
            : nextCheckAt !== null
              ? `Cek ${formatClockFromMs(nextCheckAt)}`
              : "Selesai cek";

  return (
    <>
      <AnimatePresence initial={false}>
        {running ? (
          <motion.div
            key="workmode-bar"
            role="region"
            aria-label="Mode kerja"
            initial={reduced ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduced ? undefined : { y: "100%" }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.28, ease: EASE_OUT }}
            className="fixed inset-x-0 bottom-0 z-40 bg-stage text-on-stage border-t border-stage-line pb-[env(safe-area-inset-bottom)]"
          >
            {/* Pratinjau 160×120 di pojok kanan, di atas pita, hanya selama cek */}
            <AnimatePresence>
              {checking ? (
                <motion.div
                  key="work-preview"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: 8 }}
                  transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
                  className="absolute right-4 md:right-6 bottom-full mb-3 w-[160px] h-[120px] rounded-[6px] overflow-hidden border border-stage-line bg-stage-well"
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover -scale-x-100"
                  />
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 36 36"
                    className="absolute bottom-1.5 right-1.5 w-8 h-8 -rotate-90"
                  >
                    <circle cx="18" cy="18" r="15" className="fill-stage/70 stroke-stage-line" strokeWidth="3" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15"
                      fill="none"
                      className="stroke-stage-segar transition-[stroke-dashoffset] duration-300 ease-linear"
                      strokeWidth="3"
                      strokeDasharray={94.25}
                      strokeDashoffset={94.25 * (checkSecondsLeft / CHECK_DURATION_SEC)}
                    />
                  </svg>
                </motion.div>
              ) : cameraError ? (
                <motion.div
                  key="work-camera-error"
                  role="alert"
                  data-camera-error={cameraError}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: 8 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 0.2, ease: EASE_OUT }
                  }
                  className="absolute right-4 md:right-6 bottom-full mb-3 w-[min(340px,calc(100vw-32px))] rounded-[6px] border border-stage-line bg-stage text-on-stage p-4 shadow-float flex flex-col gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    <CameraOff
                      size={18}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      className="text-accent shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-[14px] text-on-stage leading-[1.5]">
                      {cameraErrorMessage(cameraError)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      variant="secondary"
                      surface="stage"
                      className="!h-10 !px-3.5 text-[14px]"
                      onClick={() => {
                        setCameraError(null);
                        setCameraMuted(true);
                        cameraMutedRef.current = true;
                      }}
                    >
                      Lanjut tanpa kamera
                    </Button>
                    <Button
                      variant="primary"
                      surface="stage"
                      className="!h-10 !px-3.5 text-[14px]"
                      onClick={() => {
                        setCameraError(null);
                        lastLoggedCameraErrorRef.current = null;
                        void runCheck();
                      }}
                    >
                      Coba lagi
                    </Button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="mx-auto max-w-[1200px] h-14 px-4 md:px-6 lg:px-8 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 text-[14px]">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 ${paused ? "bg-on-stage-2" : "bg-accent"} ${reduced || paused ? "" : "cd-pulse-dot"}`}
                />
                <span className="font-medium whitespace-nowrap">Mode kerja</span>
                <span className="text-on-stage-2 tabular truncate" aria-live="polite">
                  <span className="sm:hidden">
                    {statusTextShort}
                    {endsAt !== null ? ` · ${formatRemainingMinutes(remainingMs)}` : ""}
                  </span>
                  <span className="hidden sm:inline">
                    {statusText}
                    {endsAt !== null ? ` · sisa ${formatRemainingMinutes(remainingMs)}` : ""}
                  </span>
                </span>
                {lastResult && !checking ? (
                  <span className="text-on-stage-2 truncate hidden md:inline">· {lastResult}</span>
                ) : null}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label={paused ? "Lanjutkan Mode kerja" : "Jeda Mode kerja"}
                  title={paused ? "Lanjutkan" : "Jeda"}
                  onClick={togglePause}
                  className="btn-press inline-flex items-center justify-center w-11 h-11 rounded-full border border-stage-line hover:border-on-stage-2 cursor-pointer"
                >
                  {paused ? (
                    <Play size={17} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                  ) : (
                    <Pause size={17} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Hentikan Mode kerja"
                  title="Hentikan"
                  onClick={() =>
                    endSession(
                      `Mode kerja dihentikan · ${checkCountRef.current} cek · kamera mati.`,
                    )
                  }
                  className="btn-press inline-flex items-center justify-center w-11 h-11 rounded-full border border-accent text-accent hover:bg-accent/10 cursor-pointer"
                >
                  <Square size={15} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Sheet: izin FR-12 dulu, lalu pilihan sesi */}
      <Sheet
        open={setupOpen}
        onOpenChange={(open) => {
          setSetupOpen(open);
          if (open) setConsentGiven(false);
        }}
        title={consentGiven ? "Atur Mode kerja" : "Izin kamera"}
        description={
          consentGiven
            ? "Pilih panjang sesi dan jarak antar cek."
            : "Mode kerja mengecek kondisimu 10 detik tiap interval."
        }
      >
        {!consentGiven ? (
          <PrivacyConsentView
            sensor="camera"
            purpose="Tiap interval, kamera menyala 10 detik untuk membaca kedipan mata dan posisi kepala, lalu mati lagi."
            onAllow={() => setConsentGiven(true)}
            onUseManual={() => setSetupOpen(false)}
          />
        ) : (
          <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="text-[15px] font-medium text-ink mb-2">Panjang sesi</legend>
              <SegmentedControl<number>
                ariaLabel="Panjang sesi Mode kerja"
                value={sessionMin}
                onChange={setSessionMin}
                options={[
                  { value: 25, label: "25 menit" },
                  { value: 50, label: "50 menit" },
                ]}
              />
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="text-[15px] font-medium text-ink mb-2">Jarak antar cek</legend>
              <SegmentedControl<number>
                ariaLabel="Jarak antar cek Mode kerja"
                value={intervalMin}
                onChange={setIntervalMin}
                options={[
                  { value: 15, label: "15 menit" },
                  { value: 25, label: "25 menit" },
                ]}
              />
            </fieldset>
            <p className="text-[14px] text-ink-2 leading-[1.55]">
              Kamera hanya menyala 10 detik per cek dan mati di antaranya. Video tidak pernah keluar
              dari perangkatmu, yang disimpan hanya angka yang dibaca dari posisi titik wajah.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setSetupOpen(false)}>
                Batal
              </Button>
              <Button variant="primary" onClick={startSession}>
                Mulai sesi
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
