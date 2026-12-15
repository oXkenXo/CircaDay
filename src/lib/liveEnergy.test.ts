import { describe, expect, it } from "vitest";
import { simulate } from "@/lib/engine/engine";
import {
  energyAtClock,
  zoneAtEnergy,
  reminderDelayMs,
  type ReminderTargets,
} from "@/lib/liveEnergy";

const RESULT = simulate({
  wakeHour: 6,
  bedTime: 23.5,
  sleepHours: 8,
  targetSleepHours: 8,
  chronotype: "normal",
  caffeineSensitivity: "normal",
  mentalState: "biasa",
  screenHours: 6,
  screenIntensity: "sedang",
  screenOffTime: 22,
  caffeine: [{ time: 16, mg: 95 }],
  tasks: [],
  recovery: [],
  noise: null,
  fatigue: null,
});

describe("FR-48: energi sekarang (interpolasi kurva)", () => {
  it("tepat di titik jam mengembalikan energi titik itu", () => {
    const row6 = RESULT.rows.find((r) => Math.abs(r.clock - 6) < 0.01);
    expect(row6).toBeDefined();
    expect(energyAtClock(RESULT, 6)).toBeCloseTo(row6!.energy, 5);
  });

  it("di tengah antara dua jam mengembalikan nilai di antara keduanya", () => {
    const r6 = RESULT.rows.find((r) => Math.abs(r.clock - 6) < 0.01)!;
    const r7 = RESULT.rows.find((r) => Math.abs(r.clock - 7) < 0.01)!;
    const mid = energyAtClock(RESULT, 6.5);
    const lo = Math.min(r6.energy, r7.energy);
    const hi = Math.max(r6.energy, r7.energy);
    expect(mid).toBeGreaterThanOrEqual(lo - 0.001);
    expect(mid).toBeLessThanOrEqual(hi + 0.001);
    expect(mid).toBeCloseTo((r6.energy + r7.energy) / 2, 1);
  });

  it("melintasi tengah malam (jam melingkar) tanpa lompatan", () => {
    const v = energyAtClock(RESULT, 2.5);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(100);
    // Di fase tidur, energi harus tinggi (segar)
    expect(v).toBeGreaterThan(50);
  });

  it("zona sesuai batas bawaan", () => {
    expect(zoneAtEnergy(85)).toBe("Puncak");
    expect(zoneAtEnergy(55)).toBe("Stabil");
    expect(zoneAtEnergy(30)).toBe("Rendah");
    expect(zoneAtEnergy(10)).toBe("Kritis");
  });
});

describe("FR-36: hitung delay jadwal pengingat", () => {
  const targets: ReminderTargets = {
    caffeineCutoff: 14,
    criticalHour: 19,
    screenOffTime: 22,
  };

  it("batas kopi: delay positif menuju pemicu berikutnya", () => {
    const delay = reminderDelayMs("coffee", targets, 10, 0);
    expect(delay).not.toBeNull();
    // 10.00 → 14.00 = 4 jam = 14.400.000 ms
    expect(delay).toBe(4 * 60 * 60 * 1000);
  });

  it("screen off: tepat di jam HP off", () => {
    const delay = reminderDelayMs("screenOff", targets, 21.25, 0);
    expect(delay).toBe(0.75 * 60 * 60 * 1000);
  });

  it("critical: 30 menit sebelum jam Kehabisan", () => {
    const delay = reminderDelayMs("critical", targets, 17, 0);
    // 19 − 0,5 = 18.30 → dari 17.00 = 1,5 jam
    expect(delay).toBe(1.5 * 60 * 60 * 1000);
  });

  it("pemicu yang sudah lewat hari ini dijadwalkan ke besok (melingkar)", () => {
    const delay = reminderDelayMs("coffee", targets, 15, 0);
    // 14.00 sudah lewat → besok 14.00 = 23 jam
    expect(delay).toBe(23 * 60 * 60 * 1000);
  });

  it("tanpa kopi (cutoff null) → null, tanpa error", () => {
    expect(
      reminderDelayMs("coffee", { ...targets, caffeineCutoff: null }, 10, 0),
    ).toBeNull();
  });

  it("tanpa jam Kehabisan → critical null", () => {
    expect(
      reminderDelayMs("critical", { ...targets, criticalHour: null }, 10, 0),
    ).toBeNull();
  });
});
