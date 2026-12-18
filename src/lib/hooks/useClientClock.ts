"use client";

import { useSyncExternalStore } from "react";
import { activeDayIsoWib, todayIsoWib } from "@/lib/format";
import { useDayStore } from "@/lib/stores/dayStore";

const FALLBACK_SSR_DATE = "2026-12-14";

let currentMinuteBucket = 0;
const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;
let visibilityBound = false;

function computeMinuteBucket(): number {
  return Math.floor(Date.now() / 30_000);
}

function refreshClockSnapshot() {
  const next = computeMinuteBucket();
  if (next !== currentMinuteBucket) {
    currentMinuteBucket = next;
    for (const listener of listeners) {
      listener();
    }
  }
}

function handleVisibilityChange() {
  if (typeof document !== "undefined" && document.visibilityState === "visible") {
    refreshClockSnapshot();
  }
}

function subscribeClockWib(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  currentMinuteBucket = computeMinuteBucket();
  listeners.add(listener);

  if (intervalId === null) {
    intervalId = setInterval(refreshClockSnapshot, 30_000);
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

function getClientClockBucket(): number {
  const fresh = computeMinuteBucket();
  if (fresh !== currentMinuteBucket) {
    currentMinuteBucket = fresh;
  }
  return currentMinuteBucket;
}

/**
 * Mengembalikan tanggal kalender hari ini (YYYY-MM-DD WIB) secara aman terhadap prerender
 * Next.js 16 Cache Components tanpa memanggil `new Date()` saat SSR.
 */
export function useTodayIsoWib(): string {
  const bucket = useSyncExternalStore(
    subscribeClockWib,
    getClientClockBucket,
    () => 0,
  );
  if (bucket === 0) return FALLBACK_SSR_DATE;
  return todayIsoWib(new Date(bucket * 30_000));
}

/**
 * Mengembalikan "hari aktif" pengguna (YYYY-MM-DD WIB) yang tidak terputus tepat pukul 00.00
 * saat pengguna belum tidur — berganti saat jam bangun log terakhir dilewati (atau paling cepat 04.00 WIB).
 */
export function useActiveDayIsoWib(): string {
  const bucket = useSyncExternalStore(
    subscribeClockWib,
    getClientClockBucket,
    () => 0,
  );
  const logs = useDayStore((s) => s.logs);
  if (bucket === 0) return FALLBACK_SSR_DATE;
  return activeDayIsoWib(logs, new Date(bucket * 30_000));
}
