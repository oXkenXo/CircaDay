"use client";

import { motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Slider } from "@/components/ui/Slider";
import type { WhatIf } from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";

interface WhatIfPanelProps {
  hasCaffeine: boolean;
  originalLastCaffeine: number | null;
  originalScreenOff: number;
  sliders: WhatIf;
  onChange: (patch: Partial<WhatIf>) => void;
  onReset: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

/**
 * Panel “Gimana kalau” di dalam pita hero (FR-22, FRONTEND.md 8.1).
 * 3 slider: kopi terakhir (ujung kiri = Tanpa kopi), tidur siang (0–30 mnt), HP off.
 */
export function WhatIfPanel({
  hasCaffeine,
  originalLastCaffeine,
  originalScreenOff,
  sliders,
  onChange,
  onReset,
  onDragStart,
  onDragEnd,
}: WhatIfPanelProps) {
  // Kopi slider: 5.75 = "Tanpa kopi", 6.00..22.00 = jam minum
  const cafSliderVal =
    sliders.lastCaffeineTime === null
      ? 5.75
      : sliders.lastCaffeineTime !== undefined
        ? Math.max(6, Math.min(22, sliders.lastCaffeineTime))
        : Math.max(6, Math.min(22, originalLastCaffeine ?? 14));

  const napVal = sliders.napMinutes ?? 0;

  // HP off slider: 18.00..23.75
  const screenOffVal =
    sliders.screenOffTime !== undefined
      ? Math.max(18, Math.min(23.75, sliders.screenOffTime))
      : Math.max(18, Math.min(23.75, originalScreenOff));

  const cafLabel =
    !hasCaffeine
      ? "Belum ada kopi"
      : cafSliderVal < 6
        ? "Tanpa kopi"
        : formatHour(cafSliderVal);

  const summaryParts: string[] = [];
  if (hasCaffeine) {
    summaryParts.push(
      cafSliderVal < 6 ? "tanpa kopi terakhir" : `kopi jam ${formatHour(cafSliderVal)}`,
    );
  }
  if (napVal > 0) summaryParts.push(`tidur siang ${napVal} menit`);
  summaryParts.push(`HP off ${formatHour(screenOffVal)}`);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.24, ease: [0.645, 0.045, 0.355, 1] }}
      className="mt-5 pt-5 border-t border-border flex flex-col gap-4"
    >
      <p className="text-[16px] font-medium text-ink">Gimana kalau…</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Slider
          id="wi-caffeine"
          label="Kopi terakhir jam"
          valueText={cafLabel}
          value={cafSliderVal}
          min={5.75}
          max={22}
          step={0.25}
          disabled={!hasCaffeine}
          minLabel="Tanpa kopi"
          maxLabel="22.00"
          helperText={!hasCaffeine ? "Belum ada kopi hari ini" : undefined}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onChange={(v) =>
            onChange({ lastCaffeineTime: v < 6 ? null : v })
          }
        />

        <Slider
          id="wi-nap"
          label="Tidur siang"
          valueText={napVal === 0 ? "Tidak ada" : `${napVal} menit`}
          value={napVal}
          min={0}
          max={30}
          step={5}
          minLabel="0 menit"
          maxLabel="30 menit"
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onChange={(v) => onChange({ napMinutes: v })}
        />

        <Slider
          id="wi-screenoff"
          label="HP off jam"
          valueText={formatHour(screenOffVal)}
          value={screenOffVal}
          min={18}
          max={23.75}
          step={0.25}
          minLabel="18.00"
          maxLabel="23.45"
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onChange={(v) => onChange({ screenOffTime: v })}
        />
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-3 text-[14px] text-ink-2">
        <p>Menampilkan: {summaryParts.join(", ")}.</p>
        <Button variant="text" onClick={onReset} className="text-[14px]">
          Kembalikan
        </Button>
      </div>
    </motion.div>
  );
}
