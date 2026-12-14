"use client";

import { Moon, Sun } from "lucide-react";
import { useProfileStore, type ThemePreference } from "@/lib/stores/profileStore";

/**
 * Tombol tema Siang/Malam (G1): ikon Sun/Moon di kanan atas, memakai
 * applyThemeToDocument yang sudah ada (View Transition radial clip-path
 * dari titik klik). Dipakai bersama LandingTopBar & AppShell.
 */
export function ThemeToggleButton({ surface = "light" }: { surface?: "light" | "stage" }) {
  const theme = useProfileStore((s) => s.theme);
  const updateProfile = useProfileStore((s) => s.updateProfile);

  const resolved: "light" | "dark" =
    theme === "auto" && typeof window !== "undefined"
      ? document.documentElement.dataset.theme === "dark"
        ? "dark"
        : "light"
      : theme === "dark"
        ? "dark"
        : "light";

  const toggle = () => {
    const next: ThemePreference = resolved === "dark" ? "light" : "dark";
    updateProfile({ theme: next });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={resolved === "dark" ? "Ganti ke tema siang" : "Ganti ke tema malam"}
      title={resolved === "dark" ? "Tema siang" : "Tema malam"}
      className={`btn-press inline-flex items-center justify-center h-10 w-10 rounded-full border transition-colors cursor-pointer ${
        surface === "stage"
          ? "border-stage-line bg-stage text-on-stage hover:border-on-stage-2"
          : "border-border bg-surface text-ink hover:border-ink-2"
      }`}
    >
      {resolved === "dark" ? (
        <Sun size={18} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
      ) : (
        <Moon size={18} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
      )}
    </button>
  );
}
