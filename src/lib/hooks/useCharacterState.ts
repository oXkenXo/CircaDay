"use client";

import type { CharacterExpression } from "@/components/battery/Character";
import type { Zone } from "@/lib/engine/engine";

/**
 * Hook aturan bersama tokoh hidup (G2): memetakan keadaan aplikasi ke
 * ekspresi tokoh baterai. Semua halaman memakai ini agar ekspresi konsisten.
 *
 - energi >= 70 → Segar; 45–69 → Cukup; 20–44 → Lelah; <20 → Habis
 - energi turun tajam setelah ubahan → Kaget
 - selesai sesi pemulihan / what-if membaik → Lega
 - menunggu AI → Berpikir; error / keadaan kosong → Malu
 */

export function zoneOfEnergy(energy: number): Zone {
  if (energy >= 70) return "Puncak";
  if (energy >= 45) return "Stabil";
  if (energy >= 20) return "Rendah";
  return "Kritis";
}

export function expressionOfEnergy(energy: number): CharacterExpression {
  if (energy >= 70) return "Segar";
  if (energy >= 45) return "Cukup";
  if (energy >= 20) return "Lelah";
  return "Habis";
}

export interface CharacterMoodInput {
  /** Energi terkini (0–100), biasanya shownResult.energyAtBed atau energi jam sekarang. */
  energy: number;
  /** Sinyal kejadian opsional yang menimpa ekspresi zona. */
  mood?: {
    kind: "shocked" | "relieved" | "thinking" | "embarrassed";
    /** Kunci unik agar morf terpicu ulang pada kejadian yang sama. */
    key?: string;
  };
}

export function characterMood({ energy, mood }: CharacterMoodInput): {
  expression: CharacterExpression;
  zone: Zone;
} {
  const zone = zoneOfEnergy(energy);
  if (mood) {
    switch (mood.kind) {
      case "shocked":
        return { expression: "Kaget", zone: "Kritis" };
      case "relieved":
        return { expression: "Lega", zone: "Puncak" };
      case "thinking":
        return { expression: "Berpikir", zone: "Stabil" };
      case "embarrassed":
        return { expression: "Malu", zone: "Stabil" };
    }
  }
  return { expression: expressionOfEnergy(energy), zone };
}

/**
 * Deteksi turun tajam: selisih energi baru vs sebelumnya melewati ambang.
 * Pemakaian: simpan energi sebelumnya di ref, panggil saat hasil simulasi berubah.
 */
export function isSharpDrop(before: number, after: number, threshold = 8): boolean {
  return before - after >= threshold;
}

export function isSharpRise(before: number, after: number, threshold = 8): boolean {
  return after - before >= threshold;
}
