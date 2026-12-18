"use client";

import { MoveHorizontal } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BitConstellation } from "@/components/ambient/BitConstellation";
import { SafeViewTransition } from "@/components/ui/SafeViewTransition";
import { Battery24 } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import { Button } from "@/components/ui/Button";
import { EnergySplash } from "@/components/ui/EnergySplash";
import { ScrollWordReveal } from "@/components/motion/ScrollWordReveal";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Stage } from "@/components/ui/Stage";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { applyWhatIf, simulate, zoneOf } from "@/lib/engine/engine";
import { formatHour, ZONE_LABEL } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";

const PRESET = DEFAULT_SCENARIOS[0].payload;
const BASE_LAST_COFFEE = 16;

/**
 * Panggung instrumen hero — dipakai bersama mobile & desktop (satu ViewTransition "panggung" per halaman).
 */
function HeroStage({
  baseResult,
  activeResult,
  noCoffee,
  isModified,
  isCritical,
  bedLabel,
  coffeeHour,
  deltaPoints,
  hasDragged,
  isDragging,
  reduced,
  liveHeadline,
  onCoffeeDrag,
  onToggleNoCoffee,
  onDragStateChange,
}: {
  baseResult: ReturnType<typeof simulate>;
  activeResult: ReturnType<typeof simulate>;
  noCoffee: boolean;
  isModified: boolean;
  isCritical: boolean;
  bedLabel: string;
  coffeeHour: number;
  deltaPoints: number;
  hasDragged: boolean;
  isDragging: boolean;
  reduced: boolean | null;
  liveHeadline: string;
  onCoffeeDrag: (hour: number | null) => void;
  onToggleNoCoffee: () => void;
  onDragStateChange: (v: boolean) => void;
}) {
  const bedZone = zoneOf(activeResult.energyAtBed);
  return (
    <SafeViewTransition name="panggung" share="morph" default="none">
      <Stage
        ariaLabel="Simulator baterai contoh di halaman utama"
        offsetBlock
        className="!p-5 sm:!p-6 lg:!p-7"
      >
        <div className="flex flex-col gap-4 sm:gap-5">
          {/* Kepala panggung: Angka panggung + Kata zona + Tokoh */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1 flex flex-col gap-1">
              <p className="text-stage-label text-on-stage-2">
                {noCoffee
                  ? `Kalau tanpa kopi, saat tidur ${bedLabel}`
                  : isModified
                    ? `Kalau kopi jam ${formatHour(coffeeHour)}, saat tidur ${bedLabel}`
                    : `Energimu saat tidur ${bedLabel}`}
              </p>

              <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
                <span
                  className={`text-stage-num ${
                    isCritical ? "text-accent" : "text-on-stage"
                  }`}
                >
                  <RollingNumber
                    value={String(Math.round(activeResult.energyAtBed))}
                    unit="%"
                    zoneKey={bedZone}
                    className="[&>span:last-child]:-mr-[0.68em]"
                  />
                </span>
                <span className="text-[18px] sm:text-[19px] font-medium leading-none text-on-stage">
                  {ZONE_LABEL[bedZone]}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[14px] sm:text-[15px] text-on-stage-2 tabular pt-0.5">
                <span className="whitespace-nowrap">
                  Siap tidur nyenyak:{" "}
                  <strong className="font-medium text-on-stage">
                    {Math.round(activeResult.sleepReadiness)}/100
                  </strong>
                </span>
                <AnimatePresence initial={false}>
                  {isModified ? (
                    <motion.span
                      key="hero-delta"
                      initial={reduced ? false : { opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduced ? undefined : { opacity: 0 }}
                      transition={
                        reduced
                          ? { duration: 0.01 }
                          : { duration: 0.18, ease: EASE_OUT }
                      }
                      className="text-stage-segar font-medium"
                    >
                      {deltaPoints >= 0
                        ? `Naik ${deltaPoints} poin saat tidur dari ${Math.round(baseResult.energyAtBed)}%.`
                        : `Turun ${Math.abs(deltaPoints)} poin saat tidur dari ${Math.round(baseResult.energyAtBed)}%.`}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </div>

              <span className="sr-only" aria-live="polite">
                {liveHeadline}
              </span>
            </div>

            {/* Tokoh baterai reaktif tunggal di panggung (G2 & G7 shared element) */}
            <SafeViewTransition name="tokoh" share="morph" default="none">
              <div className="shrink-0">
                <Character
                  zone={bedZone}
                  fill={activeResult.energyAtBed}
                  size={112}
                  followCursor
                  breathing
                  onStage
                />
              </div>
            </SafeViewTransition>
          </div>

          {/* Baterai 24 sel LED + penanda kopi yang bisa diseret langsung (K9) */}
          <Battery24
            result={baseResult}
            compareResult={isModified ? activeResult : undefined}
            bedTime={PRESET.bedTime}
            screenOffTime={PRESET.screenOffTime}
            lastCaffeineTime={noCoffee ? null : coffeeHour}
            whatIfActive
            variant="stage-hero"
            animateEntrance
            isDragging={isDragging}
            onCoffeeChange={onCoffeeDrag}
            onDragStateChange={onDragStateChange}
          />

          {/* Baris kontrol kopi ringkas + petunjuk seret yang hilang setelah disentuh */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 pt-3 border-t border-stage-line">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-on-stage-2 min-w-0">
              <AnimatePresence initial={false} mode="popLayout">
                {!hasDragged ? (
                  <motion.span
                    key="drag-hint"
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="inline-flex items-center gap-1.5 font-medium text-on-stage shrink-0"
                  >
                    <MoveHorizontal
                      size={16}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                    <span>Coba geser</span>
                  </motion.span>
                ) : null}
              </AnimatePresence>
              <span className="text-[14px] text-on-stage-2">
                Contoh: Raka, mahasiswa — tidur 5 jam, kopi jam 16.00.
              </span>
            </div>

            <Button
              variant="toggle"
              surface="stage"
              active={noCoffee}
              onClick={onToggleNoCoffee}
              className="!h-10 !px-4 text-[14px] shrink-0"
            >
              Tanpa kopi
            </Button>
          </div>
        </div>
      </Stage>
    </SafeViewTransition>
  );
}

/**
 * Hero interaktif landing page (FRONTEND.md 8.0 & DESIGN.md v2):
 * - Mobile <768px: satu kolom judul → subjudul → keterangan → dua tombol → panggung contoh.
 * - Desktop ≥768px: grid terbelah 5/7, panggung gelap `stage-hero` (baterai 24 sel LED hidup + tokoh + seret penanda kopi K9).
 * - Tidak menulis apa pun ke store pengguna.
 */
export function LandingHero() {
  const reduced = useReducedMotion();
  const [coffeeHour, setCoffeeHour] = useState<number>(BASE_LAST_COFFEE);
  const [noCoffee, setNoCoffee] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [liveHeadline, setLiveHeadline] = useState("");

  const baseResult = useMemo(() => simulate(PRESET), []);

  const activeResult = useMemo(() => {
    if (noCoffee) {
      return simulate(applyWhatIf(PRESET, { lastCaffeineTime: null }));
    }
    if (coffeeHour === BASE_LAST_COFFEE) {
      return baseResult;
    }
    return simulate(applyWhatIf(PRESET, { lastCaffeineTime: coffeeHour }));
  }, [baseResult, coffeeHour, noCoffee]);

  const isModified = noCoffee || coffeeHour !== BASE_LAST_COFFEE;
  const targetPct = Math.round(activeResult.energyAtBed);
  const bedZone = zoneOf(activeResult.energyAtBed);
  const isCritical = bedZone === "Kritis";
  const bedLabel = formatHour(PRESET.bedTime);
  const deltaPoints = Math.round(
    activeResult.energyAtBed - baseResult.energyAtBed,
  );

  // Debounce 500ms untuk aria-live pembaca layar
  useEffect(() => {
    const t = setTimeout(() => {
      setLiveHeadline(
        `Energimu tinggal ${targetPct}% saat tidur jam ${bedLabel}. Kesiapan tidur ${Math.round(activeResult.sleepReadiness)}.`,
      );
    }, 500);
    return () => clearTimeout(t);
  }, [targetPct, bedLabel, activeResult.sleepReadiness]);

  const handleCoffeeDrag = (hour: number | null) => {
    setHasDragged(true);
    if (hour === null) {
      setNoCoffee(true);
    } else {
      setNoCoffee(false);
      setCoffeeHour(hour);
    }
  };

  const handleToggleNoCoffee = () => {
    setHasDragged(true);
    setNoCoffee((v) => !v);
  };

  return (
    <section
      aria-labelledby="landing-h1"
      className="relative overflow-hidden bg-bg pt-4 pb-6 sm:pt-6 sm:pb-8 lg:min-h-[calc(100svh-80px)] lg:flex lg:items-center lg:py-6"
    >
      {/* Aksen ruang kosong 1/2 landing (DESIGN 4.9 & 4.10): percikan energi + rasi sirkadian tipis */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[290px] -right-10 md:-top-8 md:-right-6 lg:-top-10 lg:-right-8 xl:right-2 w-[50vw] max-w-[190px] md:max-w-none md:w-[300px] lg:w-[360px] z-0"
      >
        <EnergySplash zone="segar" seed={11} className="w-full" />
        <BitConstellation
          zone="segar"
          seed={11}
          count={16}
          className="absolute inset-0 flex items-center"
        />
      </div>
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-5 lg:gap-6">
        {/* Satu grid: mobile satu kolom dengan urutan teks → panggung; desktop 5/7 */}
        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
          {/* Kolom teks (mobile order-1, desktop kolom 1–5) */}
          <div className="col-span-4 md:col-span-3 lg:col-span-5 order-1 flex flex-col gap-4 lg:gap-5">
            <ScrollWordReveal
              as="h1"
              id="landing-h1"
              immediate
              primary="Atur jadwal kuliah dan kerjamu"
              secondary="sesuai energi, bukan sebaliknya"
              className="font-display font-bold text-[clamp(2.15rem,1.4rem+2.1vw,3.4rem)] leading-[1.08] tracking-[-0.03em] text-ink text-balance"
              secondaryClassName="font-normal text-ink-2"
            />

            {/* Sub-judul satu kalimat: isi apa, scan wajah 10 detik, dapat apa (A6) */}
            <p className="text-[16px] md:text-[17px] leading-[1.6] text-ink-2 max-w-[52ch]">
              Isi jam tidur, kopi, layar, atau scan wajah 10 detik untuk melihat
              baterai energimu per jam dan saran jadwalnya.
            </p>

            {/* Keterangan singkat tentang produk */}
            <p className="text-[14px] text-ink-2 leading-[1.5]">
              Untuk mahasiswa &amp; pekerja digital · Tanpa akun
            </p>

            {/* CTA sejajar rapi di sisi kiri */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
              <Link
                href="/hari-ini"
                className="btn-press btn-trim inline-flex items-center justify-center h-14 px-7 rounded-full bg-ink text-on-ink font-medium text-[17px] no-underline whitespace-nowrap"
              >
                Coba simulatornya
              </Link>
              <Link
                href="/hari-ini?demo=1"
                className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean whitespace-nowrap"
              >
                Lihat contoh hari
              </Link>
            </div>
          </div>

          {/* Kolom panggung (mobile order-2 di bawah tombol, desktop kolom 6–12) */}
          <div className="col-span-4 md:col-span-5 lg:col-span-7 order-2 min-w-0 lg:mb-3">
            <HeroStage
              baseResult={baseResult}
              activeResult={activeResult}
              noCoffee={noCoffee}
              isModified={isModified}
              isCritical={isCritical}
              bedLabel={bedLabel}
              coffeeHour={coffeeHour}
              deltaPoints={deltaPoints}
              hasDragged={hasDragged}
              isDragging={isDragging}
              reduced={reduced}
              liveHeadline={liveHeadline}
              onCoffeeDrag={handleCoffeeDrag}
              onToggleNoCoffee={handleToggleNoCoffee}
              onDragStateChange={setIsDragging}
            />
          </div>
        </div>

        {/* Baris alur KONDISIMU → ENERGIMU → LAKUKAN INI (garis rambut + 3 titik langkah, tanpa kartu) */}
        <nav
          aria-label="Alur singkat memakai CircaDay"
          className="relative pt-4 border-t border-border"
        >
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6 text-[15px] text-ink-2">
            <li className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-cell-segar shrink-0"
                />
                <a
                  href="#sensor"
                  className="font-medium text-ink link-clean"
                >
                  Ceritakan harimu
                </a>
              </div>
              <span className="text-[14px] text-ink-2 leading-[1.45] pl-4">
                Isi rutinitas atau scan wajah 10 detik
              </span>
            </li>
            <li className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-ink shrink-0"
                />
                <a
                  href="#cara-kerja"
                  className="font-medium text-ink link-clean"
                >
                  Lihat baterai 24 jam
                </a>
              </div>
              <span className="text-[14px] text-ink-2 leading-[1.45] pl-4">
                Coba ubah jam kopi dan tidurmu
              </span>
            </li>
            <li className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-accent shrink-0"
                />
                <a
                  href="#dapat"
                  className="font-medium text-ink link-clean"
                >
                  Lakukan sarannya
                </a>
              </div>
              <span className="text-[14px] text-ink-2 leading-[1.45] pl-4">
                Jadwal AI dan pemulihan 30 detik
              </span>
            </li>
          </ol>
        </nav>
      </div>
    </section>
  );
}
