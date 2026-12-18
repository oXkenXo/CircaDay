import { describe, expect, it } from "vitest";
import {
  betraRecoveryCheer,
  betraRecoveryDoneLine,
  betraTapQuote,
  computeConsecutiveStreak,
  greetingByWibClock,
} from "./betraVoice";

describe("betraVoice — sapaan, semangat pemulihan, dan streak riwayat", () => {
  it("memilih sapaan waktu WIB dengan benar", () => {
    expect(greetingByWibClock(null)).toBe("");
    expect(greetingByWibClock(7.5)).toBe("Selamat pagi");
    expect(greetingByWibClock(12.25)).toBe("Selamat siang");
    expect(greetingByWibClock(16.0)).toBe("Selamat sore");
    expect(greetingByWibClock(21.5)).toBe("Selamat malam");
    expect(greetingByWibClock(1.0)).toBe("Selamat malam");
  });

  it("memutar kutipan ketuk Betra per zona tanpa tanda seru", () => {
    const q0 = betraTapQuote("Puncak", 0);
    const q1 = betraTapQuote("Puncak", 1);
    const q2 = betraTapQuote("Puncak", 2);
    const q3 = betraTapQuote("Puncak", 3);
    expect(q0).not.toBe(q1);
    expect(q1).not.toBe(q2);
    expect(q3).toBe(q0);
    for (const zone of ["Puncak", "Stabil", "Rendah", "Kritis"] as const) {
      expect(betraTapQuote(zone, 0)).not.toContain("!");
    }
  });

  it("memberi semangat pemulihan kontekstual saat langkah berjalan & selesai", () => {
    expect(
      betraRecoveryCheer({
        protocolId: "rec-4",
        category: "posture",
        stepIdx: 1,
        totalSteps: 5,
        conditionMet: true,
        isRepsStep: false,
        reps: 0,
        targetReps: 0,
        justAdvancedStep: true,
      }),
    ).toContain("Bagus");

    expect(
      betraRecoveryCheer({
        protocolId: "rec-4",
        category: "posture",
        stepIdx: 3,
        totalSteps: 5,
        conditionMet: false,
        isRepsStep: true,
        reps: 4,
        targetReps: 5,
      }),
    ).toContain("Satu kali lagi");

    const donePose = betraRecoveryDoneLine({
      protocolId: "rec-4",
      category: "posture",
      boost: 3,
      remainingCap: 14,
      doneCountToday: 2,
    });
    expect(donePose).toContain("badan");
    expect(donePose).not.toContain("!");
  });

  it("menghitung streak hari berturut-turut dengan tepat", () => {
    expect(computeConsecutiveStreak([], "2026-12-18")).toBe(0);
    expect(
      computeConsecutiveStreak(
        ["2026-12-16", "2026-12-17", "2026-12-18"],
        "2026-12-18",
      ),
    ).toBe(3);
    // Jeda 1 hari memutus streak
    expect(
      computeConsecutiveStreak(
        ["2026-12-14", "2026-12-16", "2026-12-17", "2026-12-18"],
        "2026-12-18",
      ),
    ).toBe(3);
    // Masih hitung streak hingga kemarin bila hari ini belum tercatat
    expect(
      computeConsecutiveStreak(["2026-12-16", "2026-12-17"], "2026-12-18"),
    ).toBe(2);
  });
});
