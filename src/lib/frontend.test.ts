import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, toEngineInput } from "@/lib/adapters/toEngineInput";
import { hashRequestPayload } from "@/lib/ai/client";
import { recommendCaffeinePlan } from "@/lib/caffeinePlan";
import { generateDemoSeed } from "@/lib/demo/seed";
import { caffeineCutoff, simulate } from "@/lib/engine/engine";
import {
  describeRedZoneOnset,
  formatHour,
  formatMg,
  formatPct,
  summarizeBattery,
} from "@/lib/format";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import { createPasswordChangeSchema, displayNameSchema } from "@/lib/schemas/account";
import type { TaskRecord } from "@/lib/schemas/task";
import { computeFatigueFromFrames, extractHeadAngles } from "@/lib/sensors/fatigue";
import { classifyNoiseDbfs, computeDbfs, medianNumber } from "@/lib/sensors/noise";
import { isStepConditionMet } from "@/lib/sensors/recoveryVerify";

describe("format.ts & ringkasan teks baterai", () => {
  it("formatHour, formatPct, formatMg memakai konvensi Indonesia", () => {
    expect(formatHour(16.5)).toBe("16.30");
    expect(formatHour(23.75)).toBe("23.45");
    expect(formatHour(0)).toBe("00.00");
    expect(formatPct(4.3, 1)).toBe("4,3%");
    expect(formatMg(66.4)).toBe("66 mg");
  });

  it("summarizeBattery menghasilkan ringkasan zona yang lengkap dan berakhiran jam tidur", () => {
    const seed = generateDemoSeed("2026-12-14");
    const todayLog = seed.logs["2026-12-14"];
    const todayTasks = seed.tasks.filter((t) => t.log_date === "2026-12-14");
    const sim = simulate(toEngineInput(todayLog, todayTasks, DEFAULT_PROFILE));
    const text = summarizeBattery(sim, todayLog.target_bedtime);

    expect(text).toContain("Segar");
    expect(text).toContain("kehabisan");
    expect(text).toContain("tidur 00.00.");
  });
});

describe("toEngineInput() adapter", () => {
  it("memetakan snake_case ke camelCase dan mengecualikan tugas deferred", () => {
    const log: DailyLogRecord = {
      log_date: "2026-12-14",
      wake_hour: 7,
      sleep_hours: 6,
      screen_hours: 8,
      screen_intensity: "tinggi",
      target_bedtime: 23,
      screen_off_time: 22.5,
      mental_state: "tertekan",
      caffeine_entries: [{ time: 9, mg: 100 }],
      recovery_entries: [{ time: 14, boost: 6, verified: true, kind: "session" }],
      fatigue_score: 50,
      fatigue_time: 10,
      noise_category: "Sedang",
      noise_time: 13,
      recovery_count: 1,
      avg_energy: null,
      sleep_readiness: null,
      journal_text: null,
      ai_insight: null,
      updated_at: "2026-12-14T08:00:00.000Z",
    };
    const tasks: TaskRecord[] = [
      {
        id: "550e8400-e29b-41d4-a716-446655440001",
        log_date: "2026-12-14",
        title: "Aktif",
        mental_load: "heavy",
        scheduled_hour: 9,
        is_completed: false,
        is_deferred: false,
        updated_at: "2026-12-14T08:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440002",
        log_date: "2026-12-14",
        title: "Digeser",
        mental_load: "heavy",
        scheduled_hour: null,
        is_completed: false,
        is_deferred: true,
        updated_at: "2026-12-14T08:00:00.000Z",
      },
    ];

    const inp = toEngineInput(log, tasks, {
      chronotype: "night",
      caffeineSensitivity: "tinggi",
      targetSleepHours: 7.5,
    });

    expect(inp.wakeHour).toBe(7);
    expect(inp.bedTime).toBe(23);
    expect(inp.chronotype).toBe("night");
    expect(inp.caffeineSensitivity).toBe("tinggi");
    expect(inp.targetSleepHours).toBe(7.5);
    expect(inp.tasks).toEqual([{ hour: 9, load: "heavy" }]);
    expect(inp.noise).toEqual({ time: 13, category: "Sedang" });
    expect(inp.fatigue).toEqual({ time: 10, score: 50 });
  });
});

describe("generateDemoSeed() (FR-32)", () => {
  it("deterministik 100% dan hari terakhir cocok dengan skenario Begadang Tabel 8", () => {
    const a = generateDemoSeed("2026-12-14");
    const b = generateDemoSeed("2026-12-14");
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(Object.keys(a.logs)).toHaveLength(7);

    const todayLog = a.logs["2026-12-14"];
    const todayTasks = a.tasks.filter((t) => t.log_date === "2026-12-14");
    const sim = simulate(toEngineInput(todayLog, todayTasks, DEFAULT_PROFILE));
    expect(sim.energyAtBed).toBeCloseTo(4.3, 1);
    expect(sim.sleepReadiness).toBeCloseTo(70, 0);
  });
});

describe("hashRequestPayload() cache AI", () => {
  it("menghasilkan kunci deterministik untuk payload sama dan berbeda untuk payload beda", () => {
    const k1 = hashRequestPayload("insight", { zone: "Kritis", a: 1 });
    const k2 = hashRequestPayload("insight", { zone: "Kritis", a: 1 });
    const k3 = hashRequestPayload("insight", { zone: "Puncak", a: 1 });
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });
});

describe("Sensor lokal: noise.ts, fatigue.ts, recoveryVerify.ts", () => {
  it("classifyNoiseDbfs memetakan ambang -50 dan -35 dBFS dengan benar", () => {
    expect(classifyNoiseDbfs(-60)).toBe("Tenang");
    expect(classifyNoiseDbfs(-50)).toBe("Sedang");
    expect(classifyNoiseDbfs(-35)).toBe("Sedang");
    expect(classifyNoiseDbfs(-25)).toBe("Bising");
    expect(medianNumber([-60, -40, -50])).toBe(-50);
    expect(computeDbfs(new Float32Array([0, 0, 0]))).toBe(-100);
    expect(computeDbfs(new Float32Array([0.5, -0.5]))).toBeGreaterThan(-10);
  });

  it("computeFatigueFromFrames menolak bila wajah < 70% frame dan menghitung 0–100 bila valid", () => {
    const invalid = computeFatigueFromFrames([
      { faceDetected: true, eyeBlinkAvg: 0.2, eyeSquintAvg: 0.1, browDownAvg: 0.1, jawOpen: 0 },
      { faceDetected: false, eyeBlinkAvg: 0, eyeSquintAvg: 0, browDownAvg: 0, jawOpen: 0 },
      { faceDetected: false, eyeBlinkAvg: 0, eyeSquintAvg: 0, browDownAvg: 0, jawOpen: 0 },
    ]);
    expect(invalid.valid).toBe(false);

    const valid = computeFatigueFromFrames(
      Array.from({ length: 10 }, (_, i) => ({
        faceDetected: true,
        eyeBlinkAvg: i % 2 === 0 ? 0.8 : 0.1,
        eyeSquintAvg: 0.4,
        browDownAvg: 0.3,
        jawOpen: i === 5 ? 0.7 : 0.1,
      })),
      10,
    );
    expect(valid.valid).toBe(true);
    expect(valid.score).toBeGreaterThanOrEqual(0);
    expect(valid.score).toBeLessThanOrEqual(100);

    const fresh = computeFatigueFromFrames(
      Array.from({ length: 12 }, () => ({
        faceDetected: true,
        eyeBlinkAvg: 0.08,
        eyeSquintAvg: 0.04,
        browDownAvg: 0.03,
        jawOpen: 0.02,
      })),
      10,
    );
    expect(fresh.valid).toBe(true);
    expect(fresh.score).toBeLessThan(25);

    const tired = computeFatigueFromFrames(
      Array.from({ length: 12 }, () => ({
        faceDetected: true,
        eyeBlinkAvg: 0.36,
        eyeSquintAvg: 0.26,
        browDownAvg: 0.18,
        jawOpen: 0.05,
      })),
      10,
    );
    expect(tired.valid).toBe(true);
    expect(tired.score).toBeGreaterThanOrEqual(35);
  });

  it("extractHeadAngles menghasilkan yaw/pitch sesuai arah kamera depan", () => {
    const deg30 = Math.PI / 6;
    const sin30 = Math.sin(deg30);
    const cos30 = Math.cos(deg30);

    // Menoleh kanan (r02 < 0, r22 > 0)
    const turnRight = [
      cos30, 0, sin30, 0,
      0, 1, 0, 0,
      -sin30, 0, cos30, 0,
      0, 0, 0, 1,
    ];
    expect(extractHeadAngles(turnRight).yawDeg).toBeGreaterThan(20);

    // Menoleh kiri (r02 > 0, r22 > 0)
    const turnLeft = [
      cos30, 0, -sin30, 0,
      0, 1, 0, 0,
      sin30, 0, cos30, 0,
      0, 0, 0, 1,
    ];
    expect(extractHeadAngles(turnLeft).yawDeg).toBeLessThan(-20);

    // Menunduk (r12 < 0, r22 > 0)
    const nodDown = [
      1, 0, 0, 0,
      0, cos30, sin30, 0,
      0, -sin30, cos30, 0,
      0, 0, 0, 1,
    ];
    expect(extractHeadAngles(nodDown).pitchDeg).toBeGreaterThan(20);
  });

  it("isStepConditionMet memverifikasi yaw, pitch, blendshape, mic_exhale, dan mode manual", () => {
    expect(
      isStepConditionMet(
        { text: "Kanan", check: { type: "yaw", min_deg: 20 }, hold_sec: 3 },
        { yawDeg: 25 },
        false,
      ),
    ).toBe(true);
    expect(
      isStepConditionMet(
        { text: "Kanan", check: { type: "yaw", min_deg: 20 }, hold_sec: 3 },
        { yawDeg: 10 },
        false,
      ),
    ).toBe(false);
    expect(
      isStepConditionMet(
        { text: "Lirik", check: { type: "blendshape", name: "eyeLookOut", min: 0.5 }, hold_sec: 2 },
        { blendshapes: { eyeLookOutLeft: 0.6, eyeLookOutRight: 0.6 } },
        false,
      ),
    ).toBe(true);
    expect(
      isStepConditionMet(
        { text: "Lirik konjugat", check: { type: "blendshape", name: "eyeLookOut", min: 0.5 }, hold_sec: 2 },
        { blendshapes: { eyeLookOutLeft: 0.7, eyeLookOutRight: 0.05 } },
        false,
      ),
    ).toBe(true);
    expect(
      isStepConditionMet(
        { text: "Pejamkan kedua mata", check: { type: "blendshape", name: "eyeBlink", min: 0.7 }, hold_sec: 5 },
        { blendshapes: { eyeBlinkLeft: 0.8, eyeBlinkRight: 0.1 } },
        false,
      ),
    ).toBe(false);
    expect(
      isStepConditionMet(
        { text: "Hembus", check: { type: "mic_exhale", min_db_above_baseline: 10 }, hold_sec: 4 },
        { micDbfs: -38, micBaselineDbfs: -52, micExhaleSustained: true },
        false,
      ),
    ).toBe(true);
    expect(
      isStepConditionMet(
        { text: "Hembus lonjakan", check: { type: "mic_exhale", min_db_above_baseline: 10 }, hold_sec: 4 },
        { micDbfs: -38, micBaselineDbfs: -52, micExhaleSustained: false },
        false,
      ),
    ).toBe(false);
    expect(
      isStepConditionMet(
        { text: "Kanan", check: { type: "yaw", min_deg: 20 }, hold_sec: 3 },
        {},
        true,
      ),
    ).toBe(true);
  });
});

describe("Skema edit akun (FRONTEND.md 8.6.1)", () => {
  it("displayNameSchema menerima huruf beraksen, spasi, titik, tanda hubung, apostrof, dan menolak karakter terlarang/terlalu panjang", () => {
    expect(displayNameSchema.safeParse("  Raka   Pratama  ").data).toBe("Raka Pratama");
    expect(displayNameSchema.safeParse("Siti O'Connor-Alférez.").success).toBe(true);
    expect(displayNameSchema.safeParse("").success).toBe(false);
    expect(displayNameSchema.safeParse("   ").success).toBe(false);
    expect(displayNameSchema.safeParse("a".repeat(25)).success).toBe(false);
    expect(displayNameSchema.safeParse("<script>").success).toBe(false);
    expect(displayNameSchema.safeParse("Raka ✨").success).toBe(false);
  });

  it("createPasswordChangeSchema memvalidasi panjang, kesamaan dengan sandi lama, email, dan konfirmasi", () => {
    const schema = createPasswordChangeSchema("raka.pratama@example.com");

    expect(
      schema.safeParse({
        currentPassword: "oldpassword1",
        newPassword: "newpassword99",
        confirmPassword: "newpassword99",
      }).success,
    ).toBe(true);

    // Terlalu pendek
    expect(
      schema.safeParse({
        currentPassword: "oldpassword1",
        newPassword: "short",
        confirmPassword: "short",
      }).success,
    ).toBe(false);

    // Sama dengan kata sandi lama
    expect(
      schema.safeParse({
        currentPassword: "oldpassword1",
        newPassword: "oldpassword1",
        confirmPassword: "oldpassword1",
      }).success,
    ).toBe(false);

    // Mengandung bagian depan email
    expect(
      schema.safeParse({
        currentPassword: "oldpassword1",
        newPassword: "raka.pratama2027",
        confirmPassword: "raka.pratama2027",
      }).success,
    ).toBe(false);

    // Konfirmasi tidak cocok
    expect(
      schema.safeParse({
        currentPassword: "oldpassword1",
        newPassword: "newpassword99",
        confirmPassword: "newpassword98",
      }).success,
    ).toBe(false);
  });
});

describe("recommendCaffeinePlan() (saran takaran & jam kafein)", () => {
  it("menyarankan 2 slot sebelum batas kopi untuk sensitivitas normal dan menjaga sisa tidur <= 50 mg", () => {
    const cutoff = caffeineCutoff(0, 5, 100);
    const plan = recommendCaffeinePlan({
      wakeHour: 7,
      bedTime: 0,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      caffeineCutoff: cutoff,
      caffeineAtBed: 0,
      halfLifeEff: 5,
      entries: [],
    });

    expect(plan.status).toBe("available");
    expect(plan.dailyMaxMg).toBe(200);
    expect(plan.slots).toHaveLength(2);
    expect(plan.slots[0].time).toBe(8.5);
    expect(plan.slots[1].time).toBe(12.5);
    expect(plan.slots.reduce((s, x) => s + x.mg, 0)).toBeLessThanOrEqual(200);
    expect(plan.summary).not.toMatch(/!|optimal|maksimalkan|dosis/i);

    const sim = simulate({
      wakeHour: 7,
      bedTime: 0,
      sleepHours: 8,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      mentalState: "biasa",
      screenHours: 6,
      screenIntensity: "sedang",
      screenOffTime: 22,
      caffeine: plan.slots.map((s) => ({ time: s.time, mg: s.mg })),
      tasks: [],
      recovery: [],
      noise: null,
      fatigue: null,
    });
    expect(sim.caffeineAtBed).toBeLessThanOrEqual(50);
  });

  it("membatasi 120 mg dan maksimal 1 slot untuk sensitivitas tinggi", () => {
    const cutoff = caffeineCutoff(23, 7, 100);
    const plan = recommendCaffeinePlan({
      wakeHour: 7,
      bedTime: 23,
      chronotype: "normal",
      caffeineSensitivity: "tinggi",
      caffeineCutoff: cutoff,
      caffeineAtBed: 0,
      halfLifeEff: 7,
      entries: [],
    });

    expect(plan.dailyMaxMg).toBe(120);
    expect(plan.slots.length).toBeLessThanOrEqual(1);
    expect(plan.slots[0]?.mg).toBeLessThanOrEqual(120);
  });

  it("menggeser slot 1 menjadi 1 jam sebelum tugas berat pertama", () => {
    const cutoff = caffeineCutoff(0, 5, 100);
    const plan = recommendCaffeinePlan({
      wakeHour: 7,
      bedTime: 0,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      caffeineCutoff: cutoff,
      caffeineAtBed: 0,
      halfLifeEff: 5,
      entries: [],
      tasks: [{ mental_load: "heavy", scheduled_hour: 9 }],
    });

    expect(plan.slots[0]?.time).toBe(8);
    expect(plan.slots[0]?.reason).toBe("1 jam sebelum tugas berat");
  });

  it("melaporkan over_sleep_limit tanpa slot tambahan jika sisa tidur > 50 mg", () => {
    const plan = recommendCaffeinePlan({
      wakeHour: 7,
      bedTime: 0,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      caffeineCutoff: 19,
      caffeineAtBed: 66,
      halfLifeEff: 5,
      entries: [
        { time: 8, mg: 150 },
        { time: 16, mg: 150 },
      ],
    });

    expect(plan.status).toBe("over_sleep_limit");
    expect(plan.slots).toHaveLength(0);
    expect(plan.summary).not.toMatch(/!|optimal|maksimalkan|dosis/i);
  });
});

describe("describeRedZoneOnset() (jam mulai zona merah + penyebab)", () => {
  it("mengembalikan pesan aman saat tidak ada jam Kehabisan sampai tidur", () => {
    const healthy = simulate({
      wakeHour: 6,
      bedTime: 22,
      sleepHours: 8,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      mentalState: "baik",
      screenHours: 3,
      screenIntensity: "rendah",
      screenOffTime: 21,
      caffeine: [{ time: 8, mg: 100 }],
      tasks: [],
      recovery: [{ time: 13, boost: 12 }],
      noise: null,
      fatigue: null,
    });

    const info = describeRedZoneOnset(healthy, 22);
    expect(healthy.energyAtBed).toBeGreaterThanOrEqual(20);
    expect(info.firstCriticalClock).toBeNull();
    expect(info.bracketSpan).toBeNull();
    expect(info.sentence).toBe("Energimu aman sampai tidur.");
  });

  it("menjelaskan jam mulai dan penyebab penguras terbesar pada skenario begadang", () => {
    const seed = generateDemoSeed("2026-12-14");
    const todayLog = seed.logs["2026-12-14"];
    const todayTasks = seed.tasks.filter((t) => t.log_date === "2026-12-14");
    const sim = simulate(toEngineInput(todayLog, todayTasks, DEFAULT_PROFILE));

    const info = describeRedZoneOnset(sim, todayLog.target_bedtime);
    expect(info.firstCriticalClock).toBe(16);
    expect(info.bracketSpan).toEqual({ startIdx: 9, endIdx: 16 });
    expect(info.sentence).toContain("Mulai Kehabisan sejak 16.00");
    expect(info.sentence).toContain("terkuras");
  });

  it("mendeteksi kopi sebelumnya yang habis efeknya saat masuk zona Kehabisan malam", () => {
    const cafDrop = simulate({
      wakeHour: 7,
      bedTime: 0,
      sleepHours: 4.5,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "rendah",
      mentalState: "biasa",
      screenHours: 6,
      screenIntensity: "rendah",
      screenOffTime: 23,
      caffeine: [{ time: 8, mg: 150 }],
      tasks: [
        { hour: 9, load: "heavy" },
        { hour: 13, load: "medium" },
      ],
      recovery: [],
      noise: null,
      fatigue: null,
    });

    const info = describeRedZoneOnset(cafDrop, 0);
    expect(info.firstCriticalClock).not.toBeNull();
    expect(info.bracketSpan).not.toBeNull();
    expect(info.sentence).toContain("Mulai Kehabisan sejak");
    expect(info.sentence).toContain("setelah kopi terakhir habis efeknya");
  });
});
