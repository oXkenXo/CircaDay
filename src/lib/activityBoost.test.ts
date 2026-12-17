import { describe, expect, it } from "vitest";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import {
  defaultActivityClock,
  isWithinAwakeWindow,
  napBoost,
  removeActivityRecovery,
  upsertActivityRecovery,
  walkBoost,
} from "./activityBoost";

describe("activityBoost.ts", () => {
  it("napBoost identik dengan rumus applyWhatIf: min(R_nap_max, R_nap * minutes)", () => {
    expect(napBoost(0)).toBe(0);
    expect(napBoost(10)).toBe(4);
    expect(napBoost(20)).toBe(8);
    expect(napBoost(30)).toBe(12);
    expect(napBoost(45)).toBe(12);
    expect(napBoost(60)).toBe(12);
    expect(napBoost(20, { R_nap: 0.5, R_nap_max: 10 })).toBe(10);
  });

  it("walkBoost memetakan 10 mnt -> 3, 15-20 mnt -> 4, >= 30 mnt -> 5", () => {
    expect(walkBoost(5)).toBe(0);
    expect(walkBoost(10)).toBe(3);
    expect(walkBoost(15)).toBe(4);
    expect(walkBoost(20)).toBe(4);
    expect(walkBoost(30)).toBe(5);
    expect(walkBoost(45)).toBe(5);
  });

  it("menolak jam di luar jam bangun (termasuk jadwal lewat tengah malam) tanpa menyimpan", () => {
    expect(isWithinAwakeWindow(13, 7, 23)).toBe(true);
    expect(isWithinAwakeWindow(6, 7, 23)).toBe(false);
    expect(isWithinAwakeWindow(23, 7, 23)).toBe(false);
    expect(isWithinAwakeWindow(0.5, 7, 1)).toBe(true);
    expect(isWithinAwakeWindow(1.5, 7, 1)).toBe(false);

    const rejected = upsertActivityRecovery([], {
      kind: "nap",
      time: 23.5,
      minutes: 20,
      wakeHour: 7,
      bedTime: 23,
    });
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.error).toContain("jam bangun");
    }
  });

  it("maks 1 nap & 1 walk per hari (tambah lagi mengganti yang lama) dan berbagi batas R_harian_max", () => {
    const firstNap = upsertActivityRecovery([], {
      kind: "nap",
      time: 13,
      minutes: 20,
      wakeHour: 7,
      bedTime: 23,
      K: DEFAULT_CONSTANTS,
    });
    expect(firstNap.ok).toBe(true);
    if (!firstNap.ok) return;
    expect(firstNap.entry.boost).toBe(8);
    expect(firstNap.entries).toHaveLength(1);

    // Tambah nap lagi mengganti yang lama (bukan menduplikasi)
    const updatedNap = upsertActivityRecovery(firstNap.entries, {
      kind: "nap",
      time: 14,
      minutes: 60,
      wakeHour: 7,
      bedTime: 23,
      K: DEFAULT_CONSTANTS,
    });
    expect(updatedNap.ok).toBe(true);
    if (!updatedNap.ok) return;
    expect(updatedNap.entries).toHaveLength(1);
    expect(updatedNap.entry.boost).toBe(12);
    expect(updatedNap.entry.minutes).toBe(60);

    // Tambah jalan kaki 30 mnt (+5%) -> total 17 <= 20
    const withWalk = upsertActivityRecovery(updatedNap.entries, {
      kind: "walk",
      time: 16,
      minutes: 30,
      wakeHour: 7,
      bedTime: 23,
      K: DEFAULT_CONSTANTS,
    });
    expect(withWalk.ok).toBe(true);
    if (!withWalk.ok) return;
    expect(withWalk.entries).toHaveLength(2);
    expect(withWalk.entry.boost).toBe(5);
    expect(withWalk.capped).toBe(false);

    // Jika sesi lain sudah memakai 18% dari 20%, nap 20 mnt (+8) dijepit ke sisa 2%
    const capped = upsertActivityRecovery(
      [
        { time: 9, boost: 6, verified: true, kind: "session" },
        { time: 10.5, boost: 6, verified: true, kind: "session" },
        { time: 12, boost: 6, verified: true, kind: "session" },
      ],
      {
        kind: "nap",
        time: 13,
        minutes: 20,
        wakeHour: 7,
        bedTime: 23,
        K: DEFAULT_CONSTANTS,
      },
    );
    expect(capped.ok).toBe(true);
    if (!capped.ok) return;
    expect(capped.effectiveBoost).toBe(2);
    expect(capped.capped).toBe(true);

    const removed = removeActivityRecovery(withWalk.entries, "nap");
    expect(removed).toHaveLength(1);
    expect(removed[0].kind).toBe("walk");
  });

  it("defaultActivityClock selalu menghasilkan jam di dalam jam bangun", () => {
    expect(defaultActivityClock("nap", 7, 23)).toBe(13);
    expect(defaultActivityClock("walk", 7, 23)).toBe(16);
    // Shift malam (bangun 18.00, tidur 08.00): 13.00 di luar jam bangun -> pindah ke dalam rentang
    const shiftNap = defaultActivityClock("nap", 18, 8);
    expect(isWithinAwakeWindow(shiftNap, 18, 8)).toBe(true);
  });
});
