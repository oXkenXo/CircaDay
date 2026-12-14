"use client";

import { useSyncExternalStore } from "react";
import { todayIsoWib } from "@/lib/format";

const subscribeNoop = () => () => {};
const FALLBACK_SSR_DATE = "2026-12-14";

/**
 * Mengembalikan tanggal hari ini (YYYY-MM-DD WIB) secara aman terhadap prerender
 * Next.js 16 Cache Components tanpa memanggil `new Date()` saat SSR.
 */
export function useTodayIsoWib(): string {
  return useSyncExternalStore(
    subscribeNoop,
    () => todayIsoWib(),
    () => FALLBACK_SSR_DATE,
  );
}
