"use client";

import { RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { MiniBattery } from "@/components/battery/Battery24";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Stage } from "@/components/ui/Stage";
import {
  applyWhatIf,
  type EngineInput,
  simulate,
  zoneOf,
} from "@/lib/engine/engine";
import { ZONE_LABEL } from "@/lib/format";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";

/**
 * Contoh hari kerja menengah (34% saat tidur) agar baik faktor penguras
 * maupun pengisi sama-sama terlihat bergerak dari mesin energi CircaDay.
 */
const BASE_PRESET: EngineInput = {
  wakeHour: 7,
  bedTime: 23,
  sleepHours: 6.5,
  targetSleepHours: 8,
  chronotype: "normal",
  caffeineSensitivity: "normal",
  mentalState: "biasa",
  screenHours: 6,
  screenIntensity: "sedang",
  screenOffTime: 22.5,
  caffeine: [{ time: 14, mg: 95 }],
  tasks: [
    { hour: 10, load: "medium" },
    { hour: 14, load: "medium" },
  ],
  recovery: [],
  noise: null,
  fatigue: null,
};

interface BalanceFactor {
  id: string;
  label: string;
  shortSpec: string;
  side: "drain" | "fill";
  reason: string;
  apply: (base: EngineInput) => EngineInput;
}

const FACTORS: readonly BalanceFactor[] = [
  {
    id: "kurang-tidur",
    label: "Kurang tidur",
    shortSpec: "Tidur 4,5 jam",
    side: "drain",
    reason:
      "Utang tidur langsung menurunkan daya awal baterai sejak kamu membuka mata.",
    apply: (base) => ({ ...base, sleepHours: 4.5 }),
  },
  {
    id: "layar-larut",
    label: "Layar sampai larut",
    shortSpec: "11 jam · HP off 23.00",
    side: "drain",
    reason:
      "Durasi layar panjang hingga jam tidur menguras baterai malam serta menekan kesiapan tidur.",
    apply: (base) =>
      applyWhatIf(
        { ...base, screenHours: 11, screenIntensity: "tinggi" },
        { screenOffTime: 23 },
      ),
  },
  {
    id: "tugas-berat",
    label: "Tumpukan tugas berat",
    shortSpec: "+2 sesi fokus sore",
    side: "drain",
    reason:
      "Tugas berat di jam energi rendah menyedot cadangan daya jauh lebih cepat dibanding tugas ringan.",
    apply: (base) => ({
      ...base,
      tasks: [
        ...base.tasks,
        { hour: 15, load: "heavy" },
        { hour: 17, load: "heavy" },
      ],
    }),
  },
  {
    id: "ruangan-bising",
    label: "Ruangan bising",
    shortSpec: "Bising 3 jam sore",
    side: "drain",
    reason:
      "Kebisingan tinggi memaksa otak menyaring gangguan sehingga energi turun lebih tajam.",
    apply: (base) => ({
      ...base,
      noise: { time: 15, category: "Bising" },
    }),
  },
  {
    id: "tidur-cukup",
    label: "Tidur cukup 8 jam",
    shortSpec: "Penuhi target tidur",
    side: "fill",
    reason:
      "Memenuhi target tidur memulai pagi dengan baterai penuh dan kurva siang yang jauh lebih landai.",
    apply: (base) => ({ ...base, sleepHours: 8 }),
  },
  {
    id: "tidur-siang",
    label: "Tidur siang singkat",
    shortSpec: "20 menit jam 13.00",
    side: "fill",
    reason:
      "Istirahat pendek di tengah hari meredam penurunan sirkadian sore tanpa membuat pusing.",
    apply: (base) => applyWhatIf(base, { napMinutes: 20 }),
  },
  {
    id: "pemulihan-30d",
    label: "Pemulihan 30 detik",
    shortSpec: "2× napas & peregangan",
    side: "fill",
    reason:
      "Dua sesi pemulihan singkat di sela kerja mengisi ulang cadangan daya tanpa sisa kafein malam.",
    apply: (base) => ({
      ...base,
      recovery: [
        ...base.recovery,
        { time: 14, boost: 12 },
        { time: 18, boost: 10 },
      ],
    }),
  },
  {
    id: "kopi-awal",
    label: "Kopi lebih awal",
    shortSpec: "Geser ke 11.00",
    side: "fill",
    reason:
      "Kafein tetap membantu fokus pagi tetapi tidak lagi menyisakan beban kafein saat waktu tidur.",
    apply: (base) => applyWhatIf(base, { lastCaffeineTime: 11 }),
  },
];

/**
 * Bagian 4 Landing: Neraca interaktif "Yang menguras dan mengisi" di atas Panggung (DESIGN 4.2 & 9.5):
 * - Semua wadah radius tegas 4px, semua teks rata kiri (>= 14px), 0 overflow
 * - Indikator pilihan meluncur halus (`layoutId` + `SPRING_SNAP`), angka `RollingNumber`, teks memudar silang.
 */
export function EnergyBalance() {
  const reduced = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  const baseResult = useMemo(() => simulate(BASE_PRESET), []);

  const evaluated = useMemo(() => {
    return FACTORS.map((factor) => {
      const sim = simulate(factor.apply(BASE_PRESET));
      const deltaBed = Math.round(sim.energyAtBed - baseResult.energyAtBed);
      const deltaSleep = Math.round(
        sim.sleepReadiness - baseResult.sleepReadiness,
      );
      return { factor, sim, deltaBed, deltaSleep };
    });
  }, [baseResult]);

  const activeId = hoveredId ?? pinnedId;
  const activeEntry = evaluated.find((e) => e.factor.id === activeId) ?? null;
  const shownResult = activeEntry ? activeEntry.sim : baseResult;
  const shownPct = Math.round(shownResult.energyAtBed);
  const shownZone = zoneOf(shownResult.energyAtBed);
  const deltaBed = activeEntry ? activeEntry.deltaBed : 0;
  const deltaSleep = activeEntry ? activeEntry.deltaSleep : 0;

  const drainItems = evaluated.filter((e) => e.factor.side === "drain");
  const fillItems = evaluated.filter((e) => e.factor.side === "fill");

  const renderFactorButton = (entry: (typeof evaluated)[number]) => {
    const { factor, deltaBed: dBed, deltaSleep: dSleep } = entry;
    const isDrain = factor.side === "drain";
    const isActive = activeId === factor.id;
    const primaryDelta = dBed !== 0 ? dBed : dSleep;
    const deltaLabel =
      primaryDelta > 0
        ? `+${primaryDelta}`
        : primaryDelta < 0
          ? `${primaryDelta}`
          : "0";

    return (
      <button
        key={factor.id}
        type="button"
        aria-pressed={pinnedId === factor.id}
        onMouseEnter={() => setHoveredId(factor.id)}
        onMouseLeave={() =>
          setHoveredId((cur) => (cur === factor.id ? null : cur))
        }
        onFocus={() => setHoveredId(factor.id)}
        onBlur={() => setHoveredId((cur) => (cur === factor.id ? null : cur))}
        onClick={() =>
          setPinnedId((cur) => (cur === factor.id ? null : factor.id))
        }
        className="btn-press relative !whitespace-normal w-full min-w-0 text-left rounded-[4px] border border-stage-line bg-stage-well/55 hover:border-on-stage-2 px-3.5 py-3 min-h-[56px] flex items-center justify-between gap-2.5 cursor-pointer transition-colors duration-[var(--dur-select)]"
      >
        {isActive ? (
          <motion.span
            layoutId="neraca-active-row"
            transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 rounded-[4px] bg-stage-well border ${
              isDrain ? "border-accent" : "border-stage-segar"
            }`}
          />
        ) : null}

        <div className="relative z-10 flex items-start gap-2.5 min-w-0 flex-1">
          <span
            aria-hidden="true"
            className={`mt-1.5 h-2.5 w-2.5 rounded-[2px] shrink-0 ${
              isDrain ? "bg-accent" : "bg-stage-segar"
            }`}
          />
          <div className="flex flex-col min-w-0">
            <span className="text-[15px] font-medium leading-[1.3] text-on-stage">
              {factor.label}
            </span>
            <span className="text-[14px] text-on-stage-2 leading-[1.35]">
              {factor.shortSpec}
            </span>
          </div>
        </div>

        <span
          className={`relative z-10 mono-slashed text-[14px] font-medium shrink-0 tabular rounded-[4px] px-2 py-0.5 border ${
            isDrain
              ? "border-accent/60 bg-accent/15 text-on-stage"
              : "border-stage-segar/45 bg-stage-segar/10 text-stage-segar"
          }`}
        >
          {deltaLabel}
        </span>
      </button>
    );
  };

  return (
    <Stage
      ariaLabel="Neraca faktor yang menguras dan mengisi energi"
      className="!p-5 sm:!p-6"
    >
      <div className="flex flex-col gap-5 min-w-0">
        {/* Mobile sticky live readout + mini battery */}
        <div className="md:hidden sticky top-14 z-10 -mx-5 px-5 py-3 bg-stage/95 backdrop-blur-sm border-b border-stage-line flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span
                className={`font-display text-[36px] font-bold leading-none tabular ${
                  shownZone === "Kritis" ? "text-accent" : "text-on-stage"
                }`}
              >
                <RollingNumber value={String(shownPct)} unit="%" />
              </span>
              <span className="text-[15px] font-medium text-on-stage">
                {ZONE_LABEL[shownZone]} · saat tidur
              </span>
            </div>
            {activeEntry ? (
              <span
                className={`text-[14px] font-medium tabular ${
                  deltaBed > 0 || (deltaBed === 0 && deltaSleep >= 0)
                    ? "text-stage-segar"
                    : "text-on-stage"
                }`}
              >
                {deltaBed !== 0
                  ? `${deltaBed > 0 ? `+${deltaBed}` : deltaBed} poin`
                  : `Tidur ${deltaSleep > 0 ? `+${deltaSleep}` : deltaSleep}`}
              </span>
            ) : (
              <span className="text-[14px] text-on-stage-2">
                Hari rata-rata
              </span>
            )}
          </div>
          <MiniBattery result={shownResult} onStage />
        </div>

        {/* Grid 3 kolom desktop: minmax(0,1fr) menjamin 0 overflow */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_172px_minmax(0,1fr)] gap-3.5 items-stretch min-w-0">
          {/* Kolom kiri: Pil penguras merah (rata kiri) */}
          <div className="flex flex-col gap-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="inline-flex items-center gap-2 text-[14px] font-medium text-on-stage">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[2px] bg-accent"
                />
                <span>Menguras energi</span>
              </span>
              <span className="text-[14px] text-on-stage-2">Pilih</span>
            </div>
            <div className="flex flex-col gap-2">
              {drainItems.map(renderFactorButton)}
            </div>
          </div>

          {/* Kolom tengah desktop: Baterai mini live + angka RollingNumber (radius 4px) */}
          <div className="hidden md:flex flex-col items-stretch justify-between gap-4 rounded-[4px] bg-stage-well border border-stage-line p-4 text-left min-w-0">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="min-h-[20px]">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={activeEntry?.factor.id ?? "base"}
                    initial={reduced ? false : { opacity: 0, filter: "blur(2px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={reduced ? undefined : { opacity: 0, filter: "blur(2px)" }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.18, ease: EASE_OUT }
                    }
                    className="block text-[14px] text-on-stage-2 truncate"
                  >
                    {activeEntry ? activeEntry.factor.label : "Hari rata-rata"}
                  </motion.span>
                </AnimatePresence>
              </div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span
                  className={`font-display text-[44px] font-bold leading-none tracking-[-0.03em] tabular transition-colors duration-[var(--dur-select)] ${
                    shownZone === "Kritis" ? "text-accent" : "text-on-stage"
                  }`}
                >
                  <RollingNumber
                    value={String(shownPct)}
                    unit="%"
                    zoneKey={shownZone}
                  />
                </span>
              </div>
              <span className="text-[15px] font-medium text-on-stage">
                {ZONE_LABEL[shownZone]}
              </span>
              <span className="text-[14px] text-on-stage-2">
                Perkiraan saat tidur
              </span>
            </div>

            {/* Batang baterai visual live + kurva 24 sel mini */}
            <div className="w-full flex flex-col gap-2.5 min-w-0">
              <div
                aria-hidden="true"
                className="w-full h-2.5 rounded-[2px] bg-stage border border-stage-line overflow-hidden"
              >
                <div
                  className={`h-full transition-[width,background-color] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
                    shownZone === "Puncak"
                      ? "bg-stage-segar"
                      : shownZone === "Stabil"
                        ? "bg-stage-cukup"
                        : shownZone === "Rendah"
                          ? "bg-stage-lelah"
                          : "bg-accent"
                  }`}
                  style={{ width: `${Math.max(8, shownPct)}%` }}
                />
              </div>
              <MiniBattery result={shownResult} onStage className="!max-w-full" />
            </div>

            <div className="w-full pt-2.5 border-t border-stage-line flex flex-col gap-1 text-[14px] tabular">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-on-stage-2">Siap tidur</span>
                <span className="font-medium text-on-stage">
                  <RollingNumber
                    value={String(Math.round(shownResult.sleepReadiness))}
                  />
                </span>
              </div>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={activeEntry ? `delta-${activeEntry.factor.id}` : "delta-base"}
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className={`font-medium ${
                    activeEntry
                      ? deltaBed > 0 || (deltaBed === 0 && deltaSleep >= 0)
                        ? "text-stage-segar"
                        : "text-on-stage"
                      : "text-on-stage-2 font-normal"
                  }`}
                >
                  {activeEntry
                    ? deltaBed !== 0
                      ? `${deltaBed > 0 ? `+${deltaBed}` : deltaBed} poin saat tidur`
                      : `${deltaSleep > 0 ? `+${deltaSleep}` : deltaSleep} siap tidur`
                    : "Dari mesin energi"}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {/* Kolom kanan: Pil pengisi hijau (rata kiri) */}
          <div className="flex flex-col gap-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="inline-flex items-center gap-2 text-[14px] font-medium text-on-stage">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[2px] bg-stage-segar"
                />
                <span>Mengisi energi</span>
              </span>
              <span className="text-[14px] text-on-stage-2">Pilih</span>
            </div>
            <div className="flex flex-col gap-2">
              {fillItems.map(renderFactorButton)}
            </div>
          </div>
        </div>

        {/* Keterangan bawah dinamis dengan crossfade halus */}
        <div
          aria-live="polite"
          className="pt-3.5 border-t border-stage-line flex flex-wrap items-center justify-between gap-3 min-h-[44px]"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={activeEntry?.factor.id ?? "reason-base"}
              initial={reduced ? false : { opacity: 0, filter: "blur(2px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={reduced ? undefined : { opacity: 0, filter: "blur(2px)" }}
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.18, ease: EASE_OUT }
              }
              className="text-[15px] text-on-stage-2 leading-[1.55] max-w-[60ch]"
            >
              {activeEntry
                ? activeEntry.factor.reason
                : "Arahkan kursor atau ketuk salah satu kebiasaan di atas untuk melihat baterai 24 jam berubah secara langsung."}
            </motion.p>
          </AnimatePresence>
          <AnimatePresence initial={false}>
            {pinnedId ? (
              <motion.button
                key="reset-neraca"
                type="button"
                initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                onClick={() => {
                  setPinnedId(null);
                  setHoveredId(null);
                }}
                className="btn-text-clean inline-flex items-center gap-1.5 min-h-11 px-1 text-[14px] font-medium text-on-stage cursor-pointer shrink-0"
              >
                <RotateCcw
                  size={15}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span>Reset contoh</span>
              </motion.button>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </Stage>
  );
}
