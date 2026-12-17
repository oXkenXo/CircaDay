"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type EngineResult,
} from "@/lib/engine/engine";
import { energyAtClock, zoneAtEnergy } from "@/lib/liveEnergy";

export interface LiveEnergy {
  /** Persen energi terinterpolasi saat ini. */
  nowPct: number;
  /** Zona saat ini. */
  zone: "Puncak" | "Stabil" | "Rendah" | "Kritis" | null;
  /** Jam dinding saat ini (desimal). */
  clock: number | null;
}

function computeNow(result: EngineResult, K: EngineConstants): LiveEnergy {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const clock = wib.getUTCHours() + wib.getUTCMinutes() / 60;
  const pct = energyAtClock(result, clock);
  return { nowPct: pct, zone: zoneAtEnergy(pct, K), clock };
}

/**
 * FR-48: "Energimu sekarang" — interpolasi kurva per menit.
 * Timer berhenti saat tab tersembunyi (visibilitychange) dan disinkron ulang saat kembali.
 * Tanpa reload; komponen tinggal membaca nilai yang berganti.
 */
export function useLiveEnergy(
  result: EngineResult,
  enabled: boolean,
  K: EngineConstants = DEFAULT_CONSTANTS,
): LiveEnergy {
  const [live, setLive] = useState<LiveEnergy>(() => ({
    nowPct: 0,
    zone: null,
    clock: null,
  }));

  useEffect(() => {
    if (!enabled) {
      const reset = setTimeout(
        () => setLive({ nowPct: 0, zone: null, clock: null }),
        0,
      );
      return () => clearTimeout(reset);
    }
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = () => {
      setLive(computeNow(result, K));
      // Tunda ke menit berikutnya (batas menit + 2 detik agar penunjuk bergerak pas)
      const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
      const secNow = wib.getUTCSeconds();
      const delay = (60 - secNow + 2) * 1000;
      timer = setTimeout(tick, delay);
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        tick();
      } else if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const start = setTimeout(tick, 0);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(start);
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [result, enabled, K]);

  return live;
}
