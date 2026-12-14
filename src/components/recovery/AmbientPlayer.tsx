"use client";

import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

type SoundKind = "brown" | "rain";

/**
 * Strip tipis suara latar (FR-17, FRONTEND.md 8.2):
 * Satu baris rapi di desktop: Brown noise + Hujan lembut + Volume.
 */
export function AmbientPlayer() {
  const [playing, setPlaying] = useState<SoundKind | null>(null);
  const [volume, setVolume] = useState(35);

  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopAudio = () => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch {
        // Abaikan
      }
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    gainRef.current = null;
    setPlaying(null);
  };

  useEffect(() => {
    return () => stopAudio();
  }, []);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = (volume / 100) * 0.25;
    }
  }, [volume]);

  const startSound = (kind: SoundKind) => {
    if (playing === kind) {
      stopAudio();
      return;
    }
    stopAudio();

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const sampleRate = ctx.sampleRate;
      const bufferSize = sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
      const output = buffer.getChannelData(0);

      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (kind === "brown") {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          output[i] = lastOut * 3.2;
        } else {
          lastOut = 0.86 * lastOut + 0.14 * white;
          output[i] = lastOut * 1.4;
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = kind === "brown" ? "lowpass" : "bandpass";
      filter.frequency.value = kind === "brown" ? 360 : 950;
      filter.Q.value = kind === "brown" ? 0.7 : 0.6;

      const gain = ctx.createGain();
      gain.gain.value = (volume / 100) * 0.25;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      sourceRef.current = src;
      gainRef.current = gain;
      setPlaying(kind);
    } catch {
      stopAudio();
    }
  };

  return (
    <section
      id="suara-latar"
      aria-label="Suara latar fokus"
      className="rounded-[16px] bg-surface border border-border px-4 sm:px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
    >
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-2 shrink-0 mr-1">
          <Volume2
            size={16}
            strokeWidth={1.75}
            absoluteStrokeWidth
            aria-hidden="true"
          />
          <span>Suara latar</span>
        </span>
        <Button
          variant="toggle"
          active={playing === "brown"}
          onClick={() => startSound("brown")}
          className="!h-10 !px-3.5 text-[14px] shrink-0"
        >
          {playing === "brown" ? "Hentikan brown" : "Brown noise"}
        </Button>
        <Button
          variant="toggle"
          active={playing === "rain"}
          onClick={() => startSound("rain")}
          className="!h-10 !px-3.5 text-[14px] shrink-0"
        >
          {playing === "rain" ? "Hentikan hujan" : "Hujan lembut"}
        </Button>
      </div>

      <div className="flex items-center gap-2.5 md:w-[196px] shrink-0">
        <label
          htmlFor="ambient-volume"
          className="text-[14px] text-ink-2 whitespace-nowrap"
        >
          Vol
        </label>
        <input
          id="ambient-volume"
          aria-label="Volume suara latar"
          type="range"
          min={5}
          max={100}
          step={5}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-valuetext={`${volume}%`}
          className="w-full h-2 accent-ink cursor-pointer"
        />
        <span className="text-[14px] text-ink tabular min-w-[3.5ch] text-right">
          {volume}%
        </span>
      </div>
    </section>
  );
}
