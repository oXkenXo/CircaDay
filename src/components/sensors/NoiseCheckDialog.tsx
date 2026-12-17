"use client";

import { MicOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { Button } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { trackActivity } from "@/lib/activityLog";
import type { NoiseCategory } from "@/lib/engine/engine";
import { currentClockWib } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import {
  type ManagedMediaStream,
  openMicStream,
} from "@/lib/sensors/mediaStream";
import {
  classifyNoiseDbfs,
  computeDbfs,
  medianNumber,
  noiseImpactSentence,
} from "@/lib/sensors/noise";
import { useDayStore } from "@/lib/stores/dayStore";
import { useStatusStore } from "@/lib/stores/statusStore";

interface NoiseCheckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  onCompleted?: () => void;
}

type NoiseStage = "consent" | "measuring" | "result" | "manual";

const CHECK_DURATION_SEC = 5;

export function NoiseCheckDialog({
  open,
  onOpenChange,
  date,
  onCompleted,
}: NoiseCheckDialogProps) {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<NoiseStage>("consent");
  const [secondsLeft, setSecondsLeft] = useState(CHECK_DURATION_SEC);
  const [bars, setBars] = useState<number[]>([0.2, 0.2, 0.2, 0.2, 0.2]);
  const [resultCategory, setResultCategory] = useState<NoiseCategory>("Tenang");
  const [manualCategory, setManualCategory] = useState<NoiseCategory>("Sedang");

  const streamRef = useRef<ManagedMediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const setNoise = useDayStore((s) => s.setNoise);
  const setDebug = useStatusStore((s) => s.setDebug);
  const showToast = useStatusStore((s) => s.showToast);

  const cleanup = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.stop();
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!open) cleanup();
    return () => cleanup();
  }, [open, cleanup]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      cleanup();
    } else {
      setStage("consent");
      setSecondsLeft(CHECK_DURATION_SEC);
      setBars([0.2, 0.2, 0.2, 0.2, 0.2]);
    }
    onOpenChange(nextOpen);
  };

  const startMicMeasure = async () => {
    let managed: ManagedMediaStream;
    try {
      managed = await openMicStream();
      streamRef.current = managed;
    } catch {
      cleanup();
      setStage("manual");
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(managed.stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      const samples: number[] = [];
      const startedAt = Date.now();

      setStage("measuring");
      setSecondsLeft(CHECK_DURATION_SEC);

      intervalRef.current = setInterval(() => {
        analyser.getFloatTimeDomainData(buffer);
        const dbfs = computeDbfs(buffer);
        samples.push(dbfs);
        setDebug({ lastDbfs: dbfs });

        const norm = Math.max(0.15, Math.min(1, (dbfs + 70) / 55));
        setBars([
          Math.max(0.15, norm * 0.72),
          Math.max(0.15, norm * 0.9),
          norm,
          Math.max(0.15, norm * 0.85),
          Math.max(0.15, norm * 0.65),
        ]);

        const elapsedSec = (Date.now() - startedAt) / 1000;
        setSecondsLeft(Math.max(0, Math.ceil(CHECK_DURATION_SEC - elapsedSec)));

        if (elapsedSec >= CHECK_DURATION_SEC) {
          cleanup();
          const med = medianNumber(samples);
          const category = classifyNoiseDbfs(med);
          setResultCategory(category);
          setNoise(date, category, currentClockWib());
          trackActivity({
            event: "action.noise_check",
            route: "/hari-ini",
            method: "sensor",
          });
          setStage("result");
          onCompleted?.();
        }
      }, 100);
    } catch {
      cleanup();
      setStage("manual");
    }
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    setNoise(date, manualCategory, currentClockWib());
    trackActivity({
      event: "action.noise_check",
      route: "/hari-ini",
      method: "manual",
    });
    showToast(`Kategori ruangan “${manualCategory}” tersimpan.`);
    onCompleted?.();
    handleOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Cek kebisingan ruangan"
      description={
        stage === "manual"
          ? "Pilih kondisi suara ruanganmu saat ini."
          : "Pengukuran 5 detik untuk mengetahui dampak bising terhadap energimu."
      }
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {stage === "consent" ? (
          <motion.div
            key="noise-consent"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
          >
            <PrivacyConsentView
              sensor="mic"
              purpose="Mikrofon dipakai 5 detik untuk mengukur tingkat kebisingan ruangan sebagai kategori Tenang, Sedang, atau Bising."
              onAllow={startMicMeasure}
              onUseManual={() => setStage("manual")}
            />
          </motion.div>
        ) : null}

        {stage === "measuring" ? (
          <motion.div
            key="noise-measuring"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
            className="flex flex-col gap-4"
          >
            {/* Area instrumen panggung: 5 batang level 120px + hitung mundur 48px (FRONTEND 8.4) */}
            <div className="rounded-[4px] bg-stage text-on-stage border border-stage-line py-8 px-6 flex flex-col items-center gap-6">
              <div
                aria-hidden="true"
                className="flex items-end justify-center gap-3.5 h-[120px]"
              >
                {bars.map((h, i) => (
                  <div
                    key={i}
                    style={{
                      transform: `scaleY(${h})`,
                      transformOrigin: "bottom",
                      transition: "transform 100ms var(--ease-out)",
                    }}
                    className="w-5 h-[120px] rounded-[5px] bg-stage-segar cell-sheen"
                  />
                ))}
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-[15px] text-on-stage-2">
                  Mengukur suara ruangan…
                </span>
                <RollingNumber
                  value={String(secondsLeft)}
                  unit="d"
                  className="font-display font-bold text-[44px] leading-none text-on-stage tabular"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="text" onClick={() => handleOpenChange(false)}>
                Batal
              </Button>
            </div>
          </motion.div>
        ) : null}

        {stage === "result" ? (
          <motion.div
            key="noise-result"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
            className="flex flex-col gap-4"
          >
            <div className="rounded-[4px] bg-stage text-on-stage border border-stage-line p-6 flex flex-col gap-3">
              <p className="font-display font-bold text-[36px] leading-tight text-on-stage">
                Ruangan {resultCategory.toLowerCase()}
              </p>
              <p className="text-[16px] text-on-stage-2">
                {noiseImpactSentence(resultCategory)}
              </p>
              <span className="inline-flex items-center gap-2 text-[14px] text-on-stage-2 pt-1">
                <MicOff size={15} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                <span>Mikrofon mati</span>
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
            key="noise-manual"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
            onSubmit={handleSaveManual}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2">
              <span className="text-[15px] font-medium text-ink">
                Kondisi ruangan saat ini
              </span>
              <SegmentedControl<NoiseCategory>
                ariaLabel="Kondisi kebisingan ruangan"
                value={manualCategory}
                onChange={setManualCategory}
                options={[
                  { value: "Tenang", label: "Tenang" },
                  { value: "Sedang", label: "Sedang" },
                  { value: "Bising", label: "Bising" },
                ]}
              />
            </div>
            <p className="text-[14px] text-ink-2">
              {noiseImpactSentence(manualCategory)}
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => handleOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary">
                Simpan kondisi ruangan
              </Button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </Sheet>
  );
}
