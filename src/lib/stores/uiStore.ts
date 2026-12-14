"use client";

import { create } from "zustand";
import type { WhatIf } from "@/lib/engine/engine";

interface UiState {
  whatIfActive: boolean;
  whatIfSliders: WhatIf;
  isDraggingSlider: boolean;
  selectedCellIndex: number | null;
  checkinOpen: boolean;
  detailOpen: boolean;
  scanOpen: boolean;
  noiseOpen: boolean;
  demoConfirmOpen: boolean;
  toggleWhatIf: (initial?: WhatIf) => void;
  openWhatIfWith: (sliders: WhatIf) => void;
  setWhatIfSliders: (patch: Partial<WhatIf>) => void;
  resetWhatIfSliders: (baseline: WhatIf) => void;
  setDraggingSlider: (dragging: boolean) => void;
  setSelectedCellIndex: (index: number | null) => void;
  setCheckinOpen: (open: boolean) => void;
  setDetailOpen: (open: boolean) => void;
  setScanOpen: (open: boolean) => void;
  setNoiseOpen: (open: boolean) => void;
  setDemoConfirmOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  whatIfActive: false,
  whatIfSliders: {},
  isDraggingSlider: false,
  selectedCellIndex: null,
  checkinOpen: false,
  detailOpen: false,
  scanOpen: false,
  noiseOpen: false,
  demoConfirmOpen: false,

  toggleWhatIf: (initial) =>
    set((state) => ({
      whatIfActive: !state.whatIfActive,
      whatIfSliders: !state.whatIfActive ? (initial ?? {}) : {},
    })),

  openWhatIfWith: (sliders) =>
    set({
      whatIfActive: true,
      whatIfSliders: sliders,
    }),

  setWhatIfSliders: (patch) =>
    set((state) => ({
      whatIfSliders: { ...state.whatIfSliders, ...patch },
    })),

  resetWhatIfSliders: (baseline) => set({ whatIfSliders: baseline }),
  setDraggingSlider: (isDraggingSlider) => set({ isDraggingSlider }),
  setSelectedCellIndex: (selectedCellIndex) => set({ selectedCellIndex }),
  setCheckinOpen: (checkinOpen) => set({ checkinOpen }),
  setDetailOpen: (detailOpen) => set({ detailOpen }),
  setScanOpen: (scanOpen) => set({ scanOpen }),
  setNoiseOpen: (noiseOpen) => set({ noiseOpen }),
  setDemoConfirmOpen: (demoConfirmOpen) => set({ demoConfirmOpen }),
}));
