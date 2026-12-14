"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Character, type CharacterExpression } from "@/components/battery/Character";
import { EASE_OUT } from "@/lib/motion";

const EXPRESSIONS: readonly {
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

interface CharacterPlaygroundProps {
  /** Ukuran tokoh besar di tengah panggung (default 160). */
  size?: number;
  className?: string;
}

/**
 * Momen bersama "Kenalan dengan tokohmu" (E3c/EPIC): tokoh besar interaktif
 * (ikut kursor, air bergoyang saat diketuk, tetap diam di tempat) + 8 ekspresi
 * yang bisa diketuk + slider energi yang mengubah isi air & ekspresi live.
 * Diekstrak dari pola BatteryDevShowcase; tidak menduplikasi komponen inti.
 */
export function CharacterPlayground({ size = 160, className }: CharacterPlaygroundProps) {
  const reduced = useReducedMotion();
  const [selectedExpr, setSelectedExpr] = useState<CharacterExpression>("Segar");
  const [energy, setEnergy] = useState(82);

  const energyZone = energy >= 70 ? "Puncak" : energy >= 45 ? "Stabil" : energy >= 20 ? "Rendah" : "Kritis";
  const energyExpr = energy >= 70 ? "Segar" : energy >= 45 ? "Cukup" : energy >= 20 ? "Lelah" : "Habis";

  return (
    <div className={`flex flex-col gap-5 ${className ?? ""}`}>
      {/* Tokoh besar interaktif + label ekspresi */}
      <div className="flex items-center gap-6">
        <Character
          zone={selectedExpr === null || selectedExpr === energyExpr ? energyZone : EXPRESSIONS.find((e) => e.expr === selectedExpr)?.zone ?? energyZone}
          fill={selectedExpr === null || selectedExpr === energyExpr ? energy : EXPRESSIONS.find((e) => e.expr === selectedExpr)?.fill ?? energy}
          size={size}
          expression={selectedExpr === energyExpr ? energyExpr : selectedExpr}
          followCursor
          breathing
          onStage
        />
        <div className="flex flex-col gap-1.5 min-w-0">
          <motion.p
            key={selectedExpr}
            initial={reduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -3 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.16, ease: EASE_OUT }}
            className="text-[24px] font-bold tracking-[-0.02em] text-on-stage"
          >
            {selectedExpr}
          </motion.p>
          <p className="text-[14px] leading-[1.5] text-on-stage-2">
            Ketuk badannya untuk menggoyangkan air, atau geser energinya di
            bawah.
          </p>
        </div>
      </div>

      {/* Slider energi: isi air & ekspresi berubah live */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="char-playground-energy"
          className="text-[14px] text-on-stage-2 flex items-baseline gap-2"
        >
          Energi tokoh
          <span className="text-[16px] font-medium text-on-stage tabular">
            {energy}%
          </span>
        </label>
        <input
          id="char-playground-energy"
          type="range"
          min={4}
          max={100}
          value={energy}
          onChange={(e) => {
            setEnergy(Number(e.target.value));
            setSelectedExpr(energyExpr);
          }}
          className="w-full accent-[var(--stage-segar)] cursor-pointer"
          aria-valuetext={`${energy}%`}
        />
      </div>

      {/* Kisi 8 ekspresi */}
      <div className="grid grid-cols-4 gap-2.5" role="group" aria-label="Delapan ekspresi tokoh">
        {EXPRESSIONS.map((item) => {
          const active = selectedExpr === item.expr;
          return (
            <button
              key={item.expr}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedExpr(item.expr)}
              className={`btn-press flex flex-col items-center gap-1.5 rounded-[12px] p-2.5 border cursor-pointer transition-colors ${
                active
                  ? "bg-stage-well border-on-stage-2"
                  : "border-stage-line hover:border-on-stage-2"
              }`}
            >
              <Character
                zone={item.zone}
                fill={item.fill}
                size={52}
                expression={item.expr}
                blinking={false}
                reactiveLiquid={false}
                onStage
              />
              <span className="text-[13px] font-medium text-on-stage whitespace-nowrap">
                {item.expr}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
