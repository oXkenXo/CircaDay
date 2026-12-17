"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { NoiseCategory } from "@/lib/engine/engine";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";

export function createDefaultDailyLog(date = "2026-12-14"): DailyLogRecord {
  return {
    log_date: date,
    wake_hour: 6,
    sleep_hours: 7,
    screen_hours: 6,
    screen_intensity: "sedang",
    target_bedtime: 23,
    screen_off_time: 22,
    mental_state: "biasa",
    caffeine_entries: [],
    recovery_entries: [],
    fatigue_score: null,
    fatigue_time: null,
    noise_category: null,
    noise_time: null,
    recovery_count: 0,
    avg_energy: null,
    sleep_readiness: null,
    journal_text: null,
    ai_insight: null,
    updated_at: `${date}T00:00:00.000Z`,
  };
}

function syncScreenOffCache(screenOffTime: number) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("circaday:v1:screenOff", String(screenOffTime));
  } catch {
    // Abaikan
  }
}

interface DayState {
  hydrated: boolean;
  hasSavedFirstCheckin: boolean;
  logs: Record<string, DailyLogRecord>;
  setHydrated: (v: boolean) => void;
  upsertLog: (log: DailyLogRecord, markCheckinSaved?: boolean) => void;
  patchLog: (
    date: string,
    patch: Partial<DailyLogRecord>,
    markCheckinSaved?: boolean,
  ) => void;
  addCaffeine: (
    date: string,
    entry: { time: number; mg: number; name?: string },
  ) => void;
  removeCaffeine: (date: string, index: number) => void;
  addRecovery: (
    date: string,
    entry: {
      time: number;
      boost: number;
      protocol_id?: string;
      verified?: boolean;
      kind?: "session" | "nap" | "walk";
      minutes?: number;
    },
  ) => void;
  setFatigue: (date: string, score: number, time: number) => void;
  setNoise: (date: string, category: NoiseCategory, time: number) => void;
  setJournal: (date: string, text: string) => void;
  setAiInsight: (date: string, insight: Record<string, unknown> | null) => void;
  replaceAllLogs: (logs: Record<string, DailyLogRecord>, markSaved?: boolean) => void;
  clearDateLog: (date: string) => void;
  resetAllLogs: () => void;
}

export const useDayStore = create<DayState>()(
  persist(
    (set) => ({
      hydrated: false,
      hasSavedFirstCheckin: false,
      logs: {},
      setHydrated: (hydrated) => set({ hydrated }),

      upsertLog: (log, markCheckinSaved = false) =>
        set((state) => {
          const stamped: DailyLogRecord = {
            ...log,
            updated_at: new Date().toISOString(),
          };
          syncScreenOffCache(stamped.screen_off_time);
          return {
            logs: { ...state.logs, [stamped.log_date]: stamped },
            hasSavedFirstCheckin: markCheckinSaved ? true : state.hasSavedFirstCheckin,
          };
        }),

      patchLog: (date, patch, markCheckinSaved = false) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const next: DailyLogRecord = {
            ...base,
            ...patch,
            log_date: date,
            updated_at: new Date().toISOString(),
          };
          syncScreenOffCache(next.screen_off_time);
          return {
            logs: { ...state.logs, [date]: next },
            hasSavedFirstCheckin: markCheckinSaved ? true : state.hasSavedFirstCheckin,
          };
        }),

      addCaffeine: (date, entry) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const next: DailyLogRecord = {
            ...base,
            caffeine_entries: [...base.caffeine_entries, entry],
            updated_at: new Date().toISOString(),
          };
          return {
            logs: { ...state.logs, [date]: next },
            hasSavedFirstCheckin: true,
          };
        }),

      removeCaffeine: (date, index) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const nextEntries = base.caffeine_entries.filter((_, i) => i !== index);
          const next: DailyLogRecord = {
            ...base,
            caffeine_entries: nextEntries,
            updated_at: new Date().toISOString(),
          };
          return { logs: { ...state.logs, [date]: next } };
        }),

      addRecovery: (date, entry) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const normalized = {
            ...entry,
            verified: entry.verified ?? true,
            kind: entry.kind ?? ("session" as const),
          };
          const nextEntries = [...base.recovery_entries, normalized];
          const next: DailyLogRecord = {
            ...base,
            recovery_entries: nextEntries,
            recovery_count: nextEntries.length,
            updated_at: new Date().toISOString(),
          };
          return {
            logs: { ...state.logs, [date]: next },
            hasSavedFirstCheckin: true,
          };
        }),

      setFatigue: (date, score, time) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const clamped = Math.max(0, Math.min(100, Math.round(score)));
          let nextScore = clamped;
          if (base.fatigue_score !== null && base.fatigue_time !== null) {
            const diffHours = (((time - base.fatigue_time) % 24) + 24) % 24;
            const diffMinutes = Math.min(diffHours, 24 - diffHours) * 60;
            if (diffMinutes <= 30) {
              nextScore = Math.round((base.fatigue_score + clamped) / 2);
            }
          }
          const next: DailyLogRecord = {
            ...base,
            fatigue_score: nextScore,
            fatigue_time: time,
            updated_at: new Date().toISOString(),
          };
          return {
            logs: { ...state.logs, [date]: next },
            hasSavedFirstCheckin: true,
          };
        }),

      setNoise: (date, category, time) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const next: DailyLogRecord = {
            ...base,
            noise_category: category,
            noise_time: time,
            updated_at: new Date().toISOString(),
          };
          return {
            logs: { ...state.logs, [date]: next },
            hasSavedFirstCheckin: true,
          };
        }),

      setJournal: (date, text) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const next: DailyLogRecord = {
            ...base,
            journal_text: text.slice(0, 280),
            updated_at: new Date().toISOString(),
          };
          return { logs: { ...state.logs, [date]: next } };
        }),

      setAiInsight: (date, insight) =>
        set((state) => {
          const base = state.logs[date] ?? createDefaultDailyLog(date);
          const next: DailyLogRecord = {
            ...base,
            ai_insight: insight,
            updated_at: new Date().toISOString(),
          };
          return { logs: { ...state.logs, [date]: next } };
        }),

      replaceAllLogs: (logs, markSaved = true) =>
        set({ logs, hasSavedFirstCheckin: markSaved }),

      clearDateLog: (date) =>
        set((state) => {
          const rest = { ...state.logs };
          delete rest[date];
          const remainingCount = Object.keys(rest).length;
          return {
            logs: rest,
            hasSavedFirstCheckin:
              remainingCount > 0 ? state.hasSavedFirstCheckin : false,
          };
        }),

      resetAllLogs: () => set({ logs: {}, hasSavedFirstCheckin: false }),
    }),
    {
      name: "circaday:v1:days",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        logs: state.logs,
        hasSavedFirstCheckin: state.hasSavedFirstCheckin,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
