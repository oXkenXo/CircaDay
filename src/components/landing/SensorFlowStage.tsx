"use client";

import { ArrowDown, CameraOff, MicOff, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Stage } from "@/components/ui/Stage";
import { EASE_OUT } from "@/lib/motion";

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
  { id: "b1", base: 24, peak: 46 },
  { id: "b2", base: 36, peak: 72 },
  { id: "b3", base: 48, peak: 90 },
  { id: "b4", base: 30, peak: 62 },
  { id: "b5", base: 56, peak: 96 },
  { id: "b6", base: 42, peak: 78 },
  { id: "b7", base: 28, peak: 54 },
  { id: "b8", base: 50, peak: 86 },
  { id: "b9", base: 34, peak: 64 },
  { id: "b10", base: 22, peak: 42 },
  { id: "b11", base: 38, peak: 70 },
  { id: "b12", base: 26, peak: 48 },
] as const;

/**
 * Panggung animasi alur sensor & privasi (Landing bagian 6 & dipakai ulang di /privacy):
 * Susunan 2 tingkat lega (nol teks terhimpit):
 * - Tingkat 1 (Di perangkatmu): Wajah bit LED + garis sapu 10 dtk | Meter bising 12 bar 5 dtk
 * - Batas tengah: Garis putus merah "video & suara berhenti di sini" + Jalur hijau "angka saja ↓"
 * - Tingkat 2 (Saran AI): Payload angka JSON → rekomendasi nyata + jaminan Saran lokal
 * Diputar otomatis SEKALI saat masuk viewport + tombol "Putar ulang".
 */
export function SensorFlowStage() {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [playCount, setPlayCount] = useState(0);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (reduced) {
      const t = setTimeout(() => setHasEntered(true), 0);
      return () => clearTimeout(t);
    }
    if (typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => {
        setHasEntered(true);
        setPlayCount(1);
      }, 0);
      return () => clearTimeout(t);
    }
    const el = rootRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          setPlayCount((c) => (c === 0 ? 1 : c));
          obs.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  const animateNow = !reduced && hasEntered && playCount > 0;

  return (
    <div ref={rootRef} className="w-full">
      <Stage
        ariaLabel="Animasi alur scan wajah 10 detik, cek bising 5 detik, dan batas privasi perangkat"
        motif="none"
        className="!p-5 sm:!p-6"
      >
        <div className="flex flex-col gap-4">
          {/* Kepala instrumen + tombol Putar ulang */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-stage-line">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-on-stage-2">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-stage-segar shrink-0"
              />
              <span className="font-medium text-on-stage">
                Di perangkatmu (browser)
              </span>
              <span aria-hidden="true" className="text-stage-line">
                ·
              </span>
              <span className="mono-slashed tabular">MediaPipe + Web Audio</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setHasEntered(true);
                setPlayCount((c) => c + 1);
              }}
              className="btn-press inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border border-stage-line bg-stage-well text-[14px] font-medium text-on-stage hover:border-on-stage-2 cursor-pointer transition-colors"
            >
              <RotateCcw
                size={14}
                strokeWidth={1.75}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>Putar ulang</span>
            </button>
          </div>

          <div key={playCount} className="flex flex-col gap-3.5">
            {/* TINGKAT 1: Dua sensor lokal berdampingan lega */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Kartu A: Wajah titik bit LED + garis sapu */}
              <div className="rounded-[16px] bg-stage-well border border-stage-line p-4 flex items-center gap-4">
                <div className="relative rounded-[12px] bg-stage border border-stage-line p-2.5 overflow-hidden shrink-0 flex items-center justify-center">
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
                            rx={1.5}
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

                  {/* Garis sapu pindai bergerak sekali dari atas ke bawah */}
                  <motion.div
                    aria-hidden="true"
                    initial={
                      animateNow ? { y: -6, opacity: 0 } : { y: 78, opacity: 0.65 }
                    }
                    animate={
                      animateNow
                        ? { y: [-6, 112, 112], opacity: [0, 1, 0] }
                        : { y: 78, opacity: 0.65 }
                    }
                    transition={
                      animateNow
                        ? { duration: 1.9, ease: EASE_OUT }
                        : { duration: 0.01 }
                    }
                    className="pointer-events-none absolute inset-x-1.5 top-0 h-[2px] bg-stage-segar"
                    style={{
                      boxShadow:
                        "0 0 12px 2px color-mix(in srgb, var(--stage-segar) 75%, transparent)",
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

              {/* Kartu B: Cek bising ruangan 5 detik dengan 12 bar LED */}
              <div className="rounded-[16px] bg-stage-well border border-stage-line p-4 flex flex-col justify-between gap-3">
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
                  className="h-14 rounded-[10px] bg-stage border border-stage-line px-2.5 py-2 flex items-end gap-1.5"
                >
                  {NOISE_BARS.map((bar, idx) => (
                    <motion.span
                      key={bar.id}
                      initial={{ scaleY: bar.base / 100 }}
                      animate={
                        animateNow
                          ? {
                              scaleY: [
                                bar.base / 100,
                                bar.peak / 100,
                                (bar.base + 14) / 100,
                                (bar.peak * 0.85) / 100,
                                bar.base / 100,
                              ],
                            }
                          : { scaleY: (bar.peak * 0.72) / 100 }
                      }
                      transition={
                        animateNow
                          ? {
                              duration: 1.85,
                              delay: idx * 0.05,
                              ease: EASE_OUT,
                            }
                          : { duration: 0.01 }
                      }
                      style={{ transformOrigin: "bottom" }}
                      className={`flex-1 h-full rounded-[3px] ${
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

            {/* BATAS PRIVASI: Video & suara berhenti vs Angka saja melintas */}
            <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_auto] gap-3 items-center">
              <div className="rounded-[12px] border border-dashed border-accent bg-stage-well px-4 py-2.5 flex items-center gap-3">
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

              <motion.div
                initial={animateNow ? { opacity: 0.35, y: -4 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  animateNow
                    ? { duration: 0.45, delay: 1.0, ease: EASE_OUT }
                    : { duration: 0.01 }
                }
                className="inline-flex items-center justify-center gap-2 rounded-full border border-stage-segar/60 bg-stage-well px-4 py-2 text-[14px] font-medium text-stage-segar whitespace-nowrap"
              >
                <span>angka saja</span>
                <ArrowDown
                  size={15}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
              </motion.div>
            </div>

            {/* TINGKAT 2: Saran AI hanya menerima ringkasan angka */}
            <motion.div
              initial={animateNow ? { opacity: 0.45 } : false}
              animate={{ opacity: 1 }}
              transition={
                animateNow
                  ? { duration: 0.45, delay: 1.3, ease: EASE_OUT }
                  : { duration: 0.01 }
              }
              className="rounded-[16px] bg-stage-well border border-stage-line p-4 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 items-center"
            >
              <div className="rounded-[10px] bg-stage border border-stage-line px-3.5 py-2.5 mono-slashed text-[14px] text-stage-segar leading-[1.55] tabular whitespace-nowrap">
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
            </motion.div>
          </div>
        </div>
      </Stage>
    </div>
  );
}
