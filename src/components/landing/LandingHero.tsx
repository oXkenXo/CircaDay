"use client";

import { MoveHorizontal } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Battery24 } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import { markLandingSeen } from "@/components/landing/LandingTopBar";
import { Button } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Stage } from "@/components/ui/Stage";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { applyWhatIf, simulate, zoneOf } from "@/lib/engine/engine";
import { formatHour, ZONE_LABEL } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";

const PRESET = DEFAULT_SCENARIOS[0].payload;
const BASE_LAST_COFFEE = 16;

/**
 * Hero interaktif landing page (FRONTEND.md 8.0 & DESIGN.md v2):
 * - 12 kolom terbelah 5/7 di atas `bg` polos
 * - Panggung gelap `stage-hero` (baterai 24 sel LED hidup + Character 600 bit + seret penanda kopi K9)
 * - Tidak menulis apa pun ke store pengguna.
 */
export function LandingHero() {
  const reduced = useReducedMotion();
  const [coffeeHour, setCoffeeHour] = useState<number>(BASE_LAST_COFFEE);
  const [noCoffee, setNoCoffee] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [headlineSettled, setHeadlineSettled] = useState(Boolean(reduced));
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
  const displayedPct = headlineSettled || reduced ? targetPct : 100;
  const bedZone = zoneOf(activeResult.energyAtBed);
  const isCritical = bedZone === "Kritis";
  const bedLabel = formatHour(PRESET.bedTime);
  const deltaPoints = Math.round(
    activeResult.energyAtBed - baseResult.energyAtBed,
  );

  // Urutan pembuka (DESIGN 9.3, <= 1,6 dtk, bisa diinterupsi kapan saja)
  useEffect(() => {
    if (reduced || headlineSettled) return;
    const t = setTimeout(() => setHeadlineSettled(true), 420);
    return () => clearTimeout(t);
  }, [reduced, headlineSettled]);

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
    setHeadlineSettled(true);
    setHasDragged(true);
    if (hour === null) {
      setNoCoffee(true);
    } else {
      setNoCoffee(false);
      setCoffeeHour(hour);
    }
  };

  const handleToggleNoCoffee = () => {
    setHeadlineSettled(true);
    setHasDragged(true);
    setNoCoffee((v) => !v);
  };

  return (
    <section
      aria-labelledby="landing-h1"
      className="bg-bg min-h-[calc(100svh-56px)] sm:min-h-[calc(100svh-64px)] flex items-center"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 py-4 sm:py-8 lg:py-10">
        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
          {/* Kolom 1–5 (desktop): H1 + sub-judul + CTA utama */}
          <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-4 lg:gap-5">
            <h1
              id="landing-h1"
              className="font-display font-bold text-[clamp(2.15rem,1.4rem+2.1vw,3.4rem)] leading-[1.08] tracking-[-0.03em] text-ink text-balance"
            >
              Atur jadwal harianmu{" "}
              <span className="font-normal text-ink-2">
                sesuai energi, bukan sebaliknya.
              </span>
            </h1>

            {/* Sub-judul tampil di desktop/tablet langsung di bawah H1 */}
            <p className="hidden md:block text-[17px] leading-[1.6] text-ink-2 max-w-[52ch]">
              Isi jam tidur, kopi, waktu layar, dan tugas hari ini, atau scan
              wajahmu 10 detik. CircaDay menghitung energimu per jam, memberi
              tahu kapan kamu mulai drop, lalu menyarankan jam terbaik untuk
              tugas berat, kopi terakhir, dan istirahat.
            </p>

            {/* Tiga keterangan kecil tentang produk */}
            <ul className="hidden md:flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-ink-2">
              <li>Untuk mahasiswa &amp; pekerja digital</li>
              <li aria-hidden="true" className="text-border">
                ·
              </li>
              <li>Tanpa akun</li>
              <li aria-hidden="true" className="text-border">
                ·
              </li>
              <li>Bukan alat medis</li>
            </ul>

            {/* CTA desktop/tablet di sisi kiri */}
            <div className="hidden md:flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
              <Link
                href="/hari-ini"
                onClick={markLandingSeen}
                className="btn-press btn-trim inline-flex items-center justify-center h-14 px-7 rounded-full bg-ink text-on-ink font-medium text-[17px] no-underline whitespace-nowrap"
              >
                Buka simulator
              </Link>
              <Link
                href="/hari-ini?demo=1"
                onClick={markLandingSeen}
                className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean whitespace-nowrap"
              >
                Lihat contoh hari yang melelahkan
              </Link>
            </div>
          </div>

          {/* Kolom 6–12 (desktop): Bintang = Panggung instrumen stage-hero */}
          <div className="col-span-4 md:col-span-8 lg:col-span-7 min-w-0">
            <Stage
              ariaLabel="Simulator baterai contoh di halaman utama"
              className="!p-5 sm:!p-7 lg:!p-8"
            >
              <div className="flex flex-col gap-4 sm:gap-5">
                {/* Kepala panggung: Angka panggung + Kata zona + Tokoh 600 bit */}
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <p className="text-stage-label text-on-stage-2">
                      {noCoffee
                        ? `Kalau tanpa kopi, saat tidur ${bedLabel}`
                        : isModified
                          ? `Kalau kopi jam ${formatHour(coffeeHour)}, saat tidur ${bedLabel}`
                          : `Energimu saat tidur ${bedLabel}`}
                    </p>

                    <div className="flex items-baseline gap-3 flex-wrap">
                      <span
                        className={`text-stage-num ${
                          isCritical ? "text-accent" : "text-on-stage"
                        }`}
                      >
                        <RollingNumber
                          value={String(displayedPct)}
                          unit="%"
                          zoneKey={bedZone}
                        />
                      </span>
                      <span className="text-[18px] sm:text-[19px] font-medium leading-none text-on-stage">
                        {ZONE_LABEL[bedZone]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[14px] sm:text-[15px] text-on-stage-2 tabular pt-0.5">
                      <span className="whitespace-nowrap">
                        Kesiapan tidur{" "}
                        <strong className="font-medium text-on-stage">
                          {Math.round(activeResult.sleepReadiness)}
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
                              ? `Naik ${deltaPoints} poin dari ${Math.round(baseResult.energyAtBed)}%.`
                              : `Turun ${Math.abs(deltaPoints)} poin dari ${Math.round(baseResult.energyAtBed)}%.`}
                          </motion.span>
                        ) : null}
                      </AnimatePresence>
                    </div>

                    <span className="sr-only" aria-live="polite">
                      {liveHeadline}
                    </span>
                  </div>

                  {/* Tokoh baterai reaktif di panggung */}
                  <div className="shrink-0">
                    <div className="hidden sm:block">
                      <Character
                        zone={bedZone}
                        fill={activeResult.energyAtBed}
                        size={128}
                        followCursor
                        breathing
                        onStage
                      />
                    </div>
                    <div className="sm:hidden">
                      <Character
                        zone={bedZone}
                        fill={activeResult.energyAtBed}
                        size={80}
                        breathing
                        onStage
                      />
                    </div>
                  </div>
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
                  onCoffeeChange={handleCoffeeDrag}
                  onDragStateChange={setIsDragging}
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
                    onClick={handleToggleNoCoffee}
                    className="!h-10 !px-4 text-[14px] shrink-0"
                  >
                    Tanpa kopi
                  </Button>
                </div>
              </div>
            </Stage>
          </div>

          {/* Mobile: CTA penuh lebar langsung di bawah instrumen + sub-judul di bawahnya */}
          <div className="md:hidden col-span-4 flex flex-col gap-3 pt-1">
            <Link
              href="/hari-ini"
              onClick={markLandingSeen}
              className="btn-press btn-trim inline-flex items-center justify-center w-full h-14 px-7 rounded-full bg-ink text-on-ink font-medium text-[17px] no-underline whitespace-nowrap"
            >
              Buka simulator
            </Link>
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/hari-ini?demo=1"
                onClick={markLandingSeen}
                className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
              >
                Lihat contoh hari yang melelahkan
              </Link>
            </div>
            <div className="md:hidden flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-ink-2">
              <span>Untuk mahasiswa &amp; pekerja digital</span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span>Tanpa akun</span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span>Bukan alat medis</span>
            </div>
            <p className="text-[15px] leading-[1.6] text-ink-2 pt-1">
              Isi jam tidur, kopi, waktu layar, dan tugas hari ini, atau scan
              wajahmu 10 detik. CircaDay menghitung energimu per jam, memberi
              tahu kapan kamu mulai drop, lalu menyarankan jam terbaik untuk
              tugas berat, kopi terakhir, dan istirahat.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
