"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface TourState {
  /** Tur Betra sudah pernah selesai/dilewati di perangkat ini. */
  seen: boolean;
  /** Akun baru: tur otomatis menunggu sampai onboarding selesai (hanya untuk pendaftar). */
  pending: boolean;
  /** Tur sedang berjalan (tidak dipersist: refresh = tur tidak lanjut). */
  active: boolean;
  markNewUser: () => void;
  start: () => void;
  finish: () => void;
}

/** Status tur Betra: otomatis hanya untuk pendaftar baru (sekali); siapa pun bisa mengulang dari Pengaturan. */
export const useTourStore = create<TourState>()(
  persist(
    (set) => ({
      seen: false,
      pending: false,
      active: false,
      markNewUser: () => set({ pending: true, seen: false }),
      start: () => set({ active: true }),
      finish: () => set({ active: false, seen: true, pending: false }),
    }),
    {
      name: "circaday:v1:tour",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ seen: state.seen, pending: state.pending }),
    },
  ),
);
