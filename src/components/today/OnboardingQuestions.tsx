"use client";

import { Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EASE_OUT } from "@/lib/motion";
import { formatHour } from "@/lib/format";

export interface OnboardingAnswers {
  /** Jam bangun (desimal, kelipatan 0,5). */
  wakeHour: number;
  /** Durasi tidur semalam (jam, 3–10). */
  sleepHours: number;
  /** null = belum ngopi; angka = jam kopi terakhir. */
  coffeeHour: number | null;
}

const SLEEP_OPTIONS = [4, 5, 6, 7, 8, 9] as const;

function roundDownHalf(value: number): number {
  return Math.floor(value * 2) / 2;
}

/**
 * Panel onboarding 30 detik di DALAM panggung (bukan modal) — FR-46.
 * Tiga pertanyaan muncul satu per satu, meluncur horizontal (AnimatePresence).
 * Indikator = 3 bar tipis yang terisi (bukan "1/3").
 * Setiap jawaban dipanggil ke onAnswer agar sel baterai langsung terisi di TodayClient.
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

  // Jawaban sementara (bawaan masuk akal: bangun = jam sekarang dibulatkan ke bawah ke 0,5)
  const [wakeHour, setWakeHour] = useState(() =>
    roundDownHalf(new Date().getHours() + new Date().getMinutes() / 60),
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
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Kurangi setengah jam"
            onClick={() => setWakeHour((h) => (h - 0.5 + 24) % 24)}
            className="btn-press inline-flex items-center justify-center w-11 h-11 rounded-full bg-stage-well border border-stage-line text-on-stage text-[20px] cursor-pointer shrink-0"
          >
            −
          </button>
          <span className="text-med-num text-on-stage tabular min-w-[120px] text-center">
            {formatHour(wakeHour)}
          </span>
          <button
            type="button"
            aria-label="Tambah setengah jam"
            onClick={() => setWakeHour((h) => (h + 0.5) % 24)}
            className="btn-press inline-flex items-center justify-center w-11 h-11 rounded-full bg-stage-well border border-stage-line text-on-stage text-[20px] cursor-pointer shrink-0"
          >
            +
          </button>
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
          <div className="flex flex-wrap gap-2">
            {SLEEP_OPTIONS.map((h) => {
              const active = sleepHours === h;
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSleepHours(h)}
                  className={`relative inline-flex items-center justify-center h-11 px-4 rounded-full text-[15px] cursor-pointer border transition-colors ${
                    active
                      ? "bg-on-stage text-stage border-on-stage font-medium"
                      : "bg-stage-well text-on-stage-2 border-stage-line hover:border-on-stage-2"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="onb-sleep-pill"
                      transition={reduced ? { duration: 0.01 } : undefined}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-on-stage"
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {active ? (
                      <Check
                        size={15}
                        strokeWidth={2}
                        absoluteStrokeWidth
                        aria-hidden="true"
                      />
                    ) : null}
                    {h} jam
                  </span>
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={coffeeHour === null}
              onClick={() => setCoffeeHour(null)}
              className={`inline-flex items-center justify-center h-11 px-4 rounded-full text-[15px] cursor-pointer border transition-colors ${
                coffeeHour === null
                  ? "bg-on-stage text-stage border-on-stage font-medium"
                  : "bg-stage-well text-on-stage-2 border-stage-line hover:border-on-stage-2"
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
                  className={`inline-flex items-center justify-center h-11 px-4 rounded-full text-[15px] cursor-pointer border transition-colors ${
                    active
                      ? "bg-on-stage text-stage border-on-stage font-medium"
                      : "bg-stage-well text-on-stage-2 border-stage-line hover:border-on-stage-2"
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
            <p className="text-[19px] sm:text-[21px] font-medium leading-[1.3] text-on-stage">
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
