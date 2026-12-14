"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CaffeineSensitivity, Chronotype } from "@/lib/engine/engine";

export type ThemePreference = "light" | "dark" | "auto";

export interface ThemeTransitionOptions {
  /** Titik asal gelombang transisi (otomatis diambil dari tombol aktif bila kosong) */
  origin?: { x: number; y: number };
  /** Callback sinkron (mis. flushSync state React) agar tombol & tema berganti dalam 1 frame */
  onCommit?: () => void;
}

export function applyThemeToDocument(
  theme: ThemePreference,
  screenOffHour = 22,
  options?: ThemeTransitionOptions,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("circaday:v1:theme", theme);
  } catch {
    // Abaikan
  }

  let resolved: "light" | "dark" = "light";
  if (theme === "dark") {
    resolved = "dark";
  } else if (theme === "auto") {
    const now = new Date();
    const currentDecimal = now.getHours() + now.getMinutes() / 60;
    resolved = currentDecimal >= screenOffHour || currentDecimal < 5 ? "dark" : "light";
  }

  const root = document.documentElement;
  const prevTheme = root.dataset.theme || "light";
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const commit = () => {
    options?.onCommit?.();
    root.dataset.theme = resolved;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const bgToken = getComputedStyle(root)
        .getPropertyValue("--bg")
        .trim();
      if (bgToken) metaTheme.setAttribute("content", bgToken);
    }
  };

  // GPU Radial Clip-Path View Transition: sapuan mulus 520ms dari tombol aktif di kompositor GPU (60/120fps, 0 lag)
  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready?: Promise<void>;
      finished?: Promise<void>;
    };
  };
  if (
    prevTheme &&
    prevTheme !== resolved &&
    !reduceMotion &&
    typeof docWithVT.startViewTransition === "function"
  ) {
    let x = options?.origin?.x;
    let y = options?.origin?.y;
    if (x === undefined || y === undefined) {
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLElement && activeEl !== document.body) {
        const rect = activeEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          x = rect.left + rect.width / 2;
          y = rect.top + rect.height / 2;
        }
      }
    }
    const cx = x ?? window.innerWidth * 0.85;
    const cy = y ?? 80;
    const endRadius = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy),
    );

    try {
      // Tandai transisi tema agar CSS ViewTransition rute tidak bentrok dengan sapuan radial (G1 & G7)
      root.dataset.vtTheme = "1";
      const vt = docWithVT.startViewTransition(commit);
      vt?.ready
        ?.then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`,
                `circle(${endRadius.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`,
              ],
            },
            {
              duration: 520,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          // Abaikan bila transisi dibatalkan oleh klik cepat berikutnya
        });
      vt?.finished
        ?.finally(() => {
          delete root.dataset.vtTheme;
        })
        .catch(() => {
          delete root.dataset.vtTheme;
        });
      return;
    } catch {
      delete root.dataset.vtTheme;
      // Fallback langsung bila transisi sebelumnya masih aktif
    }
  }

  commit();
}

interface ProfileState {
  displayName: string;
  chronotype: Chronotype;
  caffeineSensitivity: CaffeineSensitivity;
  targetSleepHours: number;
  includeJournalInAi: boolean;
  theme: ThemePreference;
  remindersEnabled: boolean;
  updateProfile: (
    patch: Partial<
      Pick<
        ProfileState,
        | "displayName"
        | "chronotype"
        | "caffeineSensitivity"
        | "targetSleepHours"
        | "includeJournalInAi"
        | "theme"
        | "remindersEnabled"
      >
    >,
    options?: ThemeTransitionOptions,
  ) => void;
  resetProfile: () => void;
}

const INITIAL_PROFILE = {
  displayName: "",
  chronotype: "normal" as Chronotype,
  caffeineSensitivity: "normal" as CaffeineSensitivity,
  targetSleepHours: 8,
  includeJournalInAi: false, // Bawaan nonaktif (PRD 3.2)
  theme: "light" as ThemePreference,
  remindersEnabled: false,
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      ...INITIAL_PROFILE,
      updateProfile: (patch, options) =>
        set((state) => {
          const next = { ...state, ...patch };
          if (patch.theme !== undefined) {
            const rawOff =
              typeof window !== "undefined"
                ? Number(window.localStorage.getItem("circaday:v1:screenOff") ?? "22")
                : 22;
            applyThemeToDocument(
              patch.theme,
              Number.isFinite(rawOff) ? rawOff : 22,
              options,
            );
          }
          return next;
        }),
      resetProfile: () => {
        applyThemeToDocument("light");
        set({ ...INITIAL_PROFILE });
      },
    }),
    {
      name: "circaday:v1:profile",
      storage: createJSONStorage(() => localStorage),
      // E3c: setelah hydrasi, selaraskan tampilan dengan tema tersimpan agar
      // switch dan tampilan tidak saling melawan (bug siang↔malam).
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const rawOff = Number(
          window.localStorage.getItem("circaday:v1:screenOff") ?? "22",
        );
        applyThemeToDocument(
          state.theme,
          Number.isFinite(rawOff) ? rawOff : 22,
        );
      },
    },
  ),
);
