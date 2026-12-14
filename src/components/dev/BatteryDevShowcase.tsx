"use client";

import { ChevronRight, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { Battery24, MiniBattery } from "@/components/battery/Battery24";
import {
  Character,
  type CharacterExpression,
} from "@/components/battery/Character";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { SectionDivider } from "@/components/ui/SectionDivider";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { Slider } from "@/components/ui/Slider";
import { SourceLabel } from "@/components/ui/SourceLabel";
import { Stage } from "@/components/ui/Stage";
import { TimeInput } from "@/components/ui/TimeInput";
import { ValueToken } from "@/components/ui/ValueToken";
import type { AiSource } from "@/lib/ai/client";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import {
  applyWhatIf,
  type EngineInput,
  simulate,
  zoneOf,
} from "@/lib/engine/engine";
import { formatHour, ZONE_LABEL } from "@/lib/format";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import { applyThemeToDocument } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";

const BASE_PRESET: EngineInput = DEFAULT_SCENARIOS[0].payload;
const DEMO_TASKS = [
  { hour: 9, load: "heavy" as const, title: "Laporan praktikum" },
  { hour: 13, load: "medium" as const, title: "Rapat organisasi" },
  { hour: 21, load: "heavy" as const, title: "Revisi akhir" },
];

const ALL_EXPRESSIONS: readonly {
  expr: CharacterExpression;
  zone: "Puncak" | "Stabil" | "Rendah" | "Kritis";
  fill: number;
}[] = [
  { expr: "Segar", zone: "Puncak", fill: 86 },
  { expr: "Cukup", zone: "Stabil", fill: 58 },
  { expr: "Lelah", zone: "Rendah", fill: 32 },
  { expr: "Habis", zone: "Kritis", fill: 12 },
  { expr: "Lega", zone: "Puncak", fill: 82 },
  { expr: "Kaget", zone: "Kritis", fill: 14 },
  { expr: "Berpikir", zone: "Stabil", fill: 60 },
  { expr: "Malu", zone: "Stabil", fill: 65 },
];

/**
 * Halaman uji sementara Epic E1 v2 (/dev/baterai, dihapus di E8):
 * panggung instrumen gelap di atas halaman terang, anatomi DESIGN 7 (5 varian),
 * tokoh 8 ekspresi + M10–M13, momen gerak M1–M7 & M18, dan 6 keadaan interaksi DESIGN 10.
 */
export function BatteryDevShowcase() {
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();
  const showToast = useStatusStore((s) => s.showToast);

  const initialGimana = searchParams.get("mode") === "gimana";
  const initialTema = searchParams.get("tema") === "malam" ? "dark" : "light";

  // 1. State panggung utama (stage-full)
  const [whatIfMode, setWhatIfMode] = useState(initialGimana);
  const [coffeeTime, setCoffeeTime] = useState<number | null>(
    initialGimana ? 13 : 16,
  );
  const [screenOff, setScreenOff] = useState<number>(
    initialGimana ? 22 : BASE_PRESET.screenOffTime,
  );
  const [napTime, setNapTime] = useState<number>(13);
  const [napMinutes, setNapMinutes] = useState<number>(initialGimana ? 20 : 0);
  const [isDraggingFull, setIsDraggingFull] = useState(false);

  // Offset energi uji khusus untuk memicu M3/M4/M5/M6/M12 (naik/turun melewati batas zona)
  const [sleepBoostHours, setSleepBoostHours] = useState<number>(0);
  const [thinkingDemo, setThinkingDemo] = useState(false);

  // 2. State varian hero
  const [heroCoffee, setHeroCoffee] = useState<number | null>(16);
  const [heroDragged, setHeroDragged] = useState(false);
  const [heroDragging, setHeroDragging] = useState(false);

  // 3. State galeri Character 8 ekspresi & komponen ui/
  const [themeMode, setThemeMode] = useState<"light" | "dark">(initialTema);
  const [selectedExpr, setSelectedExpr] = useState<CharacterExpression>("Segar");
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [btnLoading, setBtnLoading] = useState(false);
  const [sliderVal, setSliderVal] = useState(7.5);
  const [timeVal, setTimeVal] = useState(22);
  const [aiSource, setAiSource] = useState<AiSource>("ai");
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const tema = searchParams.get("tema");
    if (tema === "malam") {
      document.documentElement.dataset.theme = "dark";
    } else if (tema === "siang") {
      document.documentElement.dataset.theme = "light";
    }
  }, [searchParams]);

  const handleThemeChange = (next: "light" | "dark") => {
    applyThemeToDocument(next, 22, {
      onCommit: () => {
        flushSync(() => {
          setThemeMode(next);
        });
      },
    });
  };

  // Input & simulasi panggung utama (M3 saat sleepBoostHours naik, M4 saat turun)
  const effectiveBaseInput = useMemo<EngineInput>(() => {
    if (sleepBoostHours === 0) return BASE_PRESET;
    const nextSleep = Math.max(3, Math.min(9.5, BASE_PRESET.sleepHours + sleepBoostHours));
    return {
      ...BASE_PRESET,
      sleepHours: nextSleep,
      recovery:
        sleepBoostHours > 0
          ? [{ time: 14, boost: Math.min(30, sleepBoostHours * 10) }]
          : [],
    };
  }, [sleepBoostHours]);

  const baseSim = useMemo(() => simulate(effectiveBaseInput), [effectiveBaseInput]);
  const presetDefaultSim = useMemo(() => simulate(BASE_PRESET), []);

  const fullCompareSim = useMemo(() => {
    if (!whatIfMode) return null;
    const nextInp = applyWhatIf(effectiveBaseInput, {
      lastCaffeineTime: coffeeTime,
      screenOffTime: screenOff,
      napMinutes,
    });
    if (napMinutes > 0 && nextInp.recovery.length > 0) {
      nextInp.recovery[nextInp.recovery.length - 1].time = napTime;
    }
    return simulate(nextInp);
  }, [coffeeTime, effectiveBaseInput, napMinutes, napTime, screenOff, whatIfMode]);

  const shownFull = fullCompareSim ?? baseSim;
  const fullBedPct = Math.round(shownFull.energyAtBed);
  const fullZone = zoneOf(shownFull.energyAtBed);
  const baseBedPct = Math.round(presetDefaultSim.energyAtBed);
  const fullDelta = fullBedPct - baseBedPct;
  const isUrgent = fullZone === "Kritis" || fullZone === "Rendah";

  // Varian hero & compare
  const heroSim = useMemo(() => {
    if (heroCoffee === 16) return presetDefaultSim;
    return simulate(applyWhatIf(BASE_PRESET, { lastCaffeineTime: heroCoffee }));
  }, [heroCoffee, presetDefaultSim]);
  const heroPct = Math.round(heroSim.energyAtBed);
  const heroZone = zoneOf(heroSim.energyAtBed);
  const heroDelta = heroPct - baseBedPct;

  const compareDemoSim = useMemo(
    () =>
      simulate(
        applyWhatIf(BASE_PRESET, {
          lastCaffeineTime: 13,
          napMinutes: 20,
          screenOffTime: 22,
        }),
      ),
    [],
  );

  const resetAllStage = () => {
    setSleepBoostHours(0);
    setCoffeeTime(16);
    setScreenOff(BASE_PRESET.screenOffTime);
    setNapTime(13);
    setNapMinutes(0);
    setThinkingDemo(false);
  };

  const isModified =
    sleepBoostHours !== 0 ||
    (whatIfMode &&
      (coffeeTime !== 16 ||
        screenOff !== BASE_PRESET.screenOffTime ||
        napMinutes > 0));

  const selectedExprInfo =
    ALL_EXPRESSIONS.find((e) => e.expr === selectedExpr) ?? ALL_EXPRESSIONS[0];

  return (
    <div className="mx-auto max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-8 pb-16 flex flex-col gap-10 lg:gap-14">
      {/* =================================================================
          1. KEPALA HALAMAN (Pola A6) + PANGGUNG UTAMA `stage-full` (Bintang K1)
         ================================================================= */}
      <div className="flex flex-col gap-4">
        <header className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-4 lg:gap-6 items-end">
          <div className="col-span-4 md:col-span-8 lg:col-span-8 flex flex-col gap-2">
            <h1 className="text-page-title text-ink">
              Panggung instrumen{" "}
              <span className="font-normal text-ink-2">baterai 24 jam</span>
            </h1>
            <p className="text-lead text-ink-2 max-w-[62ch]">
              {whatIfMode && fullDelta !== 0
                ? `Naik ${fullDelta} poin dari ${baseBedPct}%. Kesiapan tidur ${Math.round(presetDefaultSim.sleepReadiness)} → ${Math.round(shownFull.sleepReadiness)}.`
                : "Seret penanda pil di garis waktu atau picu perubahan energi untuk menguji gerak hidup."}
            </p>
          </div>

          <div className="col-span-4 md:col-span-8 lg:col-span-4 flex flex-wrap items-center lg:justify-end gap-3">
            <Button
              variant="toggle"
              active={whatIfMode}
              onClick={() => setWhatIfMode((v) => !v)}
            >
              Gimana kalau
            </Button>
            <SegmentedControl
              ariaLabel="Pilih tema"
              value={themeMode}
              onChange={handleThemeChange}
              options={[
                { value: "light", label: "Siang" },
                { value: "dark", label: "Malam" },
              ]}
            />
          </div>
        </header>

        {/* PANGGUNG L3 — Bersih tanpa tombol ekstra agar muat utuh di lipatan pertama 1440/1024/375 */}
        <Stage ariaLabel="Instrumen baterai 24 jam" withGrid className="!gap-y-3">
          {/* ① ② ③ Angka panggung 104/64px + kata zona */}
          <div className="col-span-4 md:col-span-5 lg:col-span-9 flex items-start justify-between gap-4 md:flex-col md:justify-center">
            <div className="flex flex-col gap-1.5">
              <p className="text-stage-label text-on-stage-2">
                Energimu saat tidur {formatHour(BASE_PRESET.bedTime)}
              </p>
              <div className="flex items-baseline gap-3 sm:gap-4 flex-wrap">
                <span
                  className={`text-stage-num ${
                    isUrgent ? "text-accent" : "text-on-stage"
                  }`}
                >
                  <RollingNumber
                    value={String(fullBedPct)}
                    unit="%"
                    zoneKey={fullZone}
                  />
                </span>
                <span className="text-[19px] font-medium leading-none text-on-stage">
                  {ZONE_LABEL[fullZone]}
                </span>
              </div>
            </div>

            {/* Tokoh mobile 88px sejajar kanan atas di panggung */}
            <div className="md:hidden flex flex-col items-end gap-1 shrink-0">
              <Character
                zone={fullZone}
                fill={shownFull.energyAtBed}
                size={88}
                expression={thinkingDemo ? "Berpikir" : undefined}
                breathing
                onStage
              />
              <div className="flex items-baseline gap-1.5 tabular">
                <span className="text-[14px] text-on-stage-2 whitespace-nowrap">
                  Kesiapan tidur
                </span>
                <span className="text-med-num text-on-stage">
                  {Math.round(shownFull.sleepReadiness)}
                </span>
              </div>
            </div>
          </div>

          {/* ⑧ Tokoh 128px (bernapas M11, kedip M10, reaksi M12, mata M13) + Kesiapan tidur 40px */}
          <div className="hidden md:flex md:col-span-3 lg:col-span-3 items-end justify-end gap-5">
            <div className="flex flex-col items-end gap-0.5 tabular pb-1 shrink-0">
              <span className="text-[14px] text-on-stage-2 whitespace-nowrap">
                Kesiapan tidur
              </span>
              <span className="text-med-num text-on-stage">
                <RollingNumber
                  value={String(Math.round(shownFull.sleepReadiness))}
                />
              </span>
            </div>
            <Character
              zone={fullZone}
              fill={shownFull.energyAtBed}
              size={128}
              expression={thinkingDemo ? "Berpikir" : undefined}
              followCursor
              breathing
              onStage
            />
          </div>

          {/* ④ ⑤ ⑥ ⑦ ⑨ ⑩ ⑪ Instrumen baterai 24 sel penuh 12 kolom */}
          <div className="col-span-4 md:col-span-8 lg:col-span-12">
            <Battery24
              result={baseSim}
              compareResult={fullCompareSim}
              bedTime={BASE_PRESET.bedTime}
              screenOffTime={whatIfMode ? screenOff : BASE_PRESET.screenOffTime}
              currentClock={11.33}
              lastCaffeineTime={whatIfMode ? coffeeTime : 16}
              napTime={napTime}
              napMinutes={whatIfMode ? napMinutes : 0}
              tasks={DEMO_TASKS}
              whatIfActive={whatIfMode}
              isDragging={isDraggingFull}
              variant="stage-full"
              onCoffeeChange={setCoffeeTime}
              onScreenOffChange={setScreenOff}
              onNapChange={({ time, minutes }) => {
                if (time !== undefined) setNapTime(time);
                setNapMinutes(minutes);
              }}
              onDragStateChange={setIsDraggingFull}
            />
          </div>
        </Stage>

        {/* Bilah pemicu gerak uji E1 (duduk tenang di L0 di bawah panggung agar tidak membebani panggung) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              onClick={() =>
                setSleepBoostHours((h) => Math.max(-2, h - 1.5))
              }
            >
              Turunkan energi
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                setSleepBoostHours((h) => Math.min(4.5, h + 1.5))
              }
            >
              Naikkan energi
            </Button>
            <Button
              variant="toggle"
              active={thinkingDemo}
              onClick={() => setThinkingDemo((v) => !v)}
            >
              Mode berpikir
            </Button>
          </div>
          <AnimatePresence>
            {isModified ? (
              <motion.div
                key="reset-stage-btn"
                initial={reduced ? false : { opacity: 0, x: 8, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, x: 6, scale: 0.95 }}
                transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
              >
                <Button variant="text" onClick={resetAllStage}>
                  <RotateCcw size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                  Kembalikan
                </Button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <SectionDivider variant="ticks" accentDot />

      {/* =================================================================
          2. VARIAN `stage-hero` — Grid 5+7 (K4 ritme bergantian)
         ================================================================= */}
      <section
        aria-labelledby="dev-hero-heading"
        className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-center"
      >
        <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="mono-slashed text-[14px] text-ink-2">01</span>
            <h2 id="dev-hero-heading" className="text-section-title text-ink">
              Varian panggung{" "}
              <span className="font-normal text-ink-2">hero landing</span>
            </h2>
          </div>
          <p className="text-[16px] text-ink-2 max-w-[46ch]">
            Dipakai di sisi kanan hero landing. Hanya menampilkan satu penanda
            pil kopi yang langsung bisa diseret — geser melewati ujung kiri
            untuk keadaan “Tanpa kopi”.
          </p>
          <div className="min-h-[24px]">
            <AnimatePresence mode="wait">
              {heroDragged && heroDelta !== 0 ? (
                <motion.p
                  key={`hero-delta-${heroDelta}`}
                  initial={reduced ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -3 }}
                  transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
                  className="text-[15px] font-medium text-ink tabular"
                >
                  {heroDelta > 0
                    ? `Naik ${heroDelta} poin dari ${baseBedPct}%.`
                    : `Turun ${Math.abs(heroDelta)} poin dari ${baseBedPct}%.`}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <div className="col-span-4 md:col-span-8 lg:col-span-7">
          <Stage ariaLabel="Pratinjau stage-hero" className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-stage-label text-on-stage-2">
                  Energi saat tidur {formatHour(BASE_PRESET.bedTime)}
                </span>
                <div className="flex items-baseline gap-3">
                  <span
                    className={`text-stage-num ${
                      heroZone === "Kritis" || heroZone === "Rendah"
                        ? "text-accent"
                        : "text-on-stage"
                    }`}
                  >
                    <RollingNumber
                      value={String(heroPct)}
                      unit="%"
                      zoneKey={heroZone}
                    />
                  </span>
                  <span className="text-[19px] font-medium text-on-stage">
                    {ZONE_LABEL[heroZone]}
                  </span>
                </div>
              </div>
              <Character
                zone={heroZone}
                fill={heroSim.energyAtBed}
                size={96}
                followCursor
                onStage
              />
            </div>

            <Battery24
              result={presetDefaultSim}
              compareResult={heroCoffee !== 16 ? heroSim : null}
              bedTime={BASE_PRESET.bedTime}
              screenOffTime={BASE_PRESET.screenOffTime}
              lastCaffeineTime={heroCoffee}
              variant="stage-hero"
              showCoffeeDragHint={!heroDragged}
              isDragging={heroDragging}
              onCoffeeChange={(t) => {
                setHeroCoffee(t);
                setHeroDragged(true);
              }}
              onDragStateChange={setHeroDragging}
            />
          </Stage>
        </div>
      </section>

      <SectionDivider variant="wave" />

      {/* =================================================================
          3. VARIAN `stage-annotated` — 12 kolom penuh (K4)
         ================================================================= */}
      <section
        aria-labelledby="dev-annotated-heading"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline gap-2.5">
            <span className="mono-slashed text-[14px] text-ink-2">02</span>
            <h2 id="dev-annotated-heading" className="text-section-title text-ink">
              Varian beranotasi{" "}
              <span className="font-normal text-ink-2">anatomi instrumen</span>
            </h2>
          </div>
          <p className="text-[15px] text-ink-2 max-w-[64ch]">
            Bodi besar dengan garis anotasi rambut untuk bagian kedua landing.
          </p>
        </div>

        <Stage ariaLabel="Anatomi baterai beranotasi">
          <Battery24
            result={presetDefaultSim}
            bedTime={BASE_PRESET.bedTime}
            screenOffTime={BASE_PRESET.screenOffTime}
            currentClock={11.33}
            lastCaffeineTime={16}
            variant="stage-annotated"
          />
        </Stage>
      </section>

      <SectionDivider variant="notch" />

      {/* =================================================================
          4. VARIAN `stage-compare` & GALERI 8 EKSPRESI TOKOH — Grid 6+6 sejajar (items-stretch)
         ================================================================= */}
      <section
        aria-label="Perbandingan sel hantu dan 8 ekspresi tokoh"
        className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-stretch"
      >
        <div className="col-span-4 md:col-span-8 lg:col-span-6 flex flex-col gap-4">
          <div className="flex items-baseline gap-2.5">
            <span className="mono-slashed text-[14px] text-ink-2">03</span>
            <h2 className="text-section-title text-ink">
              Perbandingan sel hantu{" "}
              <span className="font-normal text-ink-2">sebelum & sesudah</span>
            </h2>
          </div>
          <Stage ariaLabel="Perbandingan sebelum dan sesudah">
            <div className="flex flex-col gap-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-stage-label text-on-stage-2">
                  Kalau kopi 13.00 + tidur siang 20m
                </span>
                <span className="text-med-num text-on-stage tabular">
                  {Math.round(compareDemoSim.energyAtBed)}%
                </span>
              </div>
              <Battery24
                result={presetDefaultSim}
                compareResult={compareDemoSim}
                bedTime={BASE_PRESET.bedTime}
                screenOffTime={22}
                lastCaffeineTime={13}
                variant="stage-compare"
              />
            </div>
          </Stage>

          <Panel
            id="dev-mini"
            title="Varian mini"
            motif="wave"
            className="flex-1 flex flex-col"
          >
            <div className="flex flex-col gap-3 flex-1 justify-center">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[15px] text-ink">Hari ini (4%)</span>
                <MiniBattery result={presetDefaultSim} />
              </div>
              <div className="flex items-center justify-between gap-4 pt-3 border-t border-border">
                <span className="text-[15px] text-ink">
                  Pembanding ({Math.round(compareDemoSim.energyAtBed)}%)
                </span>
                <MiniBattery
                  result={presetDefaultSim}
                  compareResult={compareDemoSim}
                />
              </div>
            </div>
          </Panel>
        </div>

        <div className="col-span-4 md:col-span-8 lg:col-span-6 flex flex-col gap-4">
          <div className="flex items-baseline gap-2.5">
            <span className="mono-slashed text-[14px] text-ink-2">04</span>
            <h2 className="text-section-title text-ink">
              Delapan ekspresi tokoh{" "}
              <span className="font-normal text-ink-2">morf & air piksel</span>
            </h2>
          </div>
          <Panel
            id="dev-character-8"
            motif="dial"
            className="flex-1 flex flex-col"
          >
            <div className="flex flex-col gap-6 flex-1 justify-between">
              {/* Pratinjau besar morf langsung */}
              <div className="flex items-center gap-6 pb-5 border-b border-border">
                <Character
                  zone={selectedExprInfo.zone}
                  fill={selectedExprInfo.fill}
                  size={144}
                  expression={selectedExpr}
                  followCursor
                  breathing
                />
                <div className="flex flex-col gap-2">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={selectedExpr}
                      initial={reduced ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -3 }}
                      transition={reduced ? { duration: 0.01 } : { duration: 0.16, ease: EASE_OUT }}
                      className="text-section-title text-ink"
                    >
                      {selectedExpr}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-[15px] text-ink-2">
                    Ketuk salah satu dari 8 ekspresi di bawah untuk melihat morf
                    wajah, atau gerakkan kursor dan ketuk badan tokoh untuk
                    menggoyangkan air di dalamnya.
                  </p>
                </div>
              </div>

              {/* Kisi 8 ekspresi */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {ALL_EXPRESSIONS.map((item) => {
                  const active = selectedExpr === item.expr;
                  return (
                    <button
                      key={item.expr}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedExpr(item.expr)}
                      className={`btn-press lift-hover transition-colors duration-200 flex flex-col items-center gap-2 rounded-[12px] p-3 border cursor-pointer ${
                        active
                          ? "bg-band border-ink"
                          : "bg-surface border-border hover:border-ink-2"
                      }`}
                    >
                      <Character
                        zone={item.zone}
                        fill={item.fill}
                        size={72}
                        expression={item.expr}
                        blinking={false}
                        reactiveLiquid={false}
                      />
                      <span className="text-[14px] font-medium text-ink">
                        {item.expr}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Panel>
        </div>
      </section>

      <SectionDivider variant="ticks" />

      {/* =================================================================
          5. KEADAAN INTERAKSI & KOMPONEN DASAR (DESIGN 10 & 11) — 12 kolom
         ================================================================= */}
      <section aria-labelledby="dev-ui-heading" className="flex flex-col gap-4">
        <div className="flex items-baseline gap-2.5">
          <span className="mono-slashed text-[14px] text-ink-2">05</span>
          <h2 id="dev-ui-heading" className="text-section-title text-ink">
            Keadaan interaksi{" "}
            <span className="font-normal text-ink-2">& komponen dasar</span>
          </h2>
        </div>

        <Panel id="dev-ui" motif="grid-corner">
          <div className="flex flex-col gap-6">
            {/* Contoh Token nilai (Kalimat hari ini — DESIGN 10) */}
            <div className="pb-5 border-b border-border">
              <p className="text-[18px] leading-[1.8] text-ink">
                Hari ini aku bangun jam{" "}
                <ValueToken
                  selected={activeToken === "wake"}
                  onClick={() =>
                    setActiveToken((v) => (v === "wake" ? null : "wake"))
                  }
                >
                  07.00
                </ValueToken>
                , tidur{" "}
                <ValueToken
                  selected={activeToken === "sleep"}
                  onClick={() =>
                    setActiveToken((v) => (v === "sleep" ? null : "sleep"))
                  }
                >
                  5 jam
                </ValueToken>
                , dan HP off jam{" "}
                <ValueToken
                  selected={activeToken === "off"}
                  onClick={() =>
                    setActiveToken((v) => (v === "off" ? null : "off"))
                  }
                >
                  23.30
                </ValueToken>
                .
              </p>
            </div>

            {/* Tombol & sumber AI */}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                loading={btnLoading}
                loadingText="Menyimpan…"
                onClick={() => {
                  setBtnLoading(true);
                  setTimeout(() => setBtnLoading(false), 1200);
                }}
              >
                Simpan check-in
              </Button>
              <Button variant="secondary" onClick={() => setSheetOpen(true)}>
                Buka sheet
              </Button>
              <Button
                variant="danger"
                onClick={() =>
                  showToast("Kopi 13.00 dihapus.", {
                    label: "Urungkan",
                    onClick: () => {},
                  })
                }
              >
                Tampilkan toast
              </Button>
              <Button
                variant="text"
                onClick={() =>
                  setAiSource((s) => (s === "ai" ? "fallback" : "ai"))
                }
              >
                <span>Ganti sumber saran</span>
                <ChevronRight
                  size={16}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                  className="btn-chevron"
                />
              </Button>
              <SourceLabel source={aiSource} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-border">
              <Slider
                id="dev-slider"
                label="Target tidur"
                value={sliderVal}
                min={5}
                max={10}
                step={0.5}
                valueText={`${String(sliderVal).replace(".", ",")} jam`}
                minLabel="5 jam"
                maxLabel="10 jam"
                onChange={setSliderVal}
              />
              <TimeInput
                id="dev-time"
                label="Jam HP off"
                value={timeVal}
                onChange={setTimeVal}
              />
            </div>
          </div>
        </Panel>
      </section>

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Contoh sheet responsif"
        description="Di mobile muncul dari bawah (radius 18px); di desktop sebagai dialog tengah 560px."
      >
        <div className="flex flex-col gap-4">
          <p className="text-[15px] text-ink-2">
            Tekan Esc atau tombol tutup di kanan atas. Fokus akan kembali ke
            pemicu secara otomatis.
          </p>
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setSheetOpen(false)}>
              Selesai
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
