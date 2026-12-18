"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EASE_OUT } from "@/lib/motion";
import { currentClockWib, formatHour } from "@/lib/format";

export interface OnboardingAnswers {
  /** Jam bangun (desimal, kelipatan 0,5). */
  wakeHour: number;
  /** Durasi tidur semalam (jam, 3–10). */
  sleepHours: number;
  /** null = belum ngopi; angka = jam kopi terakhir. */
  coffeeHour: number | null;
}

const QUICK_WAKE_HOURS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 9] as const;
const HALF_HOUR_OPTIONS = Array.from({ length: 48 }, (_, i) => i * 0.5);
const SLEEP_OPTIONS = [4, 5, 6, 7, 8, 9] as const;

function roundDownHalf(value: number): number {
  return Math.floor(value * 2) / 2;
}

/**
 * Panel onboarding 30 detik di DALAM panggung (bukan modal) — FR-46.
 * Tiga pertanyaan muncul satu per satu, meluncur horizontal (AnimatePresence).
 * Indikator = 3 bar tipis yang terisi (bukan "1/3").
 * Semua pilihan dikunci dalam grid tetap agar kotak tidak pernah bergeser/pindah baris saat diklik.
 */
export function OnboardingQuestions({
  onComplete,
  onSkip,
  onAnswersChange,
}: {
  onComplete: (answers: OnboardingAnswers) => void;
  onSkip: () => void;
  onAnswersChange?: (answers: OnboardingAnswers) => void;
}) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);

  // Jawaban sementara (bawaan masuk akal: bangun = jam WIB sekarang dibulatkan ke bawah ke 0,5)
  const [wakeHour, setWakeHour] = useState(() =>
    roundDownHalf(currentClockWib()),
  );
  const [sleepHours, setSleepHours] = useState(7);
  const [coffeeHour, setCoffeeHour] = useState<number | null>(null);

  // Laporkan jawaban live agar sel baterai pratinjau ikut terisi tiap perubahan
  useEffect(() => {
    onAnswersChange?.({ wakeHour, sleepHours, coffeeHour });
  }, [wakeHour, sleepHours, coffeeHour, onAnswersChange]);

  const next = () => {
    setDir(1);
    setStep((s) => Math.min(2, s + 1));
  };
  const back = () => {
    setDir(-1);
    setStep((s) => Math.max(0, s - 1));
  };

  const finish = () => {
    onComplete({ wakeHour, sleepHours, coffeeHour });
  };

  const transition = reduced
    ? { duration: 0.01 }
    : { duration: 0.26, ease: EASE_OUT };

  const stepContent = [
    {
      key: "wake",
      question: "Jam berapa kamu bangun tadi?",
      body: (
        <div className="flex flex-col gap-3">
          {/* Pil cepat 1-ketuk dalam grid tetap (4 kolom, 0 geser) */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2 max-w-[380px]">
            {QUICK_WAKE_HOURS.map((h) => {
              const active = wakeHour === h;
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setWakeHour(h)}
                  className={`btn-press h-11 px-1 rounded-full text-[14px] sm:text-[15px] tabular cursor-pointer border transition-colors whitespace-nowrap ${
                    active
                      ? "bg-on-stage text-stage border-on-stage font-medium"
                      : "bg-stage-well text-on-stage-2 border-stage-line hover:border-on-stage-2 hover:text-on-stage"
                  }`}
                >
                  {formatHour(h)}
                </button>
              );
            })}
          </div>

          {/* Pilih langsung jam lain (tanpa perlu pencet +/- berkali-kali); fleksibel di layar 360px */}
          <div className="flex flex-wrap items-center gap-2 max-w-[380px]">
            <label
              htmlFor="onb-wake-select"
              className="text-[14px] text-on-stage-2 shrink-0"
            >
              Jam lain
            </label>
            <div className="flex items-center gap-2 flex-1 min-w-[180px]">
              <div className="relative flex-1 min-w-0">
                <select
                  id="onb-wake-select"
                  value={wakeHour}
                  onChange={(e) => setWakeHour(Number(e.target.value))}
                  className="h-11 w-full appearance-none rounded-[4px] border border-stage-line bg-stage-well pl-3 pr-8 text-[16px] sm:text-[15px] text-on-stage tabular cursor-pointer transition-colors hover:border-on-stage-2"
                >
                  {HALF_HOUR_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-stage text-on-stage">
                      {formatHour(opt)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-stage-2"
                />
              </div>
              <button
                type="button"
                aria-label="Kurangi setengah jam"
                onClick={() => setWakeHour((h) => (h - 0.5 + 24) % 24)}
                className="btn-press inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-stage-well border border-stage-line text-on-stage text-[18px] cursor-pointer shrink-0 hover:border-on-stage-2"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Tambah setengah jam"
                onClick={() => setWakeHour((h) => (h + 0.5) % 24)}
                className="btn-press inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-stage-well border border-stage-line text-on-stage text-[18px] cursor-pointer shrink-0 hover:border-on-stage-2"
              >
                +
              </button>
            </div>
          </div>
        </div>
      ),
      cta: (
        <Button variant="primary" surface="stage" onClick={next}>
          Lanjut
        </Button>
      ),
    },
    {
      key: "sleep",
      question: "Semalam tidur berapa jam?",
      body: (
        <div className="flex flex-col gap-3">
          {/* Grid tetap (3 kolom mobile / 6 kolom desktop): lebar kotak terkunci 100%, tidak pernah bergeser/pindah baris */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-w-[520px]">
            {SLEEP_OPTIONS.map((h) => {
              const active = sleepHours === h;
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSleepHours(h)}
                  className={`btn-press inline-flex items-center justify-center h-11 px-2 rounded-full text-[15px] tabular whitespace-nowrap cursor-pointer border transition-colors ${
                    active
                      ? "bg-on-stage text-stage border-on-stage font-medium"
                      : "bg-stage-well text-on-stage-2 border-stage-line hover:border-on-stage-2 hover:text-on-stage"
                  }`}
                >
                  {h} jam
                </button>
              );
            })}
          </div>
          <span className="text-[14px] text-on-stage-2">
            Perkiraan awal saja, bisa diubah kapan pun nanti.
          </span>
        </div>
      ),
      cta: (
        <div className="flex items-center gap-3">
          <Button variant="secondary" surface="stage" onClick={back}>
            Kembali
          </Button>
          <Button variant="primary" surface="stage" onClick={next}>
            Lanjut
          </Button>
        </div>
      ),
    },
    {
      key: "coffee",
      question: "Sudah ngopi hari ini?",
      body: (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-w-[520px]">
            <button
              type="button"
              aria-pressed={coffeeHour === null}
              onClick={() => setCoffeeHour(null)}
              className={`btn-press inline-flex items-center justify-center h-11 px-2 rounded-full text-[15px] whitespace-nowrap cursor-pointer border transition-colors ${
                coffeeHour === null
                  ? "bg-on-stage text-stage border-on-stage font-medium"
                  : "bg-stage-well text-on-stage-2 border-stage-line hover:border-on-stage-2 hover:text-on-stage"
              }`}
            >
              Belum
            </button>
            {[8, 10, 12, 14, 16].map((h) => {
              const active = coffeeHour === h;
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCoffeeHour(h)}
                  className={`btn-press inline-flex items-center justify-center h-11 px-2 rounded-full text-[15px] tabular whitespace-nowrap cursor-pointer border transition-colors ${
                    active
                      ? "bg-on-stage text-stage border-on-stage font-medium"
                      : "bg-stage-well text-on-stage-2 border-stage-line hover:border-on-stage-2 hover:text-on-stage"
                  }`}
                >
                  {formatHour(h)}
                </button>
              );
            })}
          </div>
          <span className="text-[14px] text-on-stage-2">
            Kalau jamnya beda, ubah penanda kopinya di baterai nanti.
          </span>
        </div>
      ),
      cta: (
        <div className="flex items-center gap-3">
          <Button variant="secondary" surface="stage" onClick={back}>
            Kembali
          </Button>
          <Button variant="primary" surface="stage" onClick={finish}>
            Lihat baterai
          </Button>
        </div>
      ),
    },
  ] as const;

  const current = stepContent[step];

  return (
    <div className="flex flex-col gap-4 min-w-0" data-onboarding="true">
      {/* Indikator: 3 bar tipis yang terisi (bukan angka) */}
      <div
        role="group"
        aria-label={`Langkah ${step + 1} dari 3`}
        className="flex items-center gap-2"
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`relative h-1 flex-1 rounded-full overflow-hidden bg-stage-line ${
              i === step ? "flex-[2]" : ""
            }`}
            aria-hidden="true"
          >
            <motion.span
              initial={false}
              animate={{ scaleX: i < step ? 1 : i === step ? 0.999 : 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.3, ease: EASE_OUT }}
              style={{ originX: 0 }}
              className="absolute inset-0 bg-on-stage"
            />
          </span>
        ))}
      </div>

      {/* Pertanyaan meluncur horizontal */}
      <div className="overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout" custom={dir}>
          <motion.div
            key={current.key}
            custom={dir}
            initial={reduced ? false : { opacity: 0, x: dir * 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: dir * -36 }}
            transition={transition}
            className="flex flex-col gap-3.5"
            aria-live="polite"
          >
            <p className="text-[18px] sm:text-[20px] font-medium leading-[1.3] text-on-stage">
              {current.question}
            </p>
            {current.body}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {current.cta}
              <button
                type="button"
                onClick={onSkip}
                className="btn-text-clean text-[14px] font-medium text-on-stage-2 hover:text-on-stage cursor-pointer"
              >
                Lewati, pakai contoh hari
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
