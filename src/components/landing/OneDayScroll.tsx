"use client";

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Battery24 } from "@/components/battery/Battery24";
import {
  Character,
  type CharacterExpression,
} from "@/components/battery/Character";
import { LandingCtaButton } from "@/components/landing/LandingCtaButton";
import { ScrollWordReveal } from "@/components/motion/ScrollWordReveal";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Stage } from "@/components/ui/Stage";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { simulate } from "@/lib/engine/engine";
import { formatHour, formatPct, ZONE_LABEL } from "@/lib/format";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";

/**
 * Skenario bawaan dari DEFAULT_SCENARIOS ("Hari Kerja Padat", wakeHour 06.00 → bedTime 23.00):
 * - 06.00 (idx 0): 85% Segar
 * - 09.00 (idx 3): 71%
 * - 14.00 (idx 8): 53% → turun ke Lelah
 * - 22.00 (idx 16): 24% Kehabisan (crimson menyala)
 * - 23.00 (idx 17): 20% saat tidur (energi final)
 */
const SCROLL_SCENARIO = DEFAULT_SCENARIOS[1].payload;

interface StoryStep {
  id: string;
  clock: number;
  startIdx: number;
  endIdx: number;
  title: string;
  body: string;
  expression: CharacterExpression;
}

const STORY_STEPS: readonly StoryStep[] = [
  {
    id: "bangun",
    clock: 6,
    startIdx: 0,
    endIdx: 2,
    title: "Bangun",
    body: "Tidur 6 jam, baterai mulai dari sini.",
    expression: "Segar",
  },
  {
    id: "kopi",
    clock: 9,
    startIdx: 3,
    endIdx: 7,
    title: "Kopi pagi",
    body: "Kafein menutup rasa kantuk, bukan mengisi ulang.",
    expression: "Cukup",
  },
  {
    id: "siang",
    clock: 14,
    startIdx: 8,
    endIdx: 15,
    title: "Habis makan siang",
    body: "Penurunan sirkadian siang, semua orang kena.",
    expression: "Lelah",
  },
  {
    id: "layar",
    clock: 22,
    startIdx: 16,
    endIdx: 16,
    title: "HP sampai larut",
    body: "Cahaya layar menunda rasa kantuk.",
    expression: "Kaget",
  },
  {
    id: "tidur",
    clock: 23,
    startIdx: 17,
    endIdx: 17,
    title: "Tidur",
    body: "Ini sisa energimu saat kepala menyentuh bantal.",
    expression: "Habis",
  },
] as const;

/**
 * Pemetaan progres scroll [0..1] ke (stepIdx, hourIdx) dengan bobot seimbang 20% per langkah,
 * sehingga tiap momen (termasuk 22.00 crimson & 23.00 CTA final) nyaman dibaca tanpa terlewat cepat.
 */
export function mapScrollProgressToBeat(progress: number): {
  stepIdx: number;
  hourIdx: number;
} {
  const clamped = Math.max(0, Math.min(1, progress));
  const stepCount = STORY_STEPS.length;
  const scaled = clamped * stepCount;
  const stepIdx = Math.min(stepCount - 1, Math.floor(scaled));
  const local = scaled - stepIdx; // 0..1 di dalam langkah ini
  const step = STORY_STEPS[stepIdx];
  const span = step.endIdx - step.startIdx;
  const hourIdx =
    span <= 0
      ? step.startIdx
      : Math.min(step.endIdx, step.startIdx + Math.floor(local * (span + 0.999)));
  return { stepIdx, hourIdx };
}

const subscribeNoop = () => () => {};
const getClientTrue = () => true;
const getServerFalse = () => false;

/**
 * Pengganti section#perubahan di landing (`/`):
 * Scrollytelling "Satu hari, satu scroll" — 1× `simulate()` via `useMemo`,
 * `useScroll` + `useMotionValueEvent` dari `motion/react` tanpa library baru,
 * tanpa membajak scroll, serta fallback statis penuh saat `prefers-reduced-motion`.
 */
export function OneDayScroll() {
  const reduced = useReducedMotion();
  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientTrue,
    getServerFalse,
  );
  // Hitung kurva 24 jam SEKALI saja (tidak pernah dipanggil per frame scroll).
  const sim = useMemo(() => simulate(SCROLL_SCENARIO), []);

  if (isClient && reduced) {
    return <OneDayScrollStatic sim={sim} />;
  }

  return <OneDayScrollInteractive sim={sim} />;
}

function OneDayScrollStatic({ sim }: { sim: ReturnType<typeof simulate> }) {
  const finalBedPct = Math.round(sim.energyAtBed);

  return (
    <section
      id="perubahan"
      aria-labelledby="sec-scroll"
      className="bg-bg py-16 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-8">
        <div className="flex flex-col gap-2 max-w-[64ch]">
          <h2 id="sec-scroll" className="text-page-title text-ink">
            Satu hari,{" "}
            <span className="font-normal text-ink-2">satu scroll</span>
          </h2>
          <p className="text-[16px] leading-[1.65] text-ink-2">
            Lihat bagaimana energi bergerak dari bangun jam 06.00 sampai waktu
            tidur jam 23.00 pada satu contoh hari kerja.
          </p>
        </div>

        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-start">
          <ol className="col-span-4 md:col-span-8 lg:col-span-5 divide-y divide-border border-y border-border">
            {STORY_STEPS.map((step, idx) => {
              const row = sim.rows[step.startIdx] ?? sim.rows[0];
              const pct =
                idx === STORY_STEPS.length - 1
                  ? finalBedPct
                  : Math.round(row.energy);
              return (
                <li key={step.id} className="py-4 flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[16px] font-medium text-ink">
                      <span className="mono-slashed text-ink-2 mr-2">
                        {formatHour(step.clock)}
                      </span>
                      {step.title}
                    </span>
                    <span className="text-[15px] font-medium tabular text-ink">
                      {pct}%
                    </span>
                  </div>
                  <p className="text-[15px] text-ink-2 leading-[1.55]">
                    {step.body}
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="col-span-4 md:col-span-8 lg:col-span-7 flex flex-col gap-5 min-w-0">
            <Stage
              ariaLabel="Ringkasan baterai satu hari dari 06.00 sampai 23.00"
              className="!p-5 sm:!p-6 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-stage-label text-on-stage-2 tabular">
                    Energi saat tidur · 23.00
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-stage-num text-accent">
                      {finalBedPct}%
                    </span>
                    <span className="text-[18px] font-medium text-on-stage">
                      {ZONE_LABEL[sim.rows[17]?.zone ?? "Kritis"]}
                    </span>
                  </div>
                </div>
                <div aria-hidden="true" className="shrink-0">
                  <Character
                    zone="Kritis"
                    expression="Habis"
                    fill={finalBedPct}
                    size={72}
                    onStage
                    blinking={false}
                    breathing={false}
                  />
                </div>
              </div>

              <div aria-hidden="true">
                <Battery24
                  result={sim}
                  bedTime={SCROLL_SCENARIO.bedTime}
                  screenOffTime={SCROLL_SCENARIO.screenOffTime}
                  currentClock={23}
                  revealUntilIndex={17}
                  readOnly
                  hideLegend
                  variant="stage-full"
                />
              </div>
            </Stage>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] text-ink-2">
                Perkiraan energi saat tidur:{" "}
                <strong className="font-medium text-ink tabular">
                  {formatPct(finalBedPct)}
                </strong>
                .
              </p>
              <LandingCtaButton
                href="/hari-ini"
                label="Coba harimu sendiri"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function OneDayScrollInteractive({ sim }: { sim: ReturnType<typeof simulate> }) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const [beat, setBeat] = useState<{ stepIdx: number; hourIdx: number }>({
    stepIdx: 0,
    hourIdx: 0,
  });
  const beatRef = useRef(beat);
  const [direction, setDirection] = useState<1 | -1>(1);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const next = mapScrollProgressToBeat(latest);
    if (
      next.stepIdx !== beatRef.current.stepIdx ||
      next.hourIdx !== beatRef.current.hourIdx
    ) {
      if (next.stepIdx !== beatRef.current.stepIdx) {
        setDirection(next.stepIdx > beatRef.current.stepIdx ? 1 : -1);
      }
      beatRef.current = next;
      setBeat(next);
    }
  });

  const activeStep = STORY_STEPS[beat.stepIdx];
  const activeRow = sim.rows[beat.hourIdx] ?? sim.rows[0];
  const activeClock = activeRow.clock;
  const activeEnergy = Math.round(activeRow.energy);
  const finalBedPct = Math.round(sim.energyAtBed);
  const isFinalStep = beat.stepIdx === STORY_STEPS.length - 1;
  const isCriticalHour =
    activeRow.phase === "awake" && activeRow.zone === "Kritis";

  return (
    <section
      id="perubahan"
      aria-labelledby="sec-scroll"
      className="bg-bg py-14 lg:py-20"
    >
      {/* Teks lengkap 5 langkah dalam HTML terurut untuk pembaca layar (tanpa butuh scroll) */}
      <ol className="sr-only">
        {STORY_STEPS.map((step, idx) => {
          const row = sim.rows[step.startIdx] ?? sim.rows[0];
          const pct =
            idx === STORY_STEPS.length - 1
              ? finalBedPct
              : Math.round(row.energy);
          return (
            <li key={step.id}>
              {formatHour(step.clock)} {step.title} — {step.body} Energi{" "}
              {pct}%.
            </li>
          );
        })}
      </ol>

      {/* Lintasan scroll ±400svh: tidak membajak scroll, tanpa snap paksa */}
      <div
        ref={trackRef}
        data-scrollytelling="one-day"
        className="relative h-[400svh]"
      >
        <div className="sticky top-[68px] md:top-[15svh] mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
          <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
            {/* Sisi kiri (desktop) / di atas panel (mobile): judul + cerita langkah aktif */}
            <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-3 lg:gap-5 min-w-0">
              <ScrollWordReveal
                id="sec-scroll"
                primary="Satu hari,"
                secondary="satu scroll"
              />

              {/* Cerita langkah aktif — crossfade + slide halus (hanya transform & opacity) */}
              <div className="min-h-[112px] sm:min-h-[132px] lg:min-h-[176px] flex flex-col justify-center">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeStep.id}
                    data-active-step={activeStep.id}
                    initial={{ opacity: 0, y: direction > 0 ? 12 : -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: direction > 0 ? -10 : 10 }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="flex flex-col gap-2"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="mono-slashed text-[15px] font-medium text-ink-2">
                        {formatHour(activeStep.clock)}
                      </span>
                      <h3 className="text-section-title text-ink">
                        {activeStep.title}
                      </h3>
                    </div>

                    <p className="text-[16px] leading-[1.6] text-ink-2 max-w-[44ch]">
                      {activeStep.body}
                    </p>

                    {isFinalStep ? (
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <span className="text-[15px] text-ink-2 tabular">
                          Energi saat tidur:{" "}
                          <strong className="font-semibold text-accent-text">
                            {formatPct(finalBedPct)}
                          </strong>
                        </span>
                        <LandingCtaButton
                          href="/hari-ini"
                          label="Coba harimu sendiri"
                        />
                      </div>
                    ) : null}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Sisi kanan (desktop) / di bawah teks (mobile): Stage gelap ≤ 60svh */}
            <div className="col-span-4 md:col-span-8 lg:col-span-7 min-w-0">
              <Stage
                ariaLabel="Simulasi baterai sepanjang hari dari jam 06.00 sampai 23.00"
                className="!p-4 sm:!p-6 max-h-[58svh] lg:max-h-none flex flex-col justify-between gap-3 sm:gap-5"
              >
                {/* Kepala instrumen: jam aktif + angka energi RollingNumber + Betra ukuran sedang */}
                <div
                  aria-hidden="true"
                  className="flex items-center justify-between gap-4 min-w-0"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 text-stage-label text-on-stage-2 tabular">
                      <span className="mono-slashed font-medium text-on-stage">
                        {formatHour(activeClock)}
                      </span>
                      <span>·</span>
                      <span>{activeStep.title}</span>
                    </div>

                    <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
                      <span
                        className={`text-stage-num ${
                          isCriticalHour || isFinalStep
                            ? "text-accent"
                            : "text-on-stage"
                        }`}
                      >
                        <RollingNumber
                          value={String(activeEnergy)}
                          unit="%"
                          zoneKey={activeRow.zone}
                          className="[&>span:last-child]:-mr-[0.68em]"
                        />
                      </span>
                      <span className="text-[16px] sm:text-[18px] font-medium leading-none text-on-stage">
                        {activeRow.phase === "sleep"
                          ? "Saat tidur"
                          : ZONE_LABEL[activeRow.zone]}
                      </span>
                    </div>
                  </div>

                  {/* Betra ukuran sedang (lebih kecil dari hero 112px agar hemat & fokus tetap di baterai) */}
                  <div className="shrink-0">
                    <Character
                      zone={activeRow.zone}
                      expression={activeStep.expression}
                      fill={activeEnergy}
                      size={72}
                      onStage
                      breathing
                      blinking
                    />
                  </div>
                </div>

                {/* Baterai 24 sel penuh (read-only), sel menyala sampai jam aktif saja */}
                <div aria-hidden="true" className="min-w-0">
                  <Battery24
                    result={sim}
                    bedTime={SCROLL_SCENARIO.bedTime}
                    screenOffTime={SCROLL_SCENARIO.screenOffTime}
                    currentClock={activeClock}
                    revealUntilIndex={beat.hourIdx}
                    readOnly
                    hideLegend
                    variant="stage-full"
                  />
                </div>

                {/* Indikator 5 langkah di tepi bawah panel — penanda aktif meluncur (layoutId) */}
                <div
                  aria-hidden="true"
                  className="pt-2 border-t border-stage-line flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2">
                    {STORY_STEPS.map((step, idx) => {
                      const active = idx === beat.stepIdx;
                      return (
                        <span
                          key={step.id}
                          className="relative h-2 w-6 sm:w-8 rounded-full bg-stage-line/60 overflow-hidden"
                        >
                          {active ? (
                            <motion.span
                              layoutId="one-day-step-indicator"
                              transition={SPRING_SNAP}
                              className="absolute inset-0 rounded-full bg-on-stage"
                            />
                          ) : null}
                        </span>
                      );
                    })}
                  </div>
                  <span className="text-[14px] text-on-stage-2 tabular whitespace-nowrap">
                    {isFinalStep ? "06.00 – 23.00" : "Gulir untuk lanjut"}
                  </span>
                </div>
              </Stage>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
