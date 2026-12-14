"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Slider } from "@/components/ui/Slider";

type SoundKind = "brown" | "rain";

/**
 * Generator suara latar (FR-17): brown noise & hujan lembut via Web Audio API.
 * Seluruh audio dibangkitkan lokal di browser tanpa mengunduh file media.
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
          // Hujan lembut: pink-ish noise dengan sedikit modulasi lembut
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
    <Panel id="suara-latar" title="Suara latar">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="toggle"
            active={playing === "brown"}
            onClick={() => startSound("brown")}
          >
            {playing === "brown" ? "Hentikan brown noise" : "Putar brown noise"}
          </Button>
          <Button
            variant="toggle"
            active={playing === "rain"}
            onClick={() => startSound("rain")}
          >
            {playing === "rain" ? "Hentikan hujan lembut" : "Putar hujan lembut"}
          </Button>
        </div>

        <div className="max-w-[320px]">
          <Slider
            id="ambient-volume"
            label="Volume"
            valueText={`${volume}%`}
            value={volume}
            min={5}
            max={100}
            step={5}
            onChange={setVolume}
          />
        </div>
      </div>
    </Panel>
  );
}
