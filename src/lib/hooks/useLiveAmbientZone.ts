"use client";

import { type AmbientZone, zoneToAmbientZone } from "@/lib/ambient";
import { useLiveEnergy } from "@/lib/hooks/useLiveEnergy";
import { useTodaySimulation } from "@/lib/hooks/useTodaySimulation";

/**
 * Satu sumber zona energi SEKARANG untuk seluruh komponen Lapisan Bit
 * di `/hari-ini`, `/recovery`, `/history`, dan `/settings` (DESIGN.md §4.10).
 * Menggunakan `useTodaySimulation()` + `useLiveEnergy()`, aman untuk SSR.
 */
export function useLiveAmbientZone(fallback: AmbientZone = "segar"): AmbientZone {
  const { hydrated, hasStoredLog, result, K } = useTodaySimulation();
  const live = useLiveEnergy(result, hydrated && hasStoredLog, K);
  return zoneToAmbientZone(live.zone, fallback);
}
