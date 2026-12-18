"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface TourState {
  /** Tur Betra sudah pernah selesai/dilewati di perangkat ini. */
  seen: boolean;
  /** Pengguna baru (tamu maupun pendaftar akun): tur otomatis menunggu sampai onboarding selesai. */
  pending: boolean;
  /** Tur sedang berjalan (tidak dipersist: refresh = tur tidak lanjut). */
  active: boolean;
  /** Status rehidrasi persist dari localStorage agar tidak salah baca seen=false sebelum hidrasi. */
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  markNewUser: () => void;
  start: () => void;
  finish: () => void;
  reset: () => void;
}

/** Status tur Betra: otomatis 1× untuk pengguna baru (tamu & pendaftar); siapa pun bisa mengulang kapan saja. */
export const useTourStore = create<TourState>()(
  persist(
    (set) => ({
      seen: false,
      pending: false,
      active: false,
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      markNewUser: () => set({ pending: true, seen: false }),
      start: () => set({ active: true }),
      finish: () => set({ active: false, seen: true, pending: false }),
      reset: () => set({ seen: false, pending: false, active: false }),
    }),
    {
      name: "circaday:v1:tour",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ seen: state.seen, pending: state.pending }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
