"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Battery24 } from "@/components/battery/Battery24";
import { markLandingSeen } from "@/components/landing/LandingTopBar";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Stage } from "@/components/ui/Stage";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { applyWhatIf, simulate } from "@/lib/engine/engine";

type ComparePreset = "kopi-13" | "hp-22" | "nap-20";

const COMPARE_OPTIONS: {
  value: ComparePreset;
  label: string;
  title: string;
  query: string;
}[] = [
  {
    value: "kopi-13",
    label: "Kopi 13.00",
    title: "Kalau kopi jam 13.00",
    query: "kopi-13",
  },
  {
    value: "hp-22",
    label: "HP off 22.00",
    title: "Kalau HP off jam 22.00",
    query: "hp-22",
  },
  {
    value: "nap-20",
    label: "Tidur 20 mnt",
    title: "Kalau tidur siang 20 menit",
    query: "nap-20",
  },
];

/**
 * Bagian 4 Landing: Puncak perbandingan dua baterai penuh di panggung (`stage-compare`, FRONTEND 8.0 & DESIGN 12).
 * Semua angka dihitung langsung dari mesin CircaDay; lebar terkendali penuh di 360px.
 */
export function WhatIfComparison() {
  const [choice, setChoice] = useState<ComparePreset>("kopi-13");
  const preset = DEFAULT_SCENARIOS[0].payload;

  const baseSim = useMemo(() => simulate(preset), [preset]);
  const compareSim = useMemo(() => {
    switch (choice) {
      case "kopi-13":
        return simulate(applyWhatIf(preset, { lastCaffeineTime: 13 }));
      case "hp-22":
        return simulate(applyWhatIf(preset, { screenOffTime: 22 }));
      case "nap-20":
        return simulate(applyWhatIf(preset, { napMinutes: 20 }));
    }
  }, [choice, preset]);

  const activeOpt =
    COMPARE_OPTIONS.find((o) => o.value === choice) ?? COMPARE_OPTIONS[0];
  const basePct = Math.round(baseSim.energyAtBed);
  const nextPct = Math.round(compareSim.energyAtBed);
  const diffPct = nextPct - basePct;

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4 min-w-0">
        <div className="max-w-full overflow-x-auto scroll-quiet">
          <SegmentedControl<ComparePreset>
            ariaLabel="Pilih perubahan kecil untuk dibandingkan"
            value={choice}
            onChange={setChoice}
            options={COMPARE_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
          />
        </div>
        <p className="text-[15px] text-ink-2 tabular">
          Kesiapan tidur{" "}
          <strong className="font-medium text-ink">
            {Math.round(baseSim.sleepReadiness)} →{" "}
            {Math.round(compareSim.sleepReadiness)}
          </strong>
          .
        </p>
      </div>

      <Stage ariaLabel="Perbandingan baterai sebelum dan sesudah">
        <div className="flex flex-col gap-7">
          {/* Baris 1: Hari ini (sebelum — tanpa legenda duplikat) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-10 flex flex-col gap-2.5 min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[16px] font-medium text-on-stage">
                  Hari ini · kopi jam 16.00
                </span>
                <span className="lg:hidden inline-flex items-baseline gap-1.5 tabular">
                  <span className="text-[32px] font-display font-bold leading-none text-accent">
                    {basePct}%
                  </span>
                  <span className="text-[14px] text-on-stage-2">saat tidur</span>
                </span>
              </div>
              <Battery24
                result={baseSim}
                bedTime={preset.bedTime}
                screenOffTime={preset.screenOffTime}
                lastCaffeineTime={16}
                variant="stage-compare"
                hideLegend
              />
            </div>

            <div className="hidden lg:flex lg:col-span-2 flex-col items-end justify-center tabular">
              <span className="text-[48px] font-display font-bold leading-none text-accent">
                {basePct}
                <span className="text-[28px] font-semibold">%</span>
              </span>
              <span className="text-[14px] text-on-stage-2 mt-1">
                saat tidur
              </span>
            </div>
          </div>

          <div className="border-t border-stage-line" />

          {/* Baris 2: Sesudah perubahan (sel membaik bergaris putus + ↑ + satu legenda utuh) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-10 flex flex-col gap-2.5 min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[16px] font-medium text-on-stage">
                  {activeOpt.title}
                </span>
                <div className="lg:hidden flex items-baseline gap-2 tabular">
                  <span className="text-[32px] font-display font-bold leading-none text-on-stage">
                    <RollingNumber value={String(nextPct)} unit="%" />
                  </span>
                  <span className="text-[14px] text-on-stage-2">saat tidur</span>
                  {diffPct > 0 ? (
                    <span className="text-[14px] font-medium text-stage-segar">
                      +{diffPct} poin
                    </span>
                  ) : null}
                </div>
              </div>
              <Battery24
                result={baseSim}
                compareResult={compareSim}
                bedTime={preset.bedTime}
                screenOffTime={choice === "hp-22" ? 22 : preset.screenOffTime}
                lastCaffeineTime={choice === "kopi-13" ? 13 : 16}
                napTime={13}
                napMinutes={choice === "nap-20" ? 20 : 0}
                variant="stage-compare"
              />
            </div>

            <div className="hidden lg:flex lg:col-span-2 flex-col items-end justify-center tabular">
              <span className="text-[48px] font-display font-bold leading-none text-on-stage">
                <RollingNumber value={String(nextPct)} unit="%" />
              </span>
              <span className="text-[14px] text-on-stage-2 mt-1">
                saat tidur
              </span>
              {diffPct > 0 ? (
                <span className="text-[14px] font-medium text-stage-segar mt-0.5">
                  +{diffPct} poin
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-stage-line">
            <div className="flex flex-col gap-1 max-w-[56ch]">
              <p className="text-[14px] text-on-stage-2">
                Sel bergaris putus dengan panah naik menandai jam yang membaik
                pada contoh hari yang sama.
              </p>
              <p className="text-[15px] text-on-stage">
                Di simulator kamu juga dapat{" "}
                <Link
                  href="/hari-ini#jadwal"
                  onClick={markLandingSeen}
                  className="text-stage-segar font-medium link-clean"
                >
                  jadwal tugas dari AI
                </Link>{" "}
                dan{" "}
                <Link
                  href="/recovery"
                  onClick={markLandingSeen}
                  className="text-stage-segar font-medium link-clean"
                >
                  sesi pemulihan 30 detik
                </Link>
                .
              </p>
            </div>
            <Link
              href={`/hari-ini?demo=1&gimana=${activeOpt.query}`}
              onClick={markLandingSeen}
              className="btn-press btn-trim inline-flex items-center gap-2 h-11 px-5 rounded-full bg-on-stage text-stage font-medium text-[15px] no-underline whitespace-nowrap"
            >
              <span>Coba sendiri di simulator</span>
              <ArrowRight
                size={16}
                strokeWidth={1.75}
                absoluteStrokeWidth
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </Stage>
    </div>
  );
}
