"use client";

import { ArrowDown, CameraOff, MicOff } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Stage } from "@/components/ui/Stage";
import { EASE_IN_OUT, EASE_OUT, useTabVisible } from "@/lib/motion";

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
  { id: "b1", min: 22, mid: 48, peak: 34, dur: 1.45 },
  { id: "b2", min: 32, mid: 74, peak: 52, dur: 1.65 },
  { id: "b3", min: 44, mid: 92, peak: 64, dur: 1.35 },
  { id: "b4", min: 28, mid: 62, peak: 42, dur: 1.75 },
  { id: "b5", min: 48, mid: 96, peak: 70, dur: 1.4 },
  { id: "b6", min: 36, mid: 80, peak: 50, dur: 1.55 },
  { id: "b7", min: 26, mid: 56, peak: 38, dur: 1.7 },
  { id: "b8", min: 44, mid: 88, peak: 62, dur: 1.5 },
  { id: "b9", min: 32, mid: 66, peak: 44, dur: 1.6 },
  { id: "b10", min: 20, mid: 44, peak: 30, dur: 1.8 },
  { id: "b11", min: 34, mid: 72, peak: 48, dur: 1.52 },
  { id: "b12", min: 24, mid: 50, peak: 34, dur: 1.68 },
] as const;

/**
 * Panggung peraga alur sensor & privasi (Landing bagian 6 & dipakai ulang di /privacy):
 * - Sesuai DESIGN 9.4 (revisi 14 Des): animasi peraga (wajah LED disapu garis pindai,
 *   12 bar bising, aliran "angka saja" ke Saran AI) TERUS bergerak berulang.
 * - Berhenti otomatis saat keluar viewport (IntersectionObserver), tab tersembunyi
 *   (useTabVisible), dan saat prefers-reduced-motion.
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
      { rootMargin: "80px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isRunning = !reduced && tabVisible && inViewport;

  return (
    <div ref={rootRef} className="w-full">
      <Stage
        ariaLabel="Peraga alur scan wajah 10 detik, cek bising 5 detik, dan batas privasi perangkat"
        className="!p-5 sm:!p-6"
      >
        <div className="flex flex-col gap-4">
          {/* Kepala instrumen tanpa titik berkedip (slop #10) */}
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
              {/* Kotak A: Wajah titik bit LED + garis sapu kontinu */}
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

                  {/* Garis sapu pindai terus berulang saat terlihat di viewport */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      isRunning
                        ? { y: [4, 108, 4], opacity: [0.4, 1, 0.4] }
                        : { y: 64, opacity: 0.65 }
                    }
                    transition={
                      isRunning
                        ? {
                            duration: 2.6,
                            repeat: Infinity,
                            ease: EASE_IN_OUT,
                          }
                        : { duration: 0.01 }
                    }
                    className="pointer-events-none absolute inset-x-1.5 top-0 h-[2px] bg-stage-segar"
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

              {/* Kotak B: Cek bising ruangan 5 detik dengan 12 bar LED terus bergerak */}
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
                    <motion.span
                      key={bar.id}
                      animate={
                        isRunning
                          ? {
                              scaleY: [
                                bar.min / 100,
                                bar.mid / 100,
                                bar.peak / 100,
                                bar.min / 100,
                              ],
                            }
                          : { scaleY: (bar.mid * 0.72) / 100 }
                      }
                      transition={
                        isRunning
                          ? {
                              duration: bar.dur,
                              repeat: Infinity,
                              delay: idx * 0.08,
                              ease: EASE_IN_OUT,
                            }
                          : { duration: 0.01 }
                      }
                      style={{ transformOrigin: "bottom" }}
                      className={`flex-1 h-full rounded-[2px] ${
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
                <motion.span
                  aria-hidden="true"
                  animate={
                    isRunning
                      ? { y: [-2, 3, -2], opacity: [0.65, 1, 0.65] }
                      : { y: 0, opacity: 1 }
                  }
                  transition={
                    isRunning
                      ? { duration: 1.8, repeat: Infinity, ease: EASE_OUT }
                      : { duration: 0.01 }
                  }
                  className="inline-flex"
                >
                  <ArrowDown
                    size={15}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                  />
                </motion.span>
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
                <p className="text-[15px] text-on-stage leading-[1.5]">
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
