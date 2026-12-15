"use client";

import { useMemo } from "react";
import {
  type OnboardingAnswers,
} from "@/components/today/OnboardingQuestions";
import { simulate } from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";
import { ZONE_LABEL } from "@/lib/format";
import { zoneOf } from "@/lib/engine/engine";

/**
 * Pratinjau baterai onboarding (FR-46): 24 sel kosong bergaris putus-putus yang
 * menyala dari jawaban sementara pengguna (jam bangun, tidur, kopi). Tidak
 * menampilkan angka sebelum onboarding selesai (uji penyamaran README FR-46).
 */
export function OnboardingPreviewBattery({
  answers,
}: {
  answers: OnboardingAnswers | null;
}) {
  const preview = useMemo(() => {
    if (!answers) return null;
    const sleepHours = Math.min(10, Math.max(3, answers.sleepHours));
    return simulate({
      wakeHour: answers.wakeHour,
      bedTime: (answers.wakeHour + 17.5) % 24,
      sleepHours,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      mentalState: "biasa",
      screenHours: 6,
      screenIntensity: "sedang",
      screenOffTime: (answers.wakeHour + 17) % 24,
      caffeine:
        answers.coffeeHour !== null
          ? [{ time: answers.coffeeHour, mg: 95 }]
          : [],
      tasks: [],
      recovery: [],
      noise: null,
      fatigue: null,
    });
  }, [answers]);

  const wakeClock = answers?.wakeHour ?? 6;
  const bedZone = preview ? zoneOf(preview.energyAtBed) : null;
  const cells = preview?.rows ?? (new Array(24).fill(null) as null[]);

  return (
    <div className="flex flex-col gap-2" data-onboarding-preview="true">
      <div
        aria-hidden="true"
        className="flex items-center w-full"
      >
        <div className="flex-1 h-[72px] md:h-[96px] rounded-[18px] bg-stage-well border-2 border-dashed border-stage-line p-[6px] flex gap-[2px] sm:gap-1">
          {cells.map((row, idx) => {
              if (!row) {
                return (
                  <span
                    key={idx}
                    className="flex-1 h-full rounded-[6px] border border-dashed border-stage-line/70"
                  />
                );
              }
              const cls =
                row.phase === "sleep"
                  ? "cell-sleep-hatch opacity-60"
                  : row.zone === "Puncak"
                    ? "bg-stage-segar cell-sheen"
                    : row.zone === "Stabil"
                      ? "bg-stage-cukup cell-sheen"
                      : row.zone === "Rendah"
                        ? "bg-stage-lelah cell-sheen"
                        : "bg-accent cell-sheen";
              return (
                <span
                  key={idx}
                  className={`relative overflow-hidden flex-1 h-full rounded-[6px] transition-colors duration-200 ${cls}`}
                />
              );
            },
          )}
        </div>
        <span className="w-2.5 h-9 rounded-r-[6px] bg-stage-line shrink-0" />
      </div>
      <div
        aria-hidden="true"
        className="flex items-center justify-between pr-3 text-[14px] text-on-stage-2/80 tabular"
      >
        <span>{formatHour(wakeClock)}</span>
        <span>{formatHour((wakeClock + 12) % 24)}</span>
        <span>{formatHour((wakeClock + 17.5) % 24)}</span>
      </div>
      <span className="sr-only">
        {preview
          ? `Pratinjau baterai dari jawabanmu. Zona saat tidur ${bedZone ? ZONE_LABEL[bedZone] : ""}.`
          : "Baterai masih kosong sampai kamu menjawab pertanyaannya."}
      </span>
    </div>
  );
}
