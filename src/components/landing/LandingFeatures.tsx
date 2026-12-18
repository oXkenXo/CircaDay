"use client";

import { CalendarClock, ScanFace, Wind } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EnergySplash } from "@/components/ui/EnergySplash";
import { ScrollWordReveal } from "@/components/motion/ScrollWordReveal";
import { Stage } from "@/components/ui/Stage";
import { fallbackSchedule } from "@/lib/ai/fallback/schedule";
import { DEFAULT_RECOVERY_PROTOCOLS } from "@/lib/cms/fallback";
import { EASE_OUT } from "@/lib/motion";
import {
  type EngineInput,
  type Load,
  simulate,
} from "@/lib/engine/engine";

const DEMO_TASKS: { id: string; title: string; load: Load }[] = [
  { id: "t1", title: "Ngerjain laporan praktikum", load: "heavy" },
  { id: "t2", title: "Balas email kelompok", load: "medium" },
  { id: "t3", title: "Rapikan catatan kuliah", load: "light" },
];

const makeEngineInput = (
  sleepHours: number,
  coffeeHour: number,
): EngineInput => ({
  wakeHour: 6,
  bedTime: 23.5,
  sleepHours,
  targetSleepHours: 8,
  chronotype: "normal",
  caffeineSensitivity: "normal",
  mentalState: "biasa",
  screenHours: 6,
  screenIntensity: "sedang",
  screenOffTime: 23,
  caffeine: [{ time: coffeeHour, mg: 95 }],
  tasks: [],
  recovery: [],
  noise: null,
  fatigue: null,
});

const DEMO_ENGINE_INPUT = makeEngineInput(6, 16);

// Peta mini 7×24 (hari contoh deterministik, warna token panggung matte seperti /history)
const MINI_WEEK_DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;
const MINI_SHIFT_MIN = [-30, 0, 40, -50, 10, 60, -20] as const;
const MINI_COFFEE = [16, 15, 17, 16.5, 14, 19, 16] as const;

function miniWeek() {
  return MINI_WEEK_DAYS.map((label, d) => {
    const sleepHours = Math.max(4, Math.min(9, 6 + MINI_SHIFT_MIN[d] / 30));
    const sim = simulate(makeEngineInput(sleepHours, MINI_COFFEE[d]));
    return { label, rows: sim.rows, energyAtBed: sim.energyAtBed };
  });
}

function stageCellClass(phase: "awake" | "sleep", zone: string): string {
  if (phase === "sleep") return "cell-sleep-hatch";
  if (zone === "Puncak") return "bg-stage-segar";
  if (zone === "Stabil") return "bg-stage-cukup";
  if (zone === "Rendah") return "bg-stage-lelah";
  return "bg-accent";
}

/**
 * Bagian "Lalu apa yang kamu dapat" (landing, setelah "Satu perubahan kecil"):
 * Satu panggung utama berisi 3 pratinjau fitur hidup (bukan grid kartu):
 * 1. Jadwal tugas disusun AI — baris tugas berpindah posisi sesuai energi + label sumber.
 * 2. Sesi pemulihan 30 detik — meter bonus terisi berulang.
 * 3. Riwayat 7 hari — peta energi 7×24 mini + satu kalimat pola.
 * Gerak berulang selama terlihat dan berhenti di luar viewport / tab tersembunyi / reduced motion.
 */
export function LandingFeatures() {
  const reduced = useReducedMotion();
  const [inViewport, setInViewport] = useState(true);
  const [fillStep, setFillStep] = useState(0);
  const [shuffled, setShuffled] = useState(false);

  // Satu IntersectionObserver untuk seluruh bagian
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const el = document.getElementById("dapat");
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

  // Meter bonus terisi berulang (2,4 dtk siklus) saat terlihat
  useEffect(() => {
    if (reduced || !inViewport) return;
    const id = setInterval(() => {
      setFillStep((s) => (s + 1) % 11);
    }, 2400);
    return () => clearInterval(id);
  }, [reduced, inViewport]);

  // Jadwal tugas: dua susunan bergantian (animasi baris berpindah posisi)
  useEffect(() => {
    if (reduced || !inViewport) return;
    const id = setInterval(() => {
      setShuffled((v) => !v);
    }, 3200);
    return () => clearInterval(id);
  }, [reduced, inViewport]);

  // Jadwal asli dari fallback lokal (rumus yang sama dengan di simulator)
  const baseCurve = useMemo(() => simulate(DEMO_ENGINE_INPUT).E, []);
  const schedule = useMemo(() => {
    return fallbackSchedule({
      energyProfile: {
        wakeHour: DEMO_ENGINE_INPUT.wakeHour,
        bedHour: DEMO_ENGINE_INPUT.bedTime,
        curve: baseCurve,
        peakHours: [],
        criticalHours: [],
      },
      tasks: DEMO_TASKS,
      engineInput: DEMO_ENGINE_INPUT,
    });
  }, [baseCurve]);

  const scheduledById = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of schedule.scheduledTasks) map.set(s.id, s.hour);
    return map;
  }, [schedule]);

  // Susunan tampil: sesi A = urut jadwal (heavy pagi), sesi B = urut input (acak) → baris berpindah
  const orderedTasks = useMemo(() => {
    if (shuffled) return DEMO_TASKS;
    return [...DEMO_TASKS].sort(
      (a, b) => (scheduledById.get(a.id) ?? 0) - (scheduledById.get(b.id) ?? 0),
    );
  }, [shuffled, scheduledById]);

  const week = useMemo(() => miniWeek(), []);
  const bestDay = useMemo(() => {
    let best = week[0];
    for (const d of week) if (d.energyAtBed > best.energyAtBed) best = d;
    return best;
  }, [week]);

  const meterFill = Math.round((fillStep / 10) * 100);
  const maxRecoveryBoost = useMemo(
    () => Math.max(...DEFAULT_RECOVERY_PROTOCOLS.map((p) => p.energy_boost), 6),
    [],
  );

  return (
    <section
      id="dapat"
      aria-labelledby="sec-dapat"
      className="relative overflow-hidden bg-band border-y border-border py-16 lg:py-24"
    >
      {/* Percikan energi 2/2 landing (DESIGN 4.9): margin kiri bawah di luar panggung, disembunyikan < 768px (maks 1 di mobile) */}
      <EnergySplash
        zone="cukup"
        seed={23}
        className="hidden md:block absolute bottom-2 -left-16 lg:-left-12 xl:-left-4 w-[300px] lg:w-[360px] z-0"
      />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-start">
          {/* Kiri 7 kolom: panggung utama berisi 3 pratinjau fitur hidup */}
          <div className="col-span-4 md:col-span-8 lg:col-span-7 min-w-0 order-2 lg:order-1">
            <Stage
              ariaLabel="Pratinjau tiga fitur CircaDay: jadwal tugas AI, sesi pemulihan 30 detik, dan riwayat 7 hari"
              className="!p-5 sm:!p-6 flex flex-col gap-5"
            >
              {/* FITUR 1: Jadwal tugas disusun AI */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[15px] font-medium text-on-stage">
                    Jadwal tugas disusun AI
                  </span>
                  <span className="text-[14px] text-on-stage-2" aria-live="polite">
                    {shuffled ? "Dari AI" : "Saran lokal"} · tetap muncul walau AI
                    sedang sibuk
                  </span>
                </div>
                <div
                  role="img"
                  aria-label="Tiga tugas yang urutannya menyesuaikan kurva energi hari contoh"
                  className="flex flex-col gap-1.5"
                >
                  <AnimatePresence initial={false}>
                    {orderedTasks.map((task) => (
                      <motion.div
                        key={task.id}
                        layout={reduced ? undefined : "position"}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.42, ease: EASE_OUT }
                        }
                        className="flex items-center gap-2.5 rounded-[4px] bg-stage-well border border-stage-line px-3 py-2.5"
                      >
                        <span className="text-[14px] text-on-stage-2 tabular w-12 shrink-0">
                          {scheduledById.has(task.id)
                            ? `${String(scheduledById.get(task.id)).padStart(2, "0")}.00`
                            : "besok"}
                        </span>
                        <span className="text-[15px] text-on-stage truncate flex-1">
                          {task.title}
                        </span>
                        <span className="text-[14px] text-on-stage-2 shrink-0">
                          {task.load === "heavy"
                            ? "Berat"
                            : task.load === "medium"
                              ? "Sedang"
                              : "Ringan"}
                        </span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>

              <div className="border-t border-stage-line" />

              {/* FITUR 2: Sesi pemulihan 30 detik */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[15px] font-medium text-on-stage">
                    Isi ulang energi 30 detik
                  </span>
                  <span className="text-[14px] text-stage-segar tabular font-medium">
                    +{Math.max(1, Math.round((meterFill / 100) * maxRecoveryBoost))}% ·
                    langkah {Math.min(3, Math.ceil(fillStep / 4))} dari 3
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`Meter bonus pemulihan terisi ${meterFill}%`}
                  className="flex items-center gap-1"
                >
                  {Array.from({ length: 10 }, (_, i) => {
                    const filled = i < Math.ceil((fillStep / 10) * 10);
                    return (
                      <span
                        key={i}
                        className={`relative overflow-hidden h-7 flex-1 rounded-[3px] transition-colors duration-300 ${filled
                            ? "bg-stage-segar cell-sheen"
                            : "bg-stage-well border border-stage-line"
                          }`}
                      />
                    );
                  })}
                </div>
                <span className="text-[14px] text-on-stage-2">
                  Diverifikasi kamera atau mikrofon di perangkat — video dan
                  suara tidak pernah diunggah.
                </span>
              </div>

              <div className="border-t border-stage-line" />

              {/* FITUR 3: Riwayat 7 hari */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[15px] font-medium text-on-stage">
                    Riwayat 7 hari
                  </span>
                  <span className="text-[14px] text-on-stage-2 tabular">
                    Hari terbaikmu: {bestDay.label}
                  </span>
                </div>
                <div
                  role="img"
                  aria-label="Peta energi 7 hari × 24 jam hari contoh"
                  className="rounded-[4px] bg-stage-well border border-stage-line p-2 flex flex-col gap-1 overflow-hidden"
                >
                  {week.map((day) => (
                    <div key={day.label} className="flex items-center gap-1">
                      <span className="w-7 shrink-0 text-[14px] text-on-stage-2">
                        {day.label}
                      </span>
                      <div className="flex-1 flex gap-[2px]">
                        {day.rows.map((r) => (
                          <span
                            key={r.h}
                            className={`h-3.5 flex-1 rounded-[1px] ${stageCellClass(r.phase, r.zone)}`}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <span className="text-[14px] text-on-stage-2">
                  Pola minggu ini: tidur kurang dari 6 jam menurunkan energi
                  malam lebih cepat daripada kopi sore.
                </span>
              </div>
            </Stage>
          </div>

          {/* Kanan 5 kolom: judul + penjelasan + tautan tiap fitur */}
          <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-5 order-1 lg:order-2">
            <ScrollWordReveal
              id="sec-dapat"
              primary="Lalu apa yang"
              secondary="kamu dapat"
            />
            <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[48ch]">
              Baterainya bukan hanya grafik. CircaDay mengubahnya menjadi
              keputusan kecil yang bisa kamu jalankan hari ini — ketiganya bisa
              dicoba langsung tanpa akun.
            </p>

            <ul className="flex flex-col gap-1">
              <li>
                <Link
                  href="/hari-ini?aksi=jadwal"
                  className="group flex items-center justify-between gap-3 py-3 border-b border-border no-underline"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <CalendarClock
                      size={20}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                      className="text-ink-2 shrink-0"
                    />
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[15px] font-medium text-ink">
                        Atur jadwal otomatis
                      </span>
                      <span className="text-[14px] text-ink-2">
                        Susunan tugas menyesuaikan kurva energimu
                      </span>
                    </span>
                  </span>
                  <span className="text-[15px] font-medium text-ink link-clean shrink-0">
                    Coba
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/recovery"
                  className="group flex items-center justify-between gap-3 py-3 border-b border-border no-underline"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Wind
                      size={20}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                      className="text-ink-2 shrink-0"
                    />
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[15px] font-medium text-ink">
                        Isi ulang energi 30 detik
                      </span>
                      <span className="text-[14px] text-ink-2">
                        Napas terpandu dengan bonus terukur
                      </span>
                    </span>
                  </span>
                  <span className="text-[15px] font-medium text-ink link-clean shrink-0">
                    Coba
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/history"
                  className="group flex items-center justify-between gap-3 py-3 no-underline"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <ScanFace
                      size={20}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                      className="text-ink-2 shrink-0"
                    />
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[15px] font-medium text-ink">
                        Riwayat &amp; pola mingguan
                      </span>
                      <span className="text-[14px] text-ink-2">
                        Peta 7 hari dan tren energimu
                      </span>
                    </span>
                  </span>
                  <span className="text-[15px] font-medium text-ink link-clean shrink-0">
                    Buka
                  </span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
