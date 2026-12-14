import { describe, expect, it } from "vitest";
import { DEFAULT_ENERGY_TIPS, fallbackInsight } from "@/lib/ai/fallback/insight";
import { fallbackSchedule } from "@/lib/ai/fallback/schedule";
import { fallbackWeeklyPattern } from "@/lib/ai/fallback/weeklyPattern";
import {
  type AiInsightInput,
  aiInsightOutputSchema,
  type AiScheduleInput,
  aiScheduleOutputSchema,
  type AiWeeklyPatternInput,
  aiWeeklyPatternOutputSchema,
} from "@/lib/ai/schemas";
import {
  containsMedicalClaim,
  isAwakeWallHour,
  validateNoMedicalClaim,
  validateScheduleOutput,
} from "@/lib/ai/validate";
import { type EngineInput, simulate } from "@/lib/engine/engine";
import fixture from "@/lib/engine/engine.fixture.json";

type FixtureCase = { input: EngineInput };
const cases = fixture as unknown as Record<string, FixtureCase>;

function buildScheduleInput(
  engineInput: EngineInput,
  includeEngineInput: boolean,
): AiScheduleInput {
  const sim = simulate(engineInput);
  const peakHours = sim.rows
    .filter((r) => r.phase === "awake" && r.zone === "Puncak")
    .map((r) => Math.floor(r.clock));
  const criticalHours = sim.rows
    .filter((r) => r.phase === "awake" && r.zone === "Kritis")
    .map((r) => Math.floor(r.clock));

  const tasks =
    engineInput.tasks.length > 0
      ? engineInput.tasks.map((t, i) => ({
          id: `t-${i + 1}`,
          title: `Tugas ${t.load} #${i + 1}`,
          load: t.load,
        }))
      : [{ id: "t-1", title: "Tugas ringan default", load: "light" as const }];

  return {
    energyProfile: {
      wakeHour: engineInput.wakeHour,
      bedHour: engineInput.bedTime,
      curve: sim.E,
      peakHours: [...new Set(peakHours)],
      criticalHours: [...new Set(criticalHours)],
    },
    sensorMetrics: {
      ...(engineInput.fatigue ? { fatigueScore: engineInput.fatigue.score } : {}),
      ...(engineInput.noise ? { noiseCategory: engineInput.noise.category } : {}),
    },
    tasks,
    ...(includeEngineInput ? { engineInput } : {}),
  };
}

function buildInsightInput(engineInput: EngineInput): AiInsightInput {
  const sim = simulate(engineInput);
  const awakeRows = sim.rows.filter((r) => r.phase === "awake");
  const lastAwake = awakeRows[awakeRows.length - 1];
  const factorTotals = awakeRows.reduce(
    (acc, r) => {
      if (r.factors) {
        acc.dasar += r.factors.dasar;
        acc.layar += r.factors.layar;
        acc.tugas += r.factors.tugas;
        acc.bising += r.factors.bising;
        acc.lelah += r.factors.lelah;
      }
      return acc;
    },
    { dasar: 0, layar: 0, tugas: 0, bising: 0, lelah: 0 },
  );

  return {
    zone: lastAwake?.zone ?? "Stabil",
    metrics: {
      sleepHours: engineInput.sleepHours,
      targetSleepHours: engineInput.targetSleepHours,
      screenHours: engineInput.screenHours,
      caffeineAtBed: sim.caffeineAtBed,
      caffeineCutoff: sim.caffeineCutoff,
      sleepReadiness: sim.sleepReadiness,
      avgEnergy: sim.avgEnergy,
      energyAtBed: sim.energyAtBed,
      heavyTaskCount: engineInput.tasks.filter((t) => t.load === "heavy").length,
      ...(engineInput.fatigue ? { fatigueScore: engineInput.fatigue.score } : {}),
      ...(engineInput.noise ? { noiseCategory: engineInput.noise.category } : {}),
      factorTotals,
    },
  };
}

describe("validateScheduleOutput() (BACKEND.md 7.1 & 15)", () => {
  const sampleInput: AiScheduleInput = {
    energyProfile: {
      wakeHour: 7,
      bedHour: 1, // wrap lewat tengah malam
      curve: Array.from({ length: 25 }, () => 65),
      peakHours: [7, 8, 9],
      criticalHours: [23, 0],
    },
    tasks: [
      { id: "t1", title: "Laporan berat", load: "heavy" },
      { id: "t2", title: "Review sedang", load: "medium" },
    ],
  };

  it("isAwakeWallHour menangani wrap tengah malam dengan tepat", () => {
    expect(isAwakeWallHour(7, 7, 1)).toBe(true);
    expect(isAwakeWallHour(0, 7, 1)).toBe(true);
    expect(isAwakeWallHour(1, 7, 1)).toBe(false);
    expect(isAwakeWallHour(4, 7, 1)).toBe(false);
  });

  it("menerima output yang memenuhi semua aturan logika", () => {
    const err = validateScheduleOutput(sampleInput, {
      scheduledTasks: [
        { id: "t1", hour: 8, reason: "Zona puncak" },
        { id: "t2", hour: 0, reason: "Masih terjaga sebelum jam 01.00" },
      ],
      deferredTasks: [],
    });
    expect(err).toBeNull();
  });

  it("menolak ID ganda, ID hilang, ID asing, jam luar terjaga, jam bentrok, dan heavy di jam Kritis", () => {
    // ID ganda
    expect(
      validateScheduleOutput(sampleInput, {
        scheduledTasks: [{ id: "t1", hour: 8, reason: "Ok" }],
        deferredTasks: [
          { id: "t1", reason: "Ganda" },
          { id: "t2", reason: "Ditunda" },
        ],
      }),
    ).toBe("DUPLICATE_TASK_ID");

    // ID hilang
    expect(
      validateScheduleOutput(sampleInput, {
        scheduledTasks: [{ id: "t1", hour: 8, reason: "Ok" }],
        deferredTasks: [],
      }),
    ).toBe("MISSING_TASK_ID");

    // ID asing
    expect(
      validateScheduleOutput(sampleInput, {
        scheduledTasks: [
          { id: "t1", hour: 8, reason: "Ok" },
          { id: "t999", hour: 9, reason: "Asing" },
        ],
        deferredTasks: [{ id: "t2", reason: "Ditunda" }],
      }),
    ).toBe("UNKNOWN_TASK_ID");

    // Jam di luar fase terjaga (03.00 saat bangun 07.00 - tidur 01.00)
    expect(
      validateScheduleOutput(sampleInput, {
        scheduledTasks: [{ id: "t1", hour: 3, reason: "Tidur" }],
        deferredTasks: [{ id: "t2", reason: "Ditunda" }],
      }),
    ).toBe("HOUR_OUTSIDE_AWAKE");

    // Jam bentrok
    expect(
      validateScheduleOutput(sampleInput, {
        scheduledTasks: [
          { id: "t1", hour: 8, reason: "Ok" },
          { id: "t2", hour: 8, reason: "Bentrok" },
        ],
        deferredTasks: [],
      }),
    ).toBe("DUPLICATE_HOUR");

    // Tugas heavy di jam Kritis (23)
    expect(
      validateScheduleOutput(sampleInput, {
        scheduledTasks: [{ id: "t1", hour: 23, reason: "Kritis" }],
        deferredTasks: [{ id: "t2", reason: "Ditunda" }],
      }),
    ).toBe("HEAVY_IN_CRITICAL_HOUR");
  });
});

describe("fallbackSchedule() lulus outputSchema + validateLogic untuk semua kasus engine.fixture.json", () => {
  for (const [name, { input }] of Object.entries(cases)) {
    it(`${name} (dengan engineInput)`, () => {
      const req = buildScheduleInput(input, true);
      const out = fallbackSchedule(req);

      expect(aiScheduleOutputSchema.safeParse(out).success).toBe(true);
      expect(validateScheduleOutput(req, out)).toBeNull();
      // Deterministik
      expect(fallbackSchedule(req)).toEqual(out);
    });

    it(`${name} (tanpa engineInput / dari curve saja)`, () => {
      const req = buildScheduleInput(input, false);
      const out = fallbackSchedule(req);

      expect(aiScheduleOutputSchema.safeParse(out).success).toBe(true);
      expect(validateScheduleOutput(req, out)).toBeNull();
    });
  }

  it("kasus tepi: 20 tugas melampaui jam terjaga dan semua jam Kritis tetap valid", () => {
    const req: AiScheduleInput = {
      energyProfile: {
        wakeHour: 8,
        bedHour: 22,
        curve: Array.from({ length: 25 }, () => 18),
        peakHours: [],
        criticalHours: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21],
      },
      tasks: Array.from({ length: 20 }, (_, i) => ({
        id: `edge-${i + 1}`,
        title: `Tugas #${i + 1}`,
        load: i < 5 ? "heavy" : i < 12 ? "medium" : "light",
      })),
    };

    const out = fallbackSchedule(req);
    expect(aiScheduleOutputSchema.safeParse(out).success).toBe(true);
    expect(validateScheduleOutput(req, out)).toBeNull();
    // Tidak ada tugas heavy yang terjadwal saat semua jam Kritis
    const heavyIds = new Set(req.tasks.filter((t) => t.load === "heavy").map((t) => t.id));
    expect(out.scheduledTasks.some((s) => heavyIds.has(s.id))).toBe(false);
  });
});

describe("fallbackInsight() lulus outputSchema tanpa placeholder mentah", () => {
  for (const [name, { input }] of Object.entries(cases)) {
    it(name, () => {
      const req = buildInsightInput(input);
      const out = fallbackInsight(req);

      expect(aiInsightOutputSchema.safeParse(out).success).toBe(true);
      expect(out.recommendation).not.toMatch(/\{[^}]+\}/);
      expect(fallbackInsight(req)).toEqual(out);
    });
  }

  it("mengganti template yang memiliki placeholder tak dikenal dengan kalimat umum", () => {
    const req = buildInsightInput(cases.begadang.input);
    const out = fallbackInsight(req, [
      {
        zone: "Semua",
        factor: "kurang_tidur",
        template: "Nilai tidak dikenal {placeholder_asing} harus hilang.",
        action: "recovery",
      },
    ]);
    expect(aiInsightOutputSchema.safeParse(out).success).toBe(true);
    expect(out.recommendation).not.toMatch(/\{[^}]+\}/);
  });
});

describe("fallbackWeeklyPattern() lulus outputSchema", () => {
  it("menghasilkan tepat 3 pola dan 1 eksperimen yang deterministik", () => {
    const input: AiWeeklyPatternInput = {
      days: [
        { date: "2026-12-08", avgEnergy: 42, sleepHours: 5, screenHours: 10, caffeineMg: 300, lateCaffeine: true, heavyTaskCount: 3, recoveryCount: 0, noiseCategory: "Bising" },
        { date: "2026-12-09", avgEnergy: 48, sleepHours: 5.5, screenHours: 9.5, caffeineMg: 250, lateCaffeine: true, heavyTaskCount: 3, recoveryCount: 0, noiseCategory: "Sedang" },
        { date: "2026-12-10", avgEnergy: 51, sleepHours: 6, screenHours: 9, caffeineMg: 200, lateCaffeine: true, heavyTaskCount: 2, recoveryCount: 1, noiseCategory: "Sedang" },
        { date: "2026-12-11", avgEnergy: 68, sleepHours: 7.5, screenHours: 6, caffeineMg: 100, lateCaffeine: false, heavyTaskCount: 2, recoveryCount: 2, noiseCategory: "Tenang" },
        { date: "2026-12-12", avgEnergy: 74, sleepHours: 8, screenHours: 5.5, caffeineMg: 95, lateCaffeine: false, heavyTaskCount: 1, recoveryCount: 2, noiseCategory: "Tenang" },
        { date: "2026-12-13", avgEnergy: 79, sleepHours: 8, screenHours: 5, caffeineMg: 50, lateCaffeine: false, heavyTaskCount: 1, recoveryCount: 2, noiseCategory: "Tenang" },
        { date: "2026-12-14", avgEnergy: 72, sleepHours: 7.5, screenHours: 6.5, caffeineMg: 100, lateCaffeine: false, heavyTaskCount: 2, recoveryCount: 1, noiseCategory: "Tenang" },
      ],
    };

    const out = fallbackWeeklyPattern(input);
    expect(aiWeeklyPatternOutputSchema.safeParse(out).success).toBe(true);
    expect(out.patterns).toHaveLength(3);
    expect(fallbackWeeklyPattern(input)).toEqual(out);
  });

  it("tetap valid jika ketujuh hari memiliki avgEnergy identik", () => {
    const sameDay = {
      date: "2026-12-14",
      avgEnergy: 60,
      sleepHours: 7,
      screenHours: 7,
      caffeineMg: 100,
      lateCaffeine: false,
      heavyTaskCount: 1,
      recoveryCount: 1,
    };
    const out = fallbackWeeklyPattern({
      days: Array.from({ length: 7 }, (_, i) => ({
        ...sameDay,
        date: `2026-12-0${i + 1}`,
      })),
    });
    expect(aiWeeklyPatternOutputSchema.safeParse(out).success).toBe(true);
    expect(out.patterns).toHaveLength(3);
  });
});

describe("validateNoMedicalClaim() & containsMedicalClaim() (guard non-medis)", () => {
  it("mendeteksi klaim diagnosis, gangguan klinis, maupun anjuran obat/suplemen", () => {
    const unsafeSamples = [
      "Pola tidurmu mengarah ke diagnosis awal.",
      "Kemungkinan kamu mengalami insomnia yang perlu ditangani.",
      "Ini menunjukkan gejala depresi ringan.",
      "Coba minum obat tidur sebelum pukul 22.00.",
      "Konsumsi melatonin 5mg untuk membantu terlelap.",
      "Minum paracetamol bila kepala terasa berat.",
    ];

    for (const sample of unsafeSamples) {
      expect(containsMedicalClaim(sample)).toBe(true);
      expect(
        validateNoMedicalClaim({
          headline: "Ringkasan energi",
          recommendation: sample,
          suggestedAction: "recovery",
        }),
      ).toBe("MEDICAL_CLAIM_DETECTED");
    }

    expect(
      validateNoMedicalClaim({
        patterns: [
          { factor: "Tidur kurang", description: "Durasi istirahat pendek." },
          { factor: "Kafein sore", description: "Kemungkinan kamu mengalami insomnia." },
          { factor: "Layar malam", description: "Lepas layar terlalu larut." },
        ],
        experiment: {
          title: "Majukan batas kopi",
          description: "Berhenti minum kopi pukul 13.00.",
        },
      }),
    ).toBe("MEDICAL_CLAIM_DETECTED");
  });

  it("meloloskan saran kebiasaan harian non-medis dan rujukan netral ke tenaga kesehatan", () => {
    const safeSamples = [
      "Energi soremu menipis, coba tidur siang 20 menit sebelum pukul 14.00.",
      "Stres tugas berat membuatmu cepat lelah; sisakan jeda napas dan peregangan.",
      "Kurangi beban kerja agar tidak mendekati burnout.",
      "Jika keluhan berlanjut, konsultasikan dengan tenaga kesehatan profesional.",
      "Diskusikan dengan dokter jika rasa lelah terus mengganggu aktivitas.",
    ];

    for (const sample of safeSamples) {
      expect(containsMedicalClaim(sample)).toBe(false);
      expect(validateNoMedicalClaim({ recommendation: sample })).toBeNull();
    }

    for (const tip of DEFAULT_ENERGY_TIPS) {
      expect(validateNoMedicalClaim(tip)).toBeNull();
    }
  });
});
