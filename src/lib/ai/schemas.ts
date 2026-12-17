import { z } from "zod";
import { engineInputSchema, suggestedActionSchema } from "@/lib/schemas/cms";
import { decimalHourSchema, noiseCategorySchema } from "@/lib/schemas/dailyLog";
import { isoDateSchema, mentalLoadSchema } from "@/lib/schemas/task";

const HTML_TAG_REGEX = /<\/?[a-z][^>]*>/i;

function safeAiText(maxLen: number, label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(maxLen, `${label} maksimal ${maxLen} karakter`)
    .refine((val) => !HTML_TAG_REGEX.test(val), {
      message: `${label} tidak boleh mengandung tag HTML`,
    });
}

// =====================================================================
// 7.1 POST /api/ai/schedule (FR-25)
// =====================================================================

export const aiScheduleInputSchema = z.object({
  energyProfile: z.object({
    wakeHour: decimalHourSchema,
    bedHour: decimalHourSchema,
    curve: z
      .array(z.number().min(0).max(100))
      .length(25, "Kurva energi harus berisi tepat 25 titik"),
    peakHours: z.array(z.number().int().min(0).max(23)).max(24),
    criticalHours: z.array(z.number().int().min(0).max(23)).max(24),
  }),
  sensorMetrics: z
    .object({
      fatigueScore: z.number().min(0).max(100).optional(),
      noiseCategory: noiseCategorySchema.optional(),
    })
    .optional(),
  tasks: z
    .array(
      z.object({
        id: z.string().trim().min(1, "ID tugas wajib diisi").max(64),
        title: z
          .string()
          .trim()
          .min(1, "Judul tugas wajib diisi")
          .max(120, "Judul tugas maksimal 120 karakter"),
        load: mentalLoadSchema,
      }),
    )
    .min(1, "Minimal 1 tugas untuk dijadwalkan")
    .max(20, "Maksimal 20 tugas per permintaan"),
  /** Opsional: jika disertakan klien, fallback lokal memakai simulate() dari engine.ts secara penuh. */
  engineInput: engineInputSchema.optional(),
});

export const aiScheduleOutputSchema = z.object({
  scheduledTasks: z.array(
    z.object({
      id: z.string().min(1),
      hour: z.number().int().min(0).max(23),
      reason: safeAiText(120, "Alasan jadwal"),
    }),
  ),
  deferredTasks: z.array(
    z.object({
      id: z.string().min(1),
      reason: safeAiText(120, "Alasan penundaan"),
    }),
  ),
  note: safeAiText(240, "Catatan").optional(),
});

export type AiScheduleInput = z.infer<typeof aiScheduleInputSchema>;
export type AiScheduleOutput = z.infer<typeof aiScheduleOutputSchema>;

export const AI_SCHEDULE_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    scheduledTasks: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          hour: { type: "INTEGER" },
          reason: { type: "STRING" },
        },
        required: ["id", "hour", "reason"],
      },
    },
    deferredTasks: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          reason: { type: "STRING" },
        },
        required: ["id", "reason"],
      },
    },
    note: { type: "STRING" },
  },
  required: ["scheduledTasks", "deferredTasks"],
} as const;

// =====================================================================
// 7.2 POST /api/ai/insight (FR-26)
// =====================================================================

export const energyZoneSchema = z.enum(["Puncak", "Stabil", "Rendah", "Kritis"]);

export const aiInsightInputSchema = z.object({
  zone: energyZoneSchema,
  metrics: z.object({
    sleepHours: z.number().min(3, "Durasi tidur minimal 3 jam").max(10, "Durasi tidur maksimal 10 jam"),
    targetSleepHours: z.number().min(5, "Target tidur minimal 5 jam").max(10, "Target tidur maksimal 10 jam"),
    screenHours: z.number().min(0, "Durasi layar tidak boleh negatif").max(24, "Durasi layar maksimal 24 jam"),
    caffeineAtBed: z.number().min(0, "Kadar kafein tidak boleh negatif").max(2000, "Kadar kafein maksimal 2000 mg"),
    caffeineCutoff: decimalHourSchema,
    sleepReadiness: z.number().min(0, "Kesiapan tidur minimal 0").max(100, "Kesiapan tidur maksimal 100"),
    avgEnergy: z.number().min(0, "Rata-rata energi minimal 0").max(100, "Rata-rata energi maksimal 100"),
    energyAtBed: z.number().min(0, "Energi saat tidur minimal 0").max(100, "Energi saat tidur maksimal 100"),
    heavyTaskCount: z.number().int("Jumlah tugas harus bilangan bulat").min(0, "Jumlah tugas tidak boleh negatif").max(50, "Jumlah tugas maksimal 50"),
    fatigueScore: z.number().min(0, "Skor kelelahan minimal 0").max(100, "Skor kelelahan maksimal 100").optional(),
    noiseCategory: noiseCategorySchema.optional(),
    factorTotals: z.object({
      dasar: z.number().min(0, "Nilai faktor tidak boleh negatif"),
      layar: z.number().min(0, "Nilai faktor tidak boleh negatif"),
      tugas: z.number().min(0, "Nilai faktor tidak boleh negatif"),
      bising: z.number().min(0, "Nilai faktor tidak boleh negatif"),
      lelah: z.number().min(0, "Nilai faktor tidak boleh negatif"),
    }),
  }),
  journalText: z
    .string()
    .trim()
    .max(280, "Teks jurnal maksimal 280 karakter")
    .optional(),
});

export const aiInsightOutputSchema = z.object({
  headline: safeAiText(60, "Headline"),
  recommendation: safeAiText(240, "Rekomendasi"),
  suggestedAction: suggestedActionSchema,
});

export type AiInsightInput = z.infer<typeof aiInsightInputSchema>;
export type AiInsightOutput = z.infer<typeof aiInsightOutputSchema>;

export const AI_INSIGHT_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    headline: { type: "STRING" },
    recommendation: { type: "STRING" },
    suggestedAction: {
      type: "STRING",
      enum: ["recovery", "caffeine_cutoff", "screen_off", "reschedule", "nap"],
    },
  },
  required: ["headline", "recommendation", "suggestedAction"],
} as const;

// =====================================================================
// 7.3 POST /api/ai/weekly-pattern (FR-27)
// =====================================================================

export const weeklyDayInputSchema = z.object({
  date: isoDateSchema,
  avgEnergy: z.number().min(0).max(100),
  sleepHours: z.number().min(3, "Durasi tidur minimal 3 jam").max(10, "Durasi tidur maksimal 10 jam"),
  screenHours: z.number().min(0).max(24),
  caffeineMg: z.number().min(0).max(2000),
  lateCaffeine: z.boolean(),
  heavyTaskCount: z.number().int().min(0).max(50),
  recoveryCount: z.number().int().min(0).max(50),
  noiseCategory: noiseCategorySchema.optional(),
  fatigueScore: z.number().min(0).max(100).optional(),
});

export const aiWeeklyPatternInputSchema = z.object({
  days: z
    .array(weeklyDayInputSchema)
    .length(7, "Analisis pola mingguan membutuhkan tepat 7 hari"),
});

export const aiWeeklyPatternOutputSchema = z.object({
  patterns: z
    .array(
      z.object({
        factor: safeAiText(40, "Faktor"),
        description: safeAiText(160, "Deskripsi pola"),
      }),
    )
    .length(3, "Harus terdapat tepat 3 pola"),
  experiment: z.object({
    title: safeAiText(60, "Judul eksperimen"),
    description: safeAiText(200, "Deskripsi eksperimen"),
  }),
});

export type AiWeeklyPatternInput = z.infer<typeof aiWeeklyPatternInputSchema>;
export type AiWeeklyPatternOutput = z.infer<typeof aiWeeklyPatternOutputSchema>;

export const AI_WEEKLY_PATTERN_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    patterns: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          factor: { type: "STRING" },
          description: { type: "STRING" },
        },
        required: ["factor", "description"],
      },
    },
    experiment: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        description: { type: "STRING" },
      },
      required: ["title", "description"],
    },
  },
  required: ["patterns", "experiment"],
} as const;
