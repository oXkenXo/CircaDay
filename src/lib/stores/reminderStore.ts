"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type ReminderKindId =
  | "coffee"
  | "critical"
  | "screenOff"
  | "breakfast"
  | "lunch"
  | "dinner"
  | "taskStart"
  | "nap";

export const ALL_REMINDER_IDS: readonly ReminderKindId[] = [
  "coffee",
  "critical",
  "screenOff",
  "breakfast",
  "lunch",
  "dinner",
  "taskStart",
  "nap",
] as const;

export const DEFAULT_REMINDERS: Record<ReminderKindId, boolean> = {
  coffee: false,
  critical: false,
  screenOff: false,
  breakfast: false,
  lunch: false,
  dinner: false,
  taskStart: false,
  nap: false,
};

export const DEFAULT_BREAKFAST_HOUR = 7;
export const DEFAULT_LUNCH_HOUR = 12;
export const DEFAULT_DINNER_HOUR = 19;

function validHourOr(value: unknown, fallback: number): number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value < 24
    ? value
    : fallback;
}

interface ReminderState {
  /** Sakelar per jenis pengingat (satu store untuk /hari-ini & /settings, FR-36). */
  reminders: Record<ReminderKindId, boolean>;
  /** Jam sarapan yang diatur pengguna (jam desimal, bawaan 07.00). */
  breakfastHour: number;
  /** Jam makan siang yang diatur pengguna (jam desimal, bawaan 12.00). */
  lunchHour: number;
  /** Jam makan malam yang diatur pengguna (jam desimal, bawaan 19.00). */
  dinnerHour: number;
  setReminder: (id: ReminderKindId, on: boolean) => void;
  setBreakfastHour: (hour: number) => void;
  setLunchHour: (hour: number) => void;
  setDinnerHour: (hour: number) => void;
}

/**
 * Store pengingat lokal (FR-36, P1): satu sumber untuk baris "Ingatkan aku" di
 * /hari-ini dan panel Pengingat di /settings. Tidak ada server push.
 */
export const useReminderStore = create<ReminderState>()(
  persist(
    (set) => ({
      reminders: { ...DEFAULT_REMINDERS },
      breakfastHour: DEFAULT_BREAKFAST_HOUR,
      lunchHour: DEFAULT_LUNCH_HOUR,
      dinnerHour: DEFAULT_DINNER_HOUR,
      setReminder: (id, on) =>
        set((state) => ({
          reminders: { ...state.reminders, [id]: on },
        })),
      setBreakfastHour: (hour) =>
        set({ breakfastHour: ((hour % 24) + 24) % 24 }),
      setLunchHour: (hour) =>
        set({ lunchHour: ((hour % 24) + 24) % 24 }),
      setDinnerHour: (hour) =>
        set({ dinnerHour: ((hour % 24) + 24) % 24 }),
    }),
    {
      name: "circaday:v1:reminders",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        reminders: state.reminders,
        breakfastHour: state.breakfastHour,
        lunchHour: state.lunchHour,
        dinnerHour: state.dinnerHour,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<ReminderState> | undefined;
        return {
          ...current,
          ...p,
          reminders: {
            ...DEFAULT_REMINDERS,
            ...(p?.reminders ?? {}),
          },
          breakfastHour: validHourOr(p?.breakfastHour, DEFAULT_BREAKFAST_HOUR),
          lunchHour: validHourOr(p?.lunchHour, DEFAULT_LUNCH_HOUR),
          dinnerHour: validHourOr(p?.dinnerHour, DEFAULT_DINNER_HOUR),
        };
      },
    },
  ),
);
