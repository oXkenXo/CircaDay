"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Battery24 } from "@/components/battery/Battery24";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { EASE_OUT } from "@/lib/motion";
import {
  FACTOR_ORDER,
  type FactorId,
  FACTORS,
} from "@/lib/howItWorks";
import {
  type EngineInput,
  type EngineConstants,
  simulate,
} from "@/lib/engine/engine";

const CONTOH_INPUT: EngineInput = {
  wakeHour: 6,
  bedTime: 23.5,
  sleepHours: 5,
  targetSleepHours: 8,
  chronotype: "normal",
  caffeineSensitivity: "normal",
  mentalState: "biasa",
  screenHours: 6,
  screenIntensity: "tinggi",
  screenOffTime: 23,
  caffeine: [{ time: 16, mg: 95 }],
  tasks: [{ hour: 14, load: "heavy" }],
  recovery: [{ time: 13, boost: 8 }],
  noise: { time: 10, category: "Bising" },
  fatigue: { time: 11, score: 65 },
};

/**
 * Panggung peraga `/cara-kerja` (FR-47, FRONTEND 8.11):
 * sakelar faktor yang menolkan MASUKAN (atau konstanta faktor = 0, sama seperti
 * kalibrasi admin FR-38) — rumus `simulate()` tidak diubah sedikit pun.
 * Momen khas: mematikan "Kafein" → sel sore meredup + sumbernya muncul.
 */
export function CaraKerjaStage({ K }: { K: EngineConstants }) {
  const reduced = useReducedMotion();
  const [off, setOff] = useState<Set<FactorId>>(new Set());

  const toggle = (id: FactorId) => {
    setOff((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const result = useMemo(() => {
    let inp: EngineInput = CONTOH_INPUT;
    let constants = K;

    // Menolkan faktor = menolkan masukannya (atau konstanta faktor → 0). Rumus asli.
    if (off.has("kurang-tidur")) {
      inp = { ...inp, sleepHours: inp.targetSleepHours };
    }
    if (off.has("ritme")) {
      constants = {
        ...constants,
        P_sirk: 0,
        P_larut: 0,
      };
    }
    if (off.has("kafein")) {
      inp = { ...inp, caffeine: [] };
    }
    if (off.has("layar")) {
      inp = {
        ...inp,
        screenHours: 0,
        screenIntensity: "rendah",
        screenOffTime: CONTOH_INPUT.bedTime,
      };
    }
    if (off.has("bising")) {
      inp = { ...inp, noise: null };
    }
    if (off.has("kelelahan")) {
      inp = { ...inp, fatigue: null };
    }
    if (off.has("tidur-siang")) {
      inp = { ...inp, recovery: [] };
    }

    return simulate(inp, constants);
  }, [off, K]);

  const allOn = off.size === 0;

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-stage-label text-on-stage-2">
          Contoh hari: tidur 5 jam, kopi jam 16.00, layar tinggi, ruangan bising
        </span>
        <span
          className="text-[14px] tabular"
          aria-live="polite"
        >
          {allOn ? (
            <span className="text-on-stage-2 inline-flex items-baseline gap-1">
              <span>Semua faktor aktif · energi saat tidur</span>
              <RollingNumber
                value={String(Math.round(result.energyAtBed))}
                unit="%"
              />
            </span>
          ) : (
            <span className="text-stage-segar font-medium inline-flex items-baseline gap-1">
              <span>{off.size} faktor dimatikan · energi saat tidur</span>
              <RollingNumber
                value={String(Math.round(result.energyAtBed))}
                unit="%"
              />
            </span>
          )}
        </span>
      </div>

      <Battery24
        result={result}
        bedTime={CONTOH_INPUT.bedTime}
        screenOffTime={CONTOH_INPUT.screenOffTime}
        variant="stage-full"
      />

      {/* Deretan sakelar faktor (fil bersegmen kecil, bukan kartu) */}
      <div
        role="group"
        aria-label="Sakelar faktor peragaan"
        className="flex flex-wrap gap-2"
      >
        {FACTOR_ORDER.map((id) => {
          const isOff = off.has(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={!isOff}
              onClick={() => toggle(id)}
              className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-[4px] text-[14px] cursor-pointer border transition-colors ${
                isOff
                  ? "bg-stage-well text-on-stage-2 border-stage-line"
                  : "bg-on-stage text-stage border-on-stage font-medium"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isOff ? "bg-stage-line" : "bg-stage"
                }`}
              />
              {FACTORS[id].label}
            </button>
          );
        })}
      </div>

      {/* Sumber muncul saat faktor dimatikan (momen khas) */}
      <AnimatePresence initial={false}>
        {off.size > 0 ? (
          <motion.div
            key="sumber-aktif"
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduced ? undefined : { opacity: 0, height: 0 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.22, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="pt-3 border-t border-stage-line flex flex-col gap-1">
              {[...off].map((id) => (
                <p key={id} className="text-[14px] text-on-stage-2 leading-[1.5]">
                  <strong className="font-medium text-on-stage">
                    {FACTORS[id].label}
                  </strong>{" "}
                  dimatikan — bagian rumusnya jadi nol. Sumber: {FACTORS[id].source}.
                </p>
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
