import { describe, expect, it } from "vitest";
import {
  aiInsightInputSchema,
  aiInsightOutputSchema,
  aiScheduleInputSchema,
  aiScheduleOutputSchema,
  aiWeeklyPatternInputSchema,
  aiWeeklyPatternOutputSchema,
} from "@/lib/ai/schemas";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import fixture from "@/lib/engine/engine.fixture.json";
import {
  adminLogsQuerySchema,
  adminUsersPatchSchema,
  appConfigPatchSchema,
  cmsCaffeinePresetCreateSchema,
  cmsEnergyTipCreateSchema,
  cmsRecoveryProtocolCreateSchema,
  cmsScenarioCreateSchema,
  engineConstantsSchema,
  engineInputSchema,
} from "./cms";
import {
  dailyLogSchema,
  dailyLogsQuerySchema,
  dailyLogsSyncSchema,
  deleteUserDataSchema,
} from "./dailyLog";
import { taskSchema } from "./task";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_ISO_TS = "2026-12-14T10:00:00.000Z";

const VALID_DAILY_LOG = {
  log_date: "2026-12-14",
  wake_hour: 7,
  sleep_hours: 7.5,
  screen_hours: 6,
  screen_intensity: "sedang" as const,
  target_bedtime: 23,
  screen_off_time: 22,
  mental_state: "baik" as const,
  caffeine_entries: [{ time: 9, mg: 100 }],
  recovery_entries: [{ time: 15, boost: 12 }],
  fatigue_score: 30,
  fatigue_time: 10,
  noise_category: "Tenang" as const,
  noise_time: 11,
  recovery_count: 1,
  avg_energy: 72,
  sleep_readiness: 90,
  journal_text: "Hari cukup produktif.",
  updated_at: VALID_ISO_TS,
};

const VALID_TASK = {
  id: VALID_UUID,
  log_date: "2026-12-14",
  title: "Finalisasi laporan proyek",
  mental_load: "heavy" as const,
  scheduled_hour: 9,
  is_completed: false,
  is_deferred: false,
  updated_at: VALID_ISO_TS,
};

describe("dailyLog.ts & task.ts", () => {
  it("menerima daily_log dan task valid", () => {
    expect(dailyLogSchema.safeParse(VALID_DAILY_LOG).success).toBe(true);
    expect(taskSchema.safeParse(VALID_TASK).success).toBe(true);
    expect(
      dailyLogsSyncSchema.safeParse({ logs: [VALID_DAILY_LOG], tasks: [VALID_TASK] })
        .success,
    ).toBe(true);
  });

  it("memvalidasi recovery_entries: verified default true, tolak total boost > R_harian_max (20)", () => {
    const legacy = dailyLogSchema.safeParse({
      ...VALID_DAILY_LOG,
      recovery_entries: [{ time: 10, boost: 5, protocol_id: "rec-1" }],
    });
    expect(legacy.success).toBe(true);
    if (legacy.success) {
      expect(legacy.data.recovery_entries[0].verified).toBe(true);
      expect(legacy.data.recovery_entries[0].kind).toBe("session");
    }

    const withActivities = dailyLogSchema.safeParse({
      ...VALID_DAILY_LOG,
      recovery_entries: [
        { time: 13, boost: 8, kind: "nap", minutes: 20 },
        { time: 16, boost: 4, kind: "walk", minutes: 15 },
      ],
    });
    expect(withActivities.success).toBe(true);
    if (withActivities.success) {
      expect(withActivities.data.recovery_entries[0].kind).toBe("nap");
      expect(withActivities.data.recovery_entries[0].minutes).toBe(20);
      expect(withActivities.data.recovery_entries[1].kind).toBe("walk");
    }

    const overCap = dailyLogSchema.safeParse({
      ...VALID_DAILY_LOG,
      recovery_entries: [
        { time: 10, boost: 12, verified: true },
        { time: 14, boost: 10, verified: true },
      ],
    });
    expect(overCap.success).toBe(false);
  });

  it("menolak tidur 2 jam (< 3) dan jurnal 281 karakter", () => {
    const lowSleep = dailyLogSchema.safeParse({ ...VALID_DAILY_LOG, sleep_hours: 2 });
    expect(lowSleep.success).toBe(false);

    const longJournal = dailyLogSchema.safeParse({
      ...VALID_DAILY_LOG,
      journal_text: "a".repeat(281),
    });
    expect(longJournal.success).toBe(false);
  });

  it("memvalidasi rentang query daily_logs maksimal 31 hari", () => {
    expect(
      dailyLogsQuerySchema.safeParse({ from: "2026-12-01", to: "2026-12-31" }).success,
    ).toBe(true);
    expect(
      dailyLogsQuerySchema.safeParse({ from: "2026-11-01", to: "2026-12-05" }).success,
    ).toBe(false);
    expect(
      dailyLogsQuerySchema.safeParse({ from: "2026-12-15", to: "2026-12-10" }).success,
    ).toBe(false);
  });

  it("menolak tugas tanpa judul atau jam >= 24", () => {
    expect(taskSchema.safeParse({ ...VALID_TASK, title: "   " }).success).toBe(false);
    expect(taskSchema.safeParse({ ...VALID_TASK, scheduled_hour: 24 }).success).toBe(
      false,
    );
  });

  it("memvalidasi konfirmasi hapus akun harus persis HAPUS", () => {
    expect(deleteUserDataSchema.safeParse({ confirm: "HAPUS" }).success).toBe(true);
    expect(deleteUserDataSchema.safeParse({ confirm: "hapus" }).success).toBe(false);
  });
});

describe("cms.ts", () => {
  it("menerima seluruh input skenario dari engine.fixture.json", () => {
    for (const entry of Object.values(fixture)) {
      expect(engineInputSchema.safeParse(entry.input).success).toBe(true);
    }
  });

  it("memvalidasi engine_constants (DEFAULT_CONSTANTS lolos; rentang/urutan salah ditolak)", () => {
    expect(engineConstantsSchema.safeParse(DEFAULT_CONSTANTS).success).toBe(true);

    // zona_puncak <= zona_stabil ditolak
    expect(
      engineConstantsSchema.safeParse({
        ...DEFAULT_CONSTANTS,
        zona_puncak: 40,
        zona_stabil: 50,
      }).success,
    ).toBe(false);

    // H di luar 1..12 ditolak
    expect(
      engineConstantsSchema.safeParse({ ...DEFAULT_CONSTANTS, H: 15 }).success,
    ).toBe(false);

    // R_harian_max > 100 ditolak
    expect(
      engineConstantsSchema.safeParse({ ...DEFAULT_CONSTANTS, R_harian_max: 120 })
        .success,
    ).toBe(false);

    // Nilai negatif ditolak
    expect(
      engineConstantsSchema.safeParse({ ...DEFAULT_CONSTANTS, B_dasar: -1 }).success,
    ).toBe(false);
  });

  it("memvalidasi CRUD CMS, app_config, admin logs query, dan patch user role", () => {
    expect(
      cmsRecoveryProtocolCreateSchema.safeParse({
        title: "Peregangan leher",
        category: "neck",
        sensor_type: "camera",
        duration_sec: 30,
        energy_boost: 12,
        steps: [{ text: "Tengok kanan", check: { type: "yaw" }, hold_sec: 3 }],
      }).success,
    ).toBe(true);

    expect(
      cmsCaffeinePresetCreateSchema.safeParse({
        name: "Kopi hitam",
        caffeine_mg: 95,
      }).success,
    ).toBe(true);

    expect(
      cmsScenarioCreateSchema.safeParse({
        slug: "begadang-ngopi-sore",
        name: "Begadang",
        payload: fixture.begadang.input,
      }).success,
    ).toBe(true);

    expect(
      cmsEnergyTipCreateSchema.safeParse({
        zone: "Kritis",
        factor: "kafein",
        template: "Kurangi kafein sore.",
        action: "caffeine_cutoff",
      }).success,
    ).toBe(true);

    expect(
      appConfigPatchSchema.safeParse({ key: "ai_timeout_ms", value: 1 }).success,
    ).toBe(true);
    expect(
      appConfigPatchSchema.safeParse({ key: "ai_timeout_ms", value: 0 }).success,
    ).toBe(false);

    expect(
      adminLogsQuerySchema.safeParse({ category: "ai", page: "2", pageSize: "50" })
        .success,
    ).toBe(true);
    expect(adminLogsQuerySchema.safeParse({ pageSize: 101 }).success).toBe(false);

    expect(
      adminUsersPatchSchema.safeParse({ id: VALID_UUID, role: "admin" }).success,
    ).toBe(true);
    expect(
      adminUsersPatchSchema.safeParse({ id: VALID_UUID, role: "superadmin" }).success,
    ).toBe(false);
  });
});

describe("ai/schemas.ts", () => {
  it("memvalidasi input & output POST /api/ai/schedule", () => {
    const validInput = {
      energyProfile: {
        wakeHour: 7,
        bedHour: 0,
        curve: Array.from({ length: 25 }, () => 60),
        peakHours: [7, 8],
        criticalHours: [22, 23],
      },
      tasks: [{ id: "t1", title: "Laporan", load: "heavy" as const }],
    };
    expect(aiScheduleInputSchema.safeParse(validInput).success).toBe(true);

    // Kurva bukan 25 titik ditolak
    expect(
      aiScheduleInputSchema.safeParse({
        ...validInput,
        energyProfile: { ...validInput.energyProfile, curve: [70, 60] },
      }).success,
    ).toBe(false);

    // Tugas kosong ditolak
    expect(
      aiScheduleInputSchema.safeParse({ ...validInput, tasks: [] }).success,
    ).toBe(false);

    // Output valid lolos, output berisi HTML ditolak
    expect(
      aiScheduleOutputSchema.safeParse({
        scheduledTasks: [{ id: "t1", hour: 8, reason: "Energi puncak" }],
        deferredTasks: [],
        note: "Istirahat cukup.",
      }).success,
    ).toBe(true);

    expect(
      aiScheduleOutputSchema.safeParse({
        scheduledTasks: [{ id: "t1", hour: 8, reason: "<script>alert(1)</script>" }],
        deferredTasks: [],
      }).success,
    ).toBe(false);
  });

  it("memvalidasi input & output POST /api/ai/insight", () => {
    const validInput = {
      zone: "Kritis" as const,
      metrics: {
        sleepHours: 5,
        targetSleepHours: 8,
        screenHours: 10,
        caffeineAtBed: 66,
        caffeineCutoff: 19,
        sleepReadiness: 70,
        avgEnergy: 35,
        energyAtBed: 4.3,
        heavyTaskCount: 2,
        factorTotals: { dasar: 40, layar: 15, tugas: 19, bising: 4.5, lelah: 5.1 },
      },
      journalText: "Agak mengantuk sore ini.",
    };
    expect(aiInsightInputSchema.safeParse(validInput).success).toBe(true);
    expect(
      aiInsightInputSchema.safeParse({ ...validInput, journalText: "x".repeat(281) })
        .success,
    ).toBe(false);
    expect(
      aiInsightInputSchema.safeParse({
        ...validInput,
        metrics: { ...validInput.metrics, sleepHours: 2 },
      }).success,
    ).toBe(false);

    expect(
      aiInsightOutputSchema.safeParse({
        headline: "Energi di zona Kritis",
        recommendation: "Ambil jeda 30 detik dan hentikan kopi setelah pukul 19.00.",
        suggestedAction: "recovery",
      }).success,
    ).toBe(true);

    expect(
      aiInsightOutputSchema.safeParse({
        headline: "<b>Bahaya</b>",
        recommendation: "Istirahat.",
        suggestedAction: "recovery",
      }).success,
    ).toBe(false);
  });

  it("memvalidasi input & output POST /api/ai/weekly-pattern", () => {
    const oneDay = {
      date: "2026-12-14",
      avgEnergy: 65,
      sleepHours: 7,
      screenHours: 8,
      caffeineMg: 150,
      lateCaffeine: false,
      heavyTaskCount: 2,
      recoveryCount: 1,
    };
    expect(
      aiWeeklyPatternInputSchema.safeParse({
        days: Array.from({ length: 7 }, () => oneDay),
      }).success,
    ).toBe(true);
    expect(
      aiWeeklyPatternInputSchema.safeParse({
        days: Array.from({ length: 6 }, () => oneDay),
      }).success,
    ).toBe(false);

    expect(
      aiWeeklyPatternOutputSchema.safeParse({
        patterns: [
          { factor: "Tidur", description: "Tidur kurang menurunkan energi pagi." },
          { factor: "Layar", description: "Layar malam menurunkan kesiapan tidur." },
          { factor: "Kafein", description: "Kopi sore memperpanjang kafein malam." },
        ],
        experiment: {
          title: "Geser kopi terakhir ke 14.00",
          description: "Coba selama 3 hari untuk melihat perubahan skor tidur.",
        },
      }).success,
    ).toBe(true);

    // Pola != 3 ditolak
    expect(
      aiWeeklyPatternOutputSchema.safeParse({
        patterns: [{ factor: "Tidur", description: "Satu pola saja." }],
        experiment: { title: "Uji", description: "Deskripsi." },
      }).success,
    ).toBe(false);
  });
});
