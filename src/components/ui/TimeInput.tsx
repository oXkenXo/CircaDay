"use client";

import { ChevronDown } from "lucide-react";
import { formatHour, QUARTER_HOUR_OPTIONS } from "@/lib/format";

interface TimeInputProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  error?: string;
  stepHours?: 0.25 | 1;
}

/**
 * Pemilih jam kelipatan 15 menit (atau 1 jam), tampilan “16.00”, nilai jam desimal (FRONTEND.md 9.3).
 */
export function TimeInput({
  id,
  label,
  value,
  onChange,
  error,
  stepHours = 0.25,
}: TimeInputProps) {
  const options =
    stepHours === 1
      ? Array.from({ length: 24 }, (_, i) => i)
      : QUARTER_HOUR_OPTIONS;

  // Bulatkan nilai terdekat ke step agar selalu cocok dengan <option>
  const snapped = Math.round(value / stepHours) * stepHours;
  const normalized = ((snapped % 24) + 24) % 24;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[15px] font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={normalized}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-invalid={error ? true : undefined}
          className="h-12 w-full appearance-none rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[16px] sm:text-[15px] text-ink tabular cursor-pointer transition-colors hover:border-ink-2"
        >
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {formatHour(opt)}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          absoluteStrokeWidth
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
        />
      </div>
      {error ? (
        <p className="text-[14px] text-accent-text" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
