"use client";

import { useSyncExternalStore } from "react";
import { todayIsoWib } from "@/lib/format";

const FALLBACK_SSR_DATE = "2026-12-14";

let currentDateSnapshot = FALLBACK_SSR_DATE;
const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;
let visibilityBound = false;

function refreshTodaySnapshot() {
  const next = todayIsoWib();
  if (next !== currentDateSnapshot) {
    currentDateSnapshot = next;
    for (const listener of listeners) {
      listener();
    }
  }
}

function handleVisibilityChange() {
  if (typeof document !== "undefined" && document.visibilityState === "visible") {
    refreshTodaySnapshot();
  }
}

function subscribeTodayWib(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  currentDateSnapshot = todayIsoWib();
  listeners.add(listener);

  if (intervalId === null) {
    intervalId = setInterval(refreshTodaySnapshot, 30_000);
  }
  if (!visibilityBound && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    visibilityBound = true;
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      if (visibilityBound && typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        visibilityBound = false;
      }
    }
  };
}

function getClientTodaySnapshot(): string {
  const fresh = todayIsoWib();
  if (fresh !== currentDateSnapshot) {
    currentDateSnapshot = fresh;
  }
  return currentDateSnapshot;
}

/**
 * Mengembalikan tanggal hari ini (YYYY-MM-DD WIB) secara aman terhadap prerender
 * Next.js 16 Cache Components tanpa memanggil `new Date()` saat SSR, dan otomatis
 * berganti saat melewati 00.00 WIB atau saat tab kembali terlihat.
 */
export function useTodayIsoWib(): string {
  return useSyncExternalStore(
    subscribeTodayWib,
    getClientTodaySnapshot,
    () => FALLBACK_SSR_DATE,
  );
}
