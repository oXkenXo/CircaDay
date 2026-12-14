"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Load } from "@/lib/engine/engine";
import type { TaskRecord } from "@/lib/schemas/task";

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

interface TaskState {
  hydrated: boolean;
  tasks: TaskRecord[];
  /** Snapshot urutan sebelum "Atur jadwal otomatis" agar bisa dibatalkan. */
  previousScheduleSnapshot: TaskRecord[] | null;
  deferReasons: Record<string, string>;
  scheduleNote: string | null;
  setHydrated: (v: boolean) => void;
  addTask: (input: {
    log_date: string;
    title: string;
    mental_load: Load;
    scheduled_hour: number | null;
  }) => TaskRecord;
  updateTask: (
    id: string,
    patch: Partial<Pick<TaskRecord, "title" | "mental_load" | "scheduled_hour" | "is_completed" | "is_deferred">>,
  ) => void;
  toggleComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  applyScheduleResult: (
    scheduled: { id: string; hour: number; reason: string }[],
    deferred: { id: string; reason: string }[],
    note?: string,
  ) => void;
  undoSchedule: () => void;
  replaceTasksForDate: (date: string, newTasks: TaskRecord[]) => void;
  replaceAllTasks: (tasks: TaskRecord[]) => void;
  resetAllTasks: () => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      hydrated: false,
      tasks: [],
      previousScheduleSnapshot: null,
      deferReasons: {},
      scheduleNote: null,
      setHydrated: (hydrated) => set({ hydrated }),

      addTask: (input) => {
        const task: TaskRecord = {
          id: generateUuid(),
          log_date: input.log_date,
          title: input.title.trim(),
          mental_load: input.mental_load,
          scheduled_hour: input.scheduled_hour,
          is_completed: false,
          is_deferred: false,
          updated_at: new Date().toISOString(),
        };
        set((state) => ({ tasks: [...state.tasks, task] }));
        return task;
      },

      updateTask: (id, patch) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? { ...t, ...patch, updated_at: new Date().toISOString() }
              : t,
          ),
        })),

      toggleComplete: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  is_completed: !t.is_completed,
                  updated_at: new Date().toISOString(),
                }
              : t,
          ),
        })),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        })),

      applyScheduleResult: (scheduled, deferred, note) =>
        set((state) => {
          const snapshot = state.tasks.map((t) => ({ ...t }));
          const schedMap = new Map(scheduled.map((s) => [s.id, s]));
          const deferMap = new Map(deferred.map((d) => [d.id, d.reason]));
          const now = new Date().toISOString();

          const updated = state.tasks.map((t) => {
            const s = schedMap.get(t.id);
            if (s) {
              return {
                ...t,
                scheduled_hour: s.hour,
                is_deferred: false,
                updated_at: now,
              };
            }
            if (deferMap.has(t.id)) {
              return {
                ...t,
                scheduled_hour: null,
                is_deferred: true,
                updated_at: now,
              };
            }
            return t;
          });

          return {
            tasks: updated,
            previousScheduleSnapshot: snapshot,
            deferReasons: Object.fromEntries(deferMap.entries()),
            scheduleNote: note ?? null,
          };
        }),

      undoSchedule: () =>
        set((state) => {
          if (!state.previousScheduleSnapshot) return state;
          return {
            tasks: state.previousScheduleSnapshot,
            previousScheduleSnapshot: null,
            deferReasons: {},
            scheduleNote: null,
          };
        }),

      replaceTasksForDate: (date, newTasks) =>
        set((state) => ({
          tasks: [...state.tasks.filter((t) => t.log_date !== date), ...newTasks],
          previousScheduleSnapshot: null,
          deferReasons: {},
          scheduleNote: null,
        })),

      replaceAllTasks: (tasks) =>
        set({
          tasks,
          previousScheduleSnapshot: null,
          deferReasons: {},
          scheduleNote: null,
        }),

      resetAllTasks: () =>
        set({
          tasks: [],
          previousScheduleSnapshot: null,
          deferReasons: {},
          scheduleNote: null,
        }),
    }),
    {
      name: "circaday:v1:tasks",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ tasks: state.tasks }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
