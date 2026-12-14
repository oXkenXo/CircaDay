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

const EXPRESSIONS: readonly {
  expr: CharacterExpression;
  zone: Zone;
  fill: number;
  note: string;
}[] = [
  {
    expr: "Segar",
    zone: "Puncak",
    fill: 86,
    note: "Energi 70% ke atas — jam paling pas untuk tugas berat.",
  },
  {
    expr: "Cukup",
    zone: "Stabil",
    fill: 58,
    note: "Energi 45–69% — aman untuk pekerjaan rutin dan rapat.",
  },
  {
    expr: "Lelah",
    zone: "Rendah",
    fill: 32,
    note: "Energi 20–44% — waktunya jeda singkat atau tugas ringan.",
  },
  {
    expr: "Habis",
    zone: "Kritis",
    fill: 12,
    note: "Energi di bawah 20% — sinyal kuat untuk berhenti dan tidur.",
  },
  {
    expr: "Lega",
    zone: "Puncak",
    fill: 82,
    note: "Muncul saat kebiasaan diubah lebih baik atau sesi pemulihan selesai.",
  },
  {
    expr: "Kaget",
    zone: "Kritis",
    fill: 16,
    note: "Muncul ketika energi turun tajam setelah tambah kopi larut atau begadang.",
  },
  {
    expr: "Berpikir",
    zone: "Stabil",
    fill: 60,
    note: "Muncul sejenak selagi CircaDay menyiapkan saran atau jadwal AI.",
  },
  {
    expr: "Malu",
    zone: "Stabil",
    fill: 48,
    note: "Muncul di halaman kosong atau saat terjadi kendala sementara.",
  },
];

interface CharacterPlaygroundProps {
  /** Ukuran tokoh besar di atas panggung (default 156). */
  size?: number;
  className?: string;
}

/**
 * Momen interaktif "Kenalan dengan tokohmu" (DESIGN 8.4 & 9.5 — tidak ada yang kaku):
 * - Indikator pilihan ekspresi meluncur dengan `layoutId` + `SPRING_SNAP`
 * - Label & deskripsi memudar silang (`AnimatePresence mode="popLayout"` + blur 2px)
 * - Angka energi selalu `RollingNumber`
 * - Ganti ekspresi memicu bersamaan: morf wajah (M12), fisika air naik/turun, & interpolasi warna bit RGB
 * - Wadah memakai radius tegas 4px (DESIGN 4.2).
 */
export function CharacterPlayground({
  size = 156,
  className = "",
}: CharacterPlaygroundProps) {
  const reduced = useReducedMotion();
  const [selectedExpr, setSelectedExpr] = useState<CharacterExpression>("Segar");
  const [energy, setEnergy] = useState(86);

  const activePreset = EXPRESSIONS.find((item) => item.expr === selectedExpr);
  const derivedZone = zoneOfEnergy(energy);
  const activeZone: Zone =
    selectedExpr === "Segar" ||
    selectedExpr === "Cukup" ||
    selectedExpr === "Lelah" ||
    selectedExpr === "Habis"
      ? derivedZone
      : activePreset?.zone ?? derivedZone;

  const handleSliderChange = (nextEnergy: number) => {
    setEnergy(nextEnergy);
    setSelectedExpr(expressionOfEnergy(nextEnergy));
  };

  const handleSelectExpression = (item: (typeof EXPRESSIONS)[number]) => {
    setSelectedExpr(item.expr);
    setEnergy(item.fill);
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

      {/* Slider energi live — radius tegas 4px */}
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
          min={6}
          max={100}
          step={1}
          value={energy}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          className="w-full h-2 rounded-full accent-[var(--stage-segar)] cursor-pointer"
          aria-valuetext={`${energy} persen, ekspresi ${selectedExpr}`}
        />
        <div className="flex items-center justify-between text-[14px] text-on-stage-2 tabular">
          <span>Habis</span>
          <span>Lelah</span>
          <span>Cukup</span>
          <span>Segar</span>
        </div>
      </div>

      {/* Baris 8 ekspresi dengan indikator pilihan meluncur (layoutId + SPRING_SNAP) */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        role="group"
        aria-label="Delapan ekspresi tokoh baterai"
      >
        {EXPRESSIONS.map((item) => {
          const active = selectedExpr === item.expr;
          return (
            <button
              key={item.expr}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelectExpression(item)}
              className={`btn-press relative flex items-center sm:flex-col justify-start sm:justify-center gap-3 sm:gap-1.5 rounded-[4px] px-3 py-2.5 min-h-11 border cursor-pointer transition-colors duration-[var(--dur-select)] ${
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
              <span className="relative z-10 flex items-center sm:flex-col gap-3 sm:gap-1.5">
                <Character
                  zone={item.zone}
                  fill={item.fill}
                  size={46}
                  expression={item.expr}
                  blinking={false}
                  reactiveLiquid={false}
                  onStage
                />
                <span className="text-[14px] font-medium whitespace-nowrap">
                  {item.expr}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
