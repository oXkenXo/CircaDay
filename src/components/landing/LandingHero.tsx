"use client";

import { MoveHorizontal } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Battery24 } from "@/components/battery/Battery24";
import { Character } from "@/components/battery/Character";
import { markLandingSeen } from "@/components/landing/LandingTopBar";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Slider } from "@/components/ui/Slider";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { applyWhatIf, simulate, zoneOf } from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";

const PRESET = DEFAULT_SCENARIOS[0].payload;
const BASE_LAST_COFFEE = 16;

/**
 * Hero interaktif landing page (FRONTEND.md 8.0):
 * baterai 24 sel hidup dari mesin energi asli + 1 slider kopi terakhir.
 * Tidak menulis apa pun ke store pengguna.
 */
export function LandingHero() {
  const reduced = useReducedMotion();
  const [coffeeHour, setCoffeeHour] = useState(BASE_LAST_COFFEE);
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
  const bedLabel = formatHour(PRESET.bedTime);

  // Momen pembuka: setelah sel mulai terisi, angka headline bergulir dari 100% ke 4%
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setHeadlineSettled(true), 320);
    return () => clearTimeout(t);
  }, [reduced]);

  // Debounce 500ms untuk aria-live agar pembaca layar tidak dibanjiri saat geser
  useEffect(() => {
    const t = setTimeout(() => {
      setLiveHeadline(
        `Energimu tinggal ${targetPct}% saat tidur jam ${bedLabel}. Kesiapan tidur ${Math.round(activeResult.sleepReadiness)}.`,
      );
    }, 500);
    return () => clearTimeout(t);
  }, [targetPct, bedLabel, activeResult.sleepReadiness]);

  return (
    <section
      aria-labelledby="landing-h1"
      className="hero-band-dots min-h-[calc(100svh-64px)] border-b border-border flex items-center"
    >
      <div className="relative z-10 mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8 py-10 lg:py-14 flex flex-col gap-8">
        {/* Teks pembuka */}
        <div className="flex flex-col gap-4 max-w-[68ch]">
          <h1 id="landing-h1" className="text-landing-h1 text-ink">
            Lihat kapan energimu habis, sebelum benar-benar habis.
          </h1>
          <p className="text-[17px] leading-[1.6] text-ink-2 max-w-[52ch]">
            CircaDay menghitung baterai energimu dari tidur, kopi, layar, dan
            tugas. Geser jam kopinya, lihat bedanya.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
            <Link
              href="/hari-ini"
              onClick={markLandingSeen}
              className="btn-press btn-trim inline-flex items-center justify-center h-14 px-7 rounded-full bg-ink text-on-ink font-medium text-[16px] no-underline whitespace-nowrap"
            >
              Buka simulator
            </Link>
            <Link
              href="/hari-ini?demo=1"
              onClick={markLandingSeen}
              className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
            >
              Lihat contoh hari yang melelahkan
            </Link>
          </div>
        </div>

        {/* Tokoh + headline hidup + baterai 24 sel interaktif */}
        <div className="flex flex-col gap-5 pt-2">
          <div className="flex items-center gap-5 sm:gap-7">
            <div className="shrink-0">
              <div className="hidden md:block">
                <Character
                  zone={bedZone}
                  fill={activeResult.energyAtBed}
                  size={160}
                  followCursor
                />
              </div>
              <div className="md:hidden">
                <Character
                  zone={bedZone}
                  fill={activeResult.energyAtBed}
                  size={96}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 min-w-0">
              <p className="text-page-title text-ink">
                Energimu tinggal{" "}
                <span className="text-accent-text tabular">
                  <RollingNumber value={`${displayedPct}%`} />
                </span>{" "}
                saat tidur jam {bedLabel}
              </p>
              <p className="text-[15px] text-ink-2 tabular">
                Kesiapan tidur{" "}
                <span className="font-medium text-ink">
                  {Math.round(activeResult.sleepReadiness)}
                </span>
                {isModified ? (
                  <>
                    {" "}
                    ·{" "}
                    <span>
                      Sebelumnya {Math.round(baseResult.energyAtBed)}% (kesiapan{" "}
                      {Math.round(baseResult.sleepReadiness)})
                    </span>
                  </>
                ) : null}
              </p>
              <span className="sr-only" aria-live="polite">
                {liveHeadline}
              </span>
            </div>
          </div>

          <Battery24
            result={baseResult}
            compareResult={isModified ? activeResult : undefined}
            bedTime={PRESET.bedTime}
            screenOffTime={PRESET.screenOffTime}
            variant="hero"
            animateEntrance
            isDragging={isDragging}
          />

          {/* Satu slider interaktif: Kopi terakhir jam */}
          <div className="rounded-[16px] bg-surface border border-border px-4 sm:px-6 py-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[15px] font-medium text-ink">
                  Kopi terakhir jam
                </span>
                <span className="text-[16px] font-medium text-ink tabular">
                  {noCoffee ? "Tanpa kopi" : formatHour(coffeeHour)}
                </span>
                {!hasDragged ? (
                  <span className="inline-flex items-center gap-1.5 text-[14px] text-ink-2">
                    <MoveHorizontal
                      className="w-4 h-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    Coba geser
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                aria-pressed={noCoffee}
                onClick={() => {
                  setNoCoffee((v) => !v);
                  setHasDragged(true);
                }}
                className={`btn-press h-10 px-4 rounded-full border text-[14px] font-medium cursor-pointer ${
                  noCoffee
                    ? "bg-ink text-on-ink border-ink"
                    : "bg-surface text-ink border-border"
                }`}
              >
                Tanpa kopi
              </button>
            </div>

            <div className={noCoffee ? "opacity-45" : ""}>
              <Slider
                id="landing-coffee-slider"
                label="Kopi terakhir jam"
                value={coffeeHour}
                min={11}
                max={20}
                step={0.5}
                valueText={noCoffee ? "Tanpa kopi" : formatHour(coffeeHour)}
                hideHeader
                onChange={(val) => {
                  if (noCoffee) setNoCoffee(false);
                  setCoffeeHour(val);
                  setHasDragged(true);
                  setIsDragging(true);
                }}
                onCommit={() => setIsDragging(false)}
              />
            </div>

            <p className="text-[14px] text-ink-2">
              Contoh: hari dengan tidur 5 jam, kopi sore, dan HP sampai larut.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
