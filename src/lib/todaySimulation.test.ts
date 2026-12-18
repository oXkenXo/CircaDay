import { describe, expect, it } from "vitest";
import { toEngineInput, type UserBioProfile } from "@/lib/adapters/toEngineInput";
import { DEFAULT_CONSTANTS, simulate, withConstants } from "@/lib/engine/engine";
import { activeDayIsoWib, todayIsoWib } from "@/lib/format";
import { selectTodaySimulation } from "@/lib/hooks/useTodaySimulation";
import { zoneAtEnergy } from "@/lib/liveEnergy";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import type { TaskRecord } from "@/lib/schemas/task";
import { createDefaultDailyLog } from "@/lib/stores/dayStore";

describe("Konsistensi angka energi lintas halaman (/hari-ini, /recovery, /history)", () => {
  const today = "2026-12-17";
  const profile: UserBioProfile = {
    chronotype: "night",
    caffeineSensitivity: "tinggi",
    targetSleepHours: 8,
  };

  it("menghasilkan energyAtBed dan kurva identik antara selektor /hari-ini, /recovery, dan simulasi /history (termasuk kasus 0% & custom K)", () => {
    const heavyLog: DailyLogRecord = {
      ...createDefaultDailyLog(today),
      wake_hour: 6,
      sleep_hours: 4,
      screen_hours: 12,
      screen_intensity: "tinggi",
      target_bedtime: 23.5,
      screen_off_time: 23.5,
      mental_state: "tertekan",
      caffeine_entries: [{ time: 16, mg: 150, name: "Es kopi susu" }],
      recovery_entries: [{ time: 14, boost: 5, protocol_id: "rec-1", verified: true, kind: "session" }],
      fatigue_score: 78,
      fatigue_time: 15,
      noise_category: "Bising",
      noise_time: 13,
      updated_at: "2026-12-17T08:00:00.000Z",
    };

    const tasks: TaskRecord[] = [
      {
        id: "t-1",
        log_date: today,
        title: "Skripsi",
        mental_load: "heavy",
        scheduled_hour: 10,
        is_completed: false,
        is_deferred: false,
        updated_at: "2026-12-17T08:00:00.000Z",
      },
      {
        id: "t-2",
        log_date: today,
        title: "Laporan",
        mental_load: "heavy",
        scheduled_hour: 15,
        is_completed: false,
        is_deferred: false,
        updated_at: "2026-12-17T08:00:00.000Z",
      },
      {
        id: "t-other-day",
        log_date: "2026-12-16",
        title: "Kemarin",
        mental_load: "heavy",
        scheduled_hour: 9,
        is_completed: false,
        is_deferred: false,
        updated_at: "2026-12-16T08:00:00.000Z",
      },
    ];

    const customK = { R_harian_max: 20, B_dasar: 2.8 };
    const logs = { [today]: heavyLog };

    // Jalur /hari-ini & /recovery lewat selektor bersama
    const todayView = selectTodaySimulation({
      today,
      logs,
      tasks,
      profile,
      engineConstants: customK,
    });
    const recoveryView = selectTodaySimulation({
      today,
      logs,
      tasks,
      profile,
      engineConstants: customK,
    });

    // Jalur /history untuk log tanggal yang sama
    const historySim = simulate(
      toEngineInput(
        heavyLog,
        tasks.filter((t) => t.log_date === today),
        profile,
      ),
      withConstants(customK),
    );

    expect(todayView.hasStoredLog).toBe(true);
    expect(todayView.result.energyAtBed).toBe(recoveryView.result.energyAtBed);
    expect(todayView.result.energyAtBed).toBe(historySim.energyAtBed);
    expect(Math.round(todayView.result.energyAtBed)).toBe(0);
    expect(todayView.zoneAtBed).toBe(recoveryView.zoneAtBed);
    expect(todayView.result.E).toEqual(historySim.E);
  });

  it("menandai hasStoredLog = false bila hari ini belum memiliki catatan sehingga /recovery tidak memunculkan 33% palsu", () => {
    const res = selectTodaySimulation({
      today,
      logs: {},
      tasks: [],
      profile,
      engineConstants: DEFAULT_CONSTANTS,
    });
    expect(res.hasStoredLog).toBe(false);
  });

  it("zoneAtEnergy mengikuti ambang zona dari K kustom, bukan hardcode 70/40/25", () => {
    const customK = withConstants({ zona_puncak: 80, zona_stabil: 50, zona_rendah: 30 });
    expect(zoneAtEnergy(75, customK)).toBe("Stabil");
    expect(zoneAtEnergy(80, customK)).toBe("Puncak");
    expect(zoneAtEnergy(28, customK)).toBe("Kritis");
  });

  it("pergantian hari 23.59 -> 00.01 WIB dan jadwal tidur tepi (00.00-02.00, bangun 04.00, tidur 20.00) bebas NaN/negatif/sel kosong", () => {
    // 23.59 WIB = 16.59 UTC tanggal sama; 00.01 WIB = 17.01 UTC -> tanggal kalender WIB esoknya
    expect(todayIsoWib(new Date("2026-12-17T16:59:00.000Z"))).toBe("2026-12-17");
    expect(todayIsoWib(new Date("2026-12-17T17:01:00.000Z"))).toBe("2026-12-18");

    // P0-1: Hari aktif tidak berganti tepat 00.00 saat pengguna belum tidur
    const logsWithPrevDay = {
      "2026-12-17": { ...createDefaultDailyLog("2026-12-17"), wake_hour: 7.5, target_bedtime: 1 },
    };
    // 23.50 WIB (16.50 UTC) -> 2026-12-17
    expect(activeDayIsoWib(logsWithPrevDay, new Date("2026-12-17T16:50:00.000Z"))).toBe("2026-12-17");
    // 00.10 WIB (17.10 UTC) -> tetap 2026-12-17
    expect(activeDayIsoWib(logsWithPrevDay, new Date("2026-12-17T17:10:00.000Z"))).toBe("2026-12-17");
    // 01.00 WIB (18.00 UTC) -> tetap 2026-12-17
    expect(activeDayIsoWib(logsWithPrevDay, new Date("2026-12-17T18:00:00.000Z"))).toBe("2026-12-17");
    // 07.29 WIB (00.29 UTC) -> tetap 2026-12-17 sebelum jam bangun
    expect(activeDayIsoWib(logsWithPrevDay, new Date("2026-12-18T00:29:00.000Z"))).toBe("2026-12-17");
    // 07.30 WIB (00.30 UTC) -> melewati jam bangun -> berganti ke 2026-12-18
    expect(activeDayIsoWib(logsWithPrevDay, new Date("2026-12-18T00:30:00.000Z"))).toBe("2026-12-18");

    // Tanpa log kemarin: berganti paling cepat 04.00 WIB
    expect(activeDayIsoWib({}, new Date("2026-12-17T20:59:00.000Z"))).toBe("2026-12-17"); // 03.59 WIB
    expect(activeDayIsoWib({}, new Date("2026-12-17T21:00:00.000Z"))).toBe("2026-12-18"); // 04.00 WIB

    const edgeCases: Array<{ wake: number; bed: number; off: number }> = [
      { wake: 7, bed: 0, off: 23.5 },
      { wake: 8, bed: 1, off: 0.5 },
      { wake: 9, bed: 2, off: 1.5 },
      { wake: 4, bed: 20, off: 19.5 },
    ];

    for (const c of edgeCases) {
      const log: DailyLogRecord = {
        ...createDefaultDailyLog(today),
        wake_hour: c.wake,
        target_bedtime: c.bed,
        screen_off_time: c.off,
      };
      const sim = selectTodaySimulation({
        today,
        logs: { [today]: log },
        tasks: [],
        profile: { chronotype: "normal", caffeineSensitivity: "normal", targetSleepHours: 8 },
      }).result;

      expect(sim.rows).toHaveLength(24);
      expect(Number.isFinite(sim.energyAtBed)).toBe(true);
      expect(sim.energyAtBed).toBeGreaterThanOrEqual(0);
      expect(sim.energyAtBed).toBeLessThanOrEqual(100);
      for (const row of sim.rows) {
        expect(Number.isFinite(row.energy)).toBe(true);
        expect(row.energy).toBeGreaterThanOrEqual(0);
        expect(row.energy).toBeLessThanOrEqual(100);
      }
    }
  });
});
