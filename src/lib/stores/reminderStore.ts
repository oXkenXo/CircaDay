"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type ReminderKindId = "coffee" | "critical" | "screenOff";

interface ReminderState {
  /** Sakelar per jenis pengingat (satu store untuk /hari-ini & /settings, FR-36). */
  reminders: Record<ReminderKindId, boolean>;
  setReminder: (id: ReminderKindId, on: boolean) => void;
}

/**
 * Store pengingat lokal (FR-36, P1): satu sumber untuk baris "Ingatkan aku" di
 * /hari-ini dan panel Pengingat di /settings. Tidak ada server push.
 */
export const useReminderStore = create<ReminderState>()(
  persist(
    (set) => ({
      reminders: { coffee: false, critical: false, screenOff: false },
      setReminder: (id, on) =>
        set((state) => ({
          reminders: { ...state.reminders, [id]: on },
        })),
    }),
    {
      name: "circaday:v1:reminders",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ reminders: state.reminders }),
    },
  ),
);
