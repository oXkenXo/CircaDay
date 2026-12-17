"use client";

import { ArrowDown, CameraOff, MicOff } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Stage } from "@/components/ui/Stage";
import { useTabVisible } from "@/lib/motion";

// Peta wajah 15×16 dalam titik bit LED (0 = kosong, 1 = kontur wajah, 2 = mata/mulut landmark)
const FACE_MASK: readonly string[] = [
  "....1111111....",
  "..11111111111..",
  ".1111111111111.",
  ".1111111111111.",
  "111111111111111",
  "111222111222111",
  "111222111222111",
  "111111111111111",
  "111111121111111",
  "111111121111111",
  "111111111111111",
  ".1112222222111.",
  ".1111222221111.",
  "..11111111111..",
  "...111111111...",
  ".....11111.....",
];

const NOISE_BARS = [
  { id: "b1", min: 0.22, mid: 0.48, peak: 0.34, dur: "1.45s", delay: "0s" },
  { id: "b2", min: 0.32, mid: 0.74, peak: 0.52, dur: "1.65s", delay: "0.08s" },
  { id: "b3", min: 0.44, mid: 0.92, peak: 0.64, dur: "1.35s", delay: "0.16s" },
  { id: "b4", min: 0.28, mid: 0.62, peak: 0.42, dur: "1.75s", delay: "0.24s" },
  { id: "b5", min: 0.48, mid: 0.96, peak: 0.7, dur: "1.40s", delay: "0.32s" },
  { id: "b6", min: 0.36, mid: 0.8, peak: 0.5, dur: "1.55s", delay: "0.40s" },
  { id: "b7", min: 0.26, mid: 0.56, peak: 0.38, dur: "1.70s", delay: "0.48s" },
  { id: "b8", min: 0.44, mid: 0.88, peak: 0.62, dur: "1.50s", delay: "0.56s" },
  { id: "b9", min: 0.32, mid: 0.66, peak: 0.44, dur: "1.60s", delay: "0.64s" },
  { id: "b10", min: 0.2, mid: 0.44, peak: 0.3, dur: "1.80s", delay: "0.72s" },
  { id: "b11", min: 0.34, mid: 0.72, peak: 0.48, dur: "1.52s", delay: "0.80s" },
  { id: "b12", min: 0.24, mid: 0.5, peak: 0.34, dur: "1.68s", delay: "0.88s" },
] as const;

/**
 * Panggung peraga alur sensor & privasi (Landing bagian 6 & dipakai ulang di /privacy):
 * - Memakai animasi GPU CSS murni (`.cd-scan-line`, `.cd-noise-bar`, `.cd-arrow-pulse`)
 *   agar selalu berjalan mulus di mobile Safari/Chrome tanpa pernah macet saat scroll.
 * - Berhenti otomatis (`data-paused="true"`) saat keluar viewport (`IntersectionObserver`),
 *   tab tersembunyi (`useTabVisible`), dan saat `prefers-reduced-motion`.
 * - Semua wadah dalam memakai radius tegas 4px (DESIGN 4.2).
 */
export function SensorFlowStage() {
  const reduced = useReducedMotion();
  const tabVisible = useTabVisible();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [inViewport, setInViewport] = useState(true);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const el = rootRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInViewport(entry.isIntersecting);
      },
      { rootMargin: "120px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isPaused = Boolean(reduced) || !tabVisible || !inViewport;

  return (
    <div
      ref={rootRef}
      data-paused={isPaused ? "true" : undefined}
      className="w-full"
    >
      <Stage
        ariaLabel="Peraga alur scan wajah 10 detik, cek bising 5 detik, dan batas privasi perangkat"
        className="!p-5 sm:!p-6"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-stage-line">
            <span className="text-[14px] font-medium text-on-stage">
              Di perangkatmu (browser)
            </span>
            <span className="mono-slashed text-[14px] text-on-stage-2 tabular">
              MediaPipe + Web Audio
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {/* TINGKAT 1: Dua sensor lokal berdampingan lega */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Kotak A: Wajah titik bit LED + garis sapu GPU CSS kontinu */}
              <div className="rounded-[4px] bg-stage-well border border-stage-line p-4 flex items-center gap-4">
                <div className="relative rounded-[4px] bg-stage border border-stage-line p-2.5 overflow-hidden shrink-0 flex items-center justify-center">
                  <svg
                    viewBox="0 0 120 128"
                    width="96"
                    height="102"
                    role="img"
                    aria-label="Wajah dari titik bit LED yang dipindai garis vertikal untuk membaca kedipan mata dan menguap."
                    className="block"
                  >
                    {FACE_MASK.map((row, r) =>
                      Array.from(row).map((ch, c) => {
                        if (ch === ".") return null;
                        const isLandmark = ch === "2";
                        return (
                          <rect
                            key={`${r}-${c}`}
                            x={c * 8 + 1}
                            y={r * 8 + 1}
                            width={5.5}
                            height={5.5}
                            rx={1}
                            fill={
                              isLandmark
                                ? "var(--stage-segar)"
                                : "var(--stage-cukup)"
                            }
                            opacity={isLandmark ? 0.96 : 0.45}
                          />
                        );
                      }),
                    )}
                  </svg>

                  {/* Garis sapu pindai GPU CSS kontinu */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-1.5 top-0 h-[2px] bg-stage-segar ${
                      reduced ? "translate-y-[64px] opacity-65" : "cd-scan-line"
                    }`}
                    style={{
                      boxShadow:
                        "0 0 10px 2px color-mix(in srgb, var(--stage-segar) 70%, transparent)",
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="text-[15px] font-medium text-on-stage">
                    Scan wajah 10 detik
                  </span>
                  <span className="mono-slashed text-[15px] font-medium text-stage-segar tabular">
                    Lelah 62
                  </span>
                  <span className="text-[14px] text-on-stage-2 leading-[1.45]">
                    19 kedip/mnt · 1 menguap terdeteksi lokal
                  </span>
                </div>
              </div>

              {/* Kotak B: Cek bising ruangan 5 detik dengan 12 bar LED GPU CSS kontinu */}
              <div className="rounded-[4px] bg-stage-well border border-stage-line p-4 flex flex-col justify-between gap-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px] font-medium text-on-stage">
                    Cek bising 5 detik
                  </span>
                  <span className="mono-slashed text-[14px] font-medium text-stage-segar tabular">
                    Sedang · 56 dB
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="h-14 rounded-[4px] bg-stage border border-stage-line px-2.5 py-2 flex items-end gap-1.5"
                >
                  {NOISE_BARS.map((bar, idx) => (
                    <span
                      key={bar.id}
                      style={
                        {
                          "--bar-min": bar.min,
                          "--bar-mid": bar.mid,
                          "--bar-peak": bar.peak,
                          "--bar-dur": bar.dur,
                          "--bar-delay": bar.delay,
                          transform: reduced
                            ? `scaleY(${(bar.mid * 0.72).toFixed(2)})`
                            : undefined,
                        } as CSSProperties
                      }
                      className={`flex-1 h-full rounded-[2px] ${
                        reduced ? "origin-bottom" : "cd-noise-bar"
                      } ${
                        idx === 2 || idx === 4 || idx === 7
                          ? "bg-stage-segar"
                          : "bg-stage-cukup"
                      }`}
                    />
                  ))}
                </div>

                <span className="text-[14px] text-on-stage-2">
                  Mikrofon mati otomatis setelah kategori bising dicatat.
                </span>
              </div>
            </div>

            {/* BATAS PRIVASI: Dinding merah putus-putus vs Jalur "angka saja" terus mengalir */}
            <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_auto] gap-3 items-center">
              <div className="rounded-[4px] border border-dashed border-accent bg-stage-well px-4 py-2.5 flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-accent shrink-0">
                  <CameraOff
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    aria-hidden="true"
                  />
                  <MicOff
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    aria-hidden="true"
                  />
                </div>
                <span className="text-[14px] font-medium text-on-stage">
                  Video &amp; suara berhenti di sini — tidak pernah diunggah
                </span>
              </div>

              <div className="inline-flex items-center justify-center gap-2 rounded-[4px] border border-stage-segar/60 bg-stage-well px-4 py-2 text-[14px] font-medium text-stage-segar whitespace-nowrap">
                <span>angka saja</span>
                <span
                  aria-hidden="true"
                  className={`inline-flex ${reduced ? "" : "cd-arrow-pulse"}`}
                >
                  <ArrowDown
                    size={15}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                  />
                </span>
              </div>
            </div>

            {/* TINGKAT 2: Saran AI hanya menerima ringkasan angka */}
            <div className="rounded-[4px] bg-stage-well border border-stage-line p-4 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 items-center">
              <div className="rounded-[4px] bg-stage border border-stage-line px-3.5 py-2.5 mono-slashed text-[14px] text-stage-segar leading-[1.55] tabular whitespace-nowrap">
                lelah: 62
                <br />
                bising: sedang
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-[15px] font-medium text-on-stage">
                    Saran AI
                  </span>
                  <span className="text-[14px] text-on-stage-2">
                    Jika sibuk → Saran lokal
                  </span>
                </div>
                <p className="text-[15px] text-on-stage leading-[1.5] hanging-quote">
                  “Geser tugas berat ke pagi dan ambil jeda pemulihan 30 detik
                  jam 15.00.”
                </p>
              </div>
            </div>
          </div>
        </div>
      </Stage>
    </div>
  );
}
