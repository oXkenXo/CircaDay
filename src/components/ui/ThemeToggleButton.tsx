"use client";

import { Moon, Sun } from "lucide-react";
import { type MouseEvent, useSyncExternalStore } from "react";
import {
  useProfileStore,
  type ThemePreference,
} from "@/lib/stores/profileStore";

function subscribeDomTheme(callback: () => void) {
  if (typeof MutationObserver === "undefined" || typeof document === "undefined") {
    return () => {};
  }
  const obs = new MutationObserver(callback);
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => obs.disconnect();
}

function getDomThemeSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "light";
}

/**
 * Tombol tema Siang/Malam (G1):
 * - Ikon Sun/Moon Lucide di kanan atas (LandingTopBar & AppShell)
 * - Mengirim titik klik (x, y) ke applyThemeToDocument agar sapuan radial
 *   View Transition memancar tepat dari tombol yang ditekan
 * - Aman terhadap hydrasi SSR lewat useSyncExternalStore.
 */
export function ThemeToggleButton({
  surface = "light",
}: {
  surface?: "light" | "stage";
}) {
  const domTheme = useSyncExternalStore(
    subscribeDomTheme,
    getDomThemeSnapshot,
    getServerThemeSnapshot,
  );
  const storeTheme = useProfileStore((s) => s.theme);
  const updateProfile = useProfileStore((s) => s.updateProfile);

  const resolved: "light" | "dark" =
    storeTheme === "auto"
      ? domTheme
      : storeTheme === "dark"
        ? "dark"
        : domTheme === "dark" && storeTheme === "light"
          ? "light"
          : domTheme;

  const isDark = resolved === "dark";

  const handleToggle = (e: MouseEvent<HTMLButtonElement>) => {
    const next: ThemePreference = isDark ? "light" : "dark";
    const rect = e.currentTarget.getBoundingClientRect();
    const hasPointerCoords = e.clientX !== 0 || e.clientY !== 0;
    const origin = {
      x: hasPointerCoords ? e.clientX : rect.left + rect.width / 2,
      y: hasPointerCoords ? e.clientY : rect.top + rect.height / 2,
    };
    updateProfile({ theme: next }, { origin });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Ganti ke tema siang" : "Ganti ke tema malam"}
      aria-pressed={isDark}
      title={isDark ? "Tema siang" : "Tema malam"}
      className={`btn-press inline-flex items-center justify-center h-11 w-11 rounded-full border transition-colors cursor-pointer shrink-0 ${
        surface === "stage"
          ? "border-stage-line bg-stage text-on-stage hover:border-on-stage-2"
          : "border-border bg-surface text-ink hover:border-ink-2"
      }`}
    >
      {isDark ? (
        <Sun
          size={18}
          strokeWidth={1.75}
          absoluteStrokeWidth
          aria-hidden="true"
        />
      ) : (
        <Moon
          size={18}
          strokeWidth={1.75}
          absoluteStrokeWidth
          aria-hidden="true"
        />
      )}
    </button>
  );
}
