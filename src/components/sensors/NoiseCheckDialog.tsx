"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PrivacyConsentView } from "@/components/sensors/PrivacyModal";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { NoiseCategory } from "@/lib/engine/engine";
import { currentClockWib } from "@/lib/format";
import { type ManagedMediaStream, openMicStream } from "@/lib/sensors/mediaStream";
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

type Stage = "consent" | "measuring" | "result" | "manual";

const CHECK_DURATION_SEC = 5;

export function NoiseCheckDialog({
  open,
  onOpenChange,
  date,
  onCompleted,
}: NoiseCheckDialogProps) {
  const [stage, setStage] = useState<Stage>("consent");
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

        // Normalisasi -70..0 dBFS ke 5 batang tinggi 0.15..1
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
      {stage === "consent" ? (
        <PrivacyConsentView
          sensor="mic"
          purpose="Mikrofon dipakai 5 detik untuk mengukur tingkat kebisingan ruangan sebagai kategori Tenang, Sedang, atau Bising."
          onAllow={startMicMeasure}
          onUseManual={() => setStage("manual")}
        />
      ) : null}

      {stage === "measuring" ? (
        <div className="flex flex-col items-center gap-5 py-6">
          {/* Lima batang level sederhana persegi panjang ink (FRONTEND.md 8.4) */}
          <div
            aria-hidden="true"
            className="flex items-end justify-center gap-3 h-24"
          >
            {bars.map((h, i) => (
              <div
                key={i}
                style={{
                  transform: `scaleY(${h})`,
                  transformOrigin: "bottom",
                  transition: "transform 100ms var(--ease-out)",
                }}
                className="w-4 h-24 rounded-[4px] bg-ink"
              />
            ))}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-[15px] text-ink-2">Mengukur suara ruangan…</span>
            <span className="text-big-num text-ink">{secondsLeft}d</span>
          </div>

          <Button variant="text" onClick={() => handleOpenChange(false)}>
            Batal
          </Button>
        </div>
      ) : null}

      {stage === "result" ? (
        <div className="flex flex-col gap-4 py-2">
          <p className="text-big-num text-ink">
            Ruangan {resultCategory.toLowerCase()}
          </p>
          <p className="text-[16px] text-ink">
            {noiseImpactSentence(resultCategory)}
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
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[15px] font-medium text-ink mb-1">
              Kondisi ruangan saat ini
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {(["Tenang", "Sedang", "Bising"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={manualCategory === cat}
                  onClick={() => setManualCategory(cat)}
                  className={`h-12 rounded-[10px] border text-[15px] font-medium cursor-pointer btn-press ${
                    manualCategory === cat
                      ? "bg-ink text-on-ink border-ink"
                      : "bg-surface text-ink border-border"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="text-[14px] text-ink-2">
            {noiseImpactSentence(manualCategory)}
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => handleOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary">
              Simpan kondisi ruangan
            </Button>
          </div>
        </form>
      ) : null}
    </Sheet>
  );
}
