"use client";

import { create } from "zustand";

/**
 * Status Mode kerja (FR-49) yang dibagi antara pemicu di zona KONDISIMU (dirender dua kali:
 * desktop & mobile) dan satu-satunya `WorkModeBar` di halaman. Tidak dipersist: sesi berakhir
 * saat halaman ditutup, kamera tidak pernah dibuka dari sesi lama.
 */
interface WorkModeState {
  running: boolean;
  intervalMin: number;
  setupOpen: boolean;
  setRunning: (running: boolean) => void;
  setIntervalMin: (min: number) => void;
  setSetupOpen: (open: boolean) => void;
}

export const useWorkModeStore = create<WorkModeState>((set) => ({
  running: false,
  intervalMin: 25,
  setupOpen: false,
  setRunning: (running) => set({ running }),
  setIntervalMin: (intervalMin) => set({ intervalMin }),
  setSetupOpen: (setupOpen) => set({ setupOpen }),
}));
