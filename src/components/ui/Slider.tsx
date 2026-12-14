"use client";

import * as RadixSlider from "@radix-ui/react-slider";

interface SliderProps {
  id: string;
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  hideHeader?: boolean;
  helperText?: string;
  minLabel?: string;
  maxLabel?: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

/**
 * Slider berbasis Radix (DESIGN.md 8 & FRONTEND.md 15):
 * track 4px border, isi ink, thumb 22px putih bergaris 2px ink, nilai kanan atas.
 */
export function Slider({
  id,
  label,
  valueText,
  value,
  min,
  max,
  step,
  disabled = false,
  hideHeader = false,
  helperText,
  minLabel,
  maxLabel,
  onChange,
  onCommit,
  onDragStart,
  onDragEnd,
}: SliderProps) {
  return (
    <div className="flex flex-col gap-2">
      {!hideHeader ? (
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={id} className="text-[15px] font-medium text-ink">
            {label}
          </label>
          <span className="text-[15px] font-medium text-ink tabular">
            {valueText}
          </span>
        </div>
      ) : null}

      <RadixSlider.Root
        id={id}
        value={[value]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onPointerDown={onDragStart}
        onValueChange={(vals) => {
          if (typeof vals[0] === "number") onChange(vals[0]);
        }}
        onValueCommit={(vals) => {
          onDragEnd?.();
          if (typeof vals[0] === "number") onCommit?.(vals[0]);
        }}
        className="relative flex h-11 w-full touch-none select-none items-center disabled:opacity-50"
      >
        <RadixSlider.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-border">
          <RadixSlider.Range className="absolute h-full bg-ink" />
        </RadixSlider.Track>
        <RadixSlider.Thumb
          aria-label={label}
          aria-valuetext={valueText}
          className="block h-6 w-6 rounded-full bg-surface border-2 border-ink cursor-grab active:cursor-grabbing transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)] hover:scale-110 active:scale-[1.15] disabled:cursor-not-allowed"
        />
      </RadixSlider.Root>

      {minLabel || maxLabel ? (
        <div className="flex items-center justify-between text-[14px] text-ink-2 -mt-2">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      ) : null}

      {helperText ? (
        <p className="text-[14px] text-ink-2 -mt-1">{helperText}</p>
      ) : null}
    </div>
  );
}
