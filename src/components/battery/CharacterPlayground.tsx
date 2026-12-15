"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import {
  Character,
  type CharacterExpression,
} from "@/components/battery/Character";
import { RollingNumber } from "@/components/ui/RollingNumber";
import type { Zone } from "@/lib/engine/engine";
import { expressionOfEnergy, zoneOfEnergy } from "@/lib/hooks/useCharacterState";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";

interface ExpressionItem {
  expr: CharacterExpression;
  zone: Zone;
  fill: number;
  sublabel: string;
  note: string;
  group: "energy" | "moment";
}

/**
 * 4 ekspresi utama berurutan rendah → tinggi (sejajar 1:1 dengan slider 0–100%):
 * Habis (0–19%) → Lelah (20–44%) → Cukup (45–69%) → Segar (70–100%).
 */
const ENERGY_EXPRESSIONS: readonly ExpressionItem[] = [
  {
    expr: "Habis",
    zone: "Kritis",
    fill: 12,
    sublabel: "0–19%",
    note: "Energi di bawah 20% — sinyal kuat untuk berhenti dan tidur.",
    group: "energy",
  },
  {
    expr: "Lelah",
    zone: "Rendah",
    fill: 32,
    sublabel: "20–44%",
    note: "Energi 20–44% — waktunya jeda singkat atau tugas ringan.",
    group: "energy",
  },
  {
    expr: "Cukup",
    zone: "Stabil",
    fill: 58,
    sublabel: "45–69%",
    note: "Energi 45–69% — aman untuk pekerjaan rutin dan rapat.",
    group: "energy",
  },
  {
    expr: "Segar",
    zone: "Puncak",
    fill: 86,
    sublabel: "70–100%",
    note: "Energi 70% ke atas — jam paling pas untuk tugas berat.",
    group: "energy",
  },
];

/**
 * 4 reaksi momen khusus, juga berurutan dari energi rendah → tinggi.
 */
const MOMENT_EXPRESSIONS: readonly ExpressionItem[] = [
  {
    expr: "Kaget",
    zone: "Kritis",
    fill: 16,
    sublabel: "Turun tajam",
    note: "Muncul ketika energi turun tajam setelah tambah kopi larut atau begadang.",
    group: "moment",
  },
  {
    expr: "Malu",
    zone: "Stabil",
    fill: 48,
    sublabel: "Kosong",
    note: "Muncul di halaman kosong atau saat terjadi kendala sementara.",
    group: "moment",
  },
  {
    expr: "Berpikir",
    zone: "Stabil",
    fill: 60,
    sublabel: "Tunggu AI",
    note: "Muncul sejenak selagi CircaDay menyiapkan saran atau jadwal AI.",
    group: "moment",
  },
  {
    expr: "Lega",
    zone: "Puncak",
    fill: 82,
    sublabel: "Saat membaik",
    note: "Muncul saat kebiasaan diubah lebih baik atau sesi pemulihan selesai.",
    group: "moment",
  },
];

const ALL_EXPRESSIONS: readonly ExpressionItem[] = [
  ...ENERGY_EXPRESSIONS,
  ...MOMENT_EXPRESSIONS,
];

const SLIDER_SEGMENTS: readonly {
  expr: CharacterExpression;
  fill: number;
  widthPct: number;
  barClass: string;
}[] = [
  { expr: "Habis", fill: 12, widthPct: 20, barClass: "bg-accent" },
  { expr: "Lelah", fill: 32, widthPct: 25, barClass: "bg-stage-lelah" },
  { expr: "Cukup", fill: 58, widthPct: 25, barClass: "bg-stage-cukup" },
  { expr: "Segar", fill: 86, widthPct: 30, barClass: "bg-stage-segar" },
];

interface CharacterPlaygroundProps {
  /** Ukuran tokoh besar di atas panggung (default 156). */
  size?: number;
  className?: string;
}

/**
 * Momen interaktif "Kenalan dengan tokohmu" (DESIGN 8.4 & 9.5 — tidak ada yang kaku):
 * - Baris 1 berurutan Habis (0–19%) → Lelah (20–44%) → Cukup (45–69%) → Segar (70–100%), sejajar 1:1 dengan slider.
 * - Baris 2 adalah 4 reaksi momen khusus (Kaget, Malu, Berpikir, Lega) berurutan rendah → tinggi.
 * - Indikator pilihan ekspresi meluncur dengan `layoutId` + `SPRING_SNAP`.
 * - Label & deskripsi memudar silang (`AnimatePresence mode="popLayout"` + blur 2px).
 * - Angka energi selalu `RollingNumber`.
 * - Wadah memakai radius tegas 4px (DESIGN 4.2).
 */
export function CharacterPlayground({
  size = 156,
  className = "",
}: CharacterPlaygroundProps) {
  const reduced = useReducedMotion();
  const [selectedExpr, setSelectedExpr] = useState<CharacterExpression>("Segar");
  const [energy, setEnergy] = useState(86);

  const activePreset = ALL_EXPRESSIONS.find((item) => item.expr === selectedExpr);
  const derivedZone = zoneOfEnergy(energy);
  const activeZone: Zone =
    activePreset?.group === "moment" ? activePreset.zone : derivedZone;

  const handleSliderChange = (nextEnergy: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextEnergy)));
    setEnergy(clamped);
    setSelectedExpr(expressionOfEnergy(clamped));
  };

  const handleSelectExpression = (item: ExpressionItem) => {
    setSelectedExpr(item.expr);
    setEnergy(item.fill);
  };

  const renderExprButton = (item: ExpressionItem) => {
    const active = selectedExpr === item.expr;
    return (
      <button
        key={item.expr}
        type="button"
        aria-pressed={active}
        onClick={() => handleSelectExpression(item)}
        className={`btn-press relative flex items-center sm:flex-col justify-start sm:justify-center gap-2.5 sm:gap-1 rounded-[4px] px-2.5 py-2.5 min-h-11 border cursor-pointer transition-colors duration-[var(--dur-select)] ${
          active
            ? "border-transparent text-on-stage"
            : "border-stage-line text-on-stage-2 hover:border-on-stage-2 hover:text-on-stage"
        }`}
      >
        {active ? (
          <motion.span
            layoutId="playground-expr-active"
            transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[4px] bg-stage-well border border-on-stage"
          />
        ) : null}
        <span className="relative z-10 flex items-center sm:flex-col gap-2.5 sm:gap-1 min-w-0">
          <Character
            zone={item.zone}
            fill={item.fill}
            size={46}
            expression={item.expr}
            blinking={false}
            reactiveLiquid={false}
            onStage
          />
          <span className="flex flex-col items-start sm:items-center leading-tight min-w-0">
            <span className="text-[14px] font-medium whitespace-nowrap">
              {item.expr}
            </span>
            <span className="text-[14px] text-on-stage-2 tabular whitespace-nowrap">
              {item.sublabel}
            </span>
          </span>
        </span>
      </button>
    );
  };

  return (
    <div className={`flex flex-col gap-6 ${className}`.trim()}>
      {/* Baris atas: Tokoh besar interaktif + status ekspresi yang memudar silang */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
        <div className="shrink-0 self-center sm:self-auto">
          <Character
            zone={activeZone}
            fill={energy}
            size={size}
            expression={selectedExpr}
            followCursor
            breathing
            onStage
          />
        </div>

        <div className="flex flex-col gap-2 min-w-0 flex-1">
          <div className="flex items-baseline gap-3 flex-wrap min-h-[32px]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={selectedExpr}
                initial={
                  reduced
                    ? false
                    : { opacity: 0, y: 4, filter: "blur(2px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={
                  reduced
                    ? undefined
                    : { opacity: 0, y: -3, filter: "blur(2px)" }
                }
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.2, ease: EASE_OUT }
                }
                className="font-display text-[28px] font-bold leading-none tracking-[-0.025em] text-on-stage"
              >
                {selectedExpr}
              </motion.p>
            </AnimatePresence>
            <span className="font-display text-[18px] font-bold text-on-stage-2 tabular">
              <RollingNumber value={String(energy)} unit="%" />
            </span>
          </div>

          <div className="min-h-[26px]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={`note-${selectedExpr}`}
                initial={reduced ? false : { opacity: 0, y: 3, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduced ? undefined : { opacity: 0, y: -2, filter: "blur(2px)" }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.18, ease: EASE_OUT }
                }
                className="text-[15px] leading-[1.55] text-on-stage-2 max-w-[46ch]"
              >
                {activePreset?.note}
              </motion.p>
            </AnimatePresence>
          </div>

          <p className="text-[14px] text-on-stage-2/90">
            Ketuk badannya agar air bit bergoyang, atau geser level energi di
            bawah.
          </p>
        </div>
      </div>

      {/* Slider energi live 0–100% dengan skala zona proporsional yang bisa diketuk — radius tegas 4px */}
      <div className="rounded-[4px] bg-stage-well border border-stage-line px-4 py-3.5 flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <label
            htmlFor="char-playground-energy"
            className="text-[14px] font-medium text-on-stage-2"
          >
            Geser energi tokoh
          </label>
          <span className="font-display text-[18px] font-bold text-on-stage tabular">
            <RollingNumber value={String(energy)} unit="%" />
          </span>
        </div>
        <input
          id="char-playground-energy"
          type="range"
          min={0}
          max={100}
          step={1}
          value={energy}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          className="w-full h-2 rounded-full accent-[var(--stage-segar)] cursor-pointer"
          aria-valuetext={`${energy} persen, ekspresi ${selectedExpr}`}
        />
        {/* Pita skala proporsional 20 / 25 / 25 / 30 sesuai ambang zona nyata */}
        <div className="flex w-full gap-1" aria-hidden="true">
          {SLIDER_SEGMENTS.map((seg) => {
            const isZoneMatch = expressionOfEnergy(energy) === seg.expr;
            return (
              <span
                key={seg.expr}
                style={{ width: `${seg.widthPct}%` }}
                className={`h-1 rounded-[2px] transition-opacity duration-[var(--dur-fast)] ${seg.barClass} ${
                  isZoneMatch ? "opacity-100" : "opacity-30"
                }`}
              />
            );
          })}
        </div>
        <div className="flex w-full items-center text-[14px] tabular">
          {SLIDER_SEGMENTS.map((seg) => {
            const isActive = selectedExpr === seg.expr;
            return (
              <button
                key={seg.expr}
                type="button"
                onClick={() => handleSliderChange(seg.fill)}
                style={{ width: `${seg.widthPct}%` }}
                className={`text-left cursor-pointer transition-colors duration-[var(--dur-fast)] ${
                  isActive
                    ? "text-on-stage font-medium"
                    : "text-on-stage-2 hover:text-on-stage"
                }`}
              >
                {seg.expr}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dua kelompok ekspresi berurutan rendah → tinggi */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-[14px] text-on-stage-2">
            Berdasarkan level energi (mengikuti slider)
          </p>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            role="group"
            aria-label="Ekspresi berdasarkan level energi"
          >
            {ENERGY_EXPRESSIONS.map(renderExprButton)}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-[14px] text-on-stage-2">
            Reaksi momen khusus (ketuk untuk melihat)
          </p>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            role="group"
            aria-label="Ekspresi reaksi momen khusus"
          >
            {MOMENT_EXPRESSIONS.map(renderExprButton)}
          </div>
        </div>
      </div>
    </div>
  );
}
