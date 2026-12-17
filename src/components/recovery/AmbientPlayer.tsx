"use client";

import { Pause, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE_OUT, useTabVisible } from "@/lib/motion";

type SoundKind = "brown" | "rain";

const TRACKS: {
  id: SoundKind;
  label: string;
  tech: string;
}[] = [
  { id: "brown", label: "Dengung hangat", tech: "brown noise" },
  { id: "rain", label: "Hujan lembut", tech: "suara hujan" },
];

const EQ_BARS = [
  { min: 0.25, mid: 0.62, max: 0.95, dur: "0.95s", delay: "0s" },
  { min: 0.35, mid: 0.92, max: 0.55, dur: "1.15s", delay: "-0.3s" },
  { min: 0.22, mid: 0.5, max: 0.88, dur: "1.05s", delay: "-0.6s" },
];

function fillAmbientNoiseBuffer(output: Float32Array, kind: SoundKind) {
  // LCG deterministik agar bebas react-hooks/purity sekaligus menghasilkan derau halus
  let seed = kind === "brown" ? 0x2f6e2b1 : 0x51a7c3d;
  let lastOut = 0;
  for (let i = 0; i < output.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    if (kind === "brown") {
      lastOut = (lastOut + 0.02 * white) / 1.02;
      output[i] = lastOut * 3.2;
    } else {
      lastOut = 0.86 * lastOut + 0.14 * white;
      output[i] = lastOut * 1.4;
    }
  }
}

/**
 * Strip tipis suara latar (FR-17, A7):
 * - Nama manusiawi ("Dengung hangat" · "brown noise", "Hujan lembut" · "suara hujan").
 * - Ikon Play/Pause Lucide berganti mulus + label pendek ("Mulai" / "Jeda" / "Lanjut").
 * - Bar suara kecil bergerak saat diputar (jeda saat dijeda, tab tersembunyi, atau reduced motion).
 * - Volume dengan ikon VolumeX/Volume1/Volume2 dinamis + persen tabular.
 */
export function AmbientPlayer() {
  const reduced = useReducedMotion();
  const tabVisible = useTabVisible();
  const [activeTrack, setActiveTrack] = useState<SoundKind | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(35);
  const lastNonZeroVolRef = useRef(35);

  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const destroyAudio = () => {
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
  };

  useEffect(() => {
    return () => destroyAudio();
  }, []);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = (volume / 100) * 0.25;
    }
  }, [volume]);

  const handleTrackToggle = (kind: SoundKind) => {
    // Jika trek sama sedang diputar → Jeda
    if (activeTrack === kind && isPlaying) {
      if (ctxRef.current && ctxRef.current.state === "running") {
        void ctxRef.current.suspend().catch(() => {});
      }
      setIsPlaying(false);
      return;
    }

    // Jika trek sama sedang dijeda → Lanjut
    if (activeTrack === kind && !isPlaying && ctxRef.current) {
      void ctxRef.current.resume().catch(() => {});
      setIsPlaying(true);
      return;
    }

    // Mulai trek baru
    destroyAudio();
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
      fillAmbientNoiseBuffer(buffer.getChannelData(0), kind);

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
      setActiveTrack(kind);
      setIsPlaying(true);
    } catch {
      // Lingkungan tanpa Web Audio tetap memperbarui status UI secara halus
      setActiveTrack(kind);
      setIsPlaying(true);
    }
  };

  const handleToggleMute = () => {
    if (volume > 0) {
      lastNonZeroVolRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastNonZeroVolRef.current > 0 ? lastNonZeroVolRef.current : 35);
    }
  };

  const VolumeIcon =
    volume === 0 ? VolumeX : volume <= 55 ? Volume1 : Volume2;

  return (
    <section
      id="suara-latar"
      aria-label="Suara latar fokus"
      data-paused={!isPlaying || !tabVisible || reduced ? "true" : undefined}
      className="rounded-[4px] bg-surface border border-border shadow-[var(--shadow-panel)] px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 lg:gap-6"
    >
      <div className="flex flex-wrap items-center justify-between lg:justify-start gap-3 lg:gap-5 shrink-0">
        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-medium text-ink">Suara latar</span>
          <span className="text-[14px] text-ink-2">
            Diputar lokal di browser saat kamu bekerja
          </span>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-[200px] shrink-0">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={
              volume === 0 ? "Nyalakan suara latar" : "Bisukan suara latar"
            }
            title={volume === 0 ? "Nyalakan suara latar" : "Bisukan suara latar"}
            className="hit inline-flex items-center justify-center w-8 h-8 rounded-full text-ink hover:bg-bg transition-colors cursor-pointer shrink-0"
          >
            <VolumeIcon
              size={18}
              strokeWidth={1.75}
              absoluteStrokeWidth
              aria-hidden="true"
            />
          </button>
          <input
            id="ambient-volume"
            aria-label="Volume suara latar"
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-valuetext={`${volume}%`}
            className="w-full h-2 accent-ink cursor-pointer"
          />
          <span className="text-[14px] text-ink tabular min-w-[4ch] text-right">
            {volume}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:flex-1 lg:max-w-[600px]">
        {TRACKS.map((track) => {
          const isSelected = activeTrack === track.id;
          const playingThis = isSelected && isPlaying;
          const pausedThis = isSelected && !isPlaying;
          const actionLabel = playingThis
            ? "Jeda"
            : pausedThis
              ? "Lanjut"
              : "Mulai";

          return (
            <div
              key={track.id}
              className={`flex items-center justify-between gap-3 pl-3.5 pr-2 py-2 rounded-[4px] border transition-colors duration-[var(--dur-fast)] ${
                playingThis
                  ? "border-ink bg-bg"
                  : "border-border bg-surface hover:border-ink-2"
              }`}
            >
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-medium text-ink leading-tight whitespace-nowrap">
                    {track.label}
                  </span>
                  {playingThis ? (
                    <span
                      aria-hidden="true"
                      className="inline-flex items-end gap-[2px] h-3.5 shrink-0"
                    >
                      {EQ_BARS.map((bar, i) => (
                        <span
                          key={i}
                          style={
                            {
                              "--abar-min": bar.min,
                              "--abar-mid": bar.mid,
                              "--abar-max": bar.max,
                              "--abar-dur": bar.dur,
                              "--abar-delay": bar.delay,
                            } as React.CSSProperties
                          }
                          className="cd-ambient-bar w-[2.5px] h-full rounded-[1px] bg-ink"
                        />
                      ))}
                    </span>
                  ) : null}
                </div>
                <span className="text-[14px] text-ink-2 leading-tight">
                  {track.tech}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleTrackToggle(track.id)}
                aria-pressed={playingThis}
                aria-label={`${actionLabel} ${track.label}`}
                title={`${actionLabel} ${track.label} (${track.tech})`}
                className={`btn-press inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-full text-[14px] font-medium whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                  playingThis
                    ? "bg-ink text-on-ink"
                    : "bg-surface text-ink border border-border hover:border-ink-2"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={playingThis ? "pause" : "play"}
                    initial={reduced ? false : { opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.8 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.14, ease: EASE_OUT }
                    }
                    className="inline-flex items-center"
                    aria-hidden="true"
                  >
                    {playingThis ? (
                      <Pause
                        size={14}
                        strokeWidth={2}
                        absoluteStrokeWidth
                      />
                    ) : (
                      <Play size={14} strokeWidth={2} absoluteStrokeWidth />
                    )}
                  </motion.span>
                </AnimatePresence>
                <span>{actionLabel}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
