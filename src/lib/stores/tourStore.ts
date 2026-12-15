"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface TourState {
  /** Tur Betra sudah pernah selesai/dilewati di perangkat ini. */
  seen: boolean;
  /** Tur sedang berjalan (tidak dipersist: refresh = tur tidak lanjut). */
  active: boolean;
  start: () => void;
  finish: () => void;
}

/** Status tur Betra: tampil sekali otomatis, bisa diulang dari Pengaturan. */
export const useTourStore = create<TourState>()(
  persist(
    (set) => ({
      seen: false,
      active: false,
      start: () => set({ active: true }),
      finish: () => set({ active: false, seen: true }),
    }),
    {
      name: "circaday:v1:tour",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ seen: state.seen }),
    },
  ),
);
