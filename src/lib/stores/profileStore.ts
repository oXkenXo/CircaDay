"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CaffeineSensitivity, Chronotype } from "@/lib/engine/engine";

export type ThemePreference = "light" | "dark" | "auto";

export function applyThemeToDocument(
  theme: ThemePreference,
  screenOffHour = 22,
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

  document.documentElement.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    const bgToken = getComputedStyle(document.documentElement)
      .getPropertyValue("--bg")
      .trim();
    if (bgToken) metaTheme.setAttribute("content", bgToken);
  }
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
      updateProfile: (patch) =>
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
    },
  ),
);
