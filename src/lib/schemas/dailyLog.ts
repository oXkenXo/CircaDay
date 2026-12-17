import { z } from "zod";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import { isoDateSchema, isoTimestampSchema, taskSchema } from "./task";

export const decimalHourSchema = z
  .number({ error: "Jam harus berupa angka" })
  .min(0, "Jam minimal 0")
  .lt(24, "Jam harus kurang dari 24");

export const screenIntensitySchema = z.enum(["rendah", "sedang", "tinggi"], {
  error: "Intensitas layar harus rendah, sedang, atau tinggi",
});

export const mentalStateSchema = z.enum(["baik", "biasa", "tertekan"], {
  error: "Kondisi mental harus baik, biasa, atau tertekan",
});

export const noiseCategorySchema = z.enum(["Tenang", "Sedang", "Bising"], {
  error: "Kategori bising harus Tenang, Sedang, atau Bising",
});

export const caffeineEntrySchema = z.object({
  time: decimalHourSchema,
  mg: z
    .number()
    .min(0, "Takaran kafein tidak boleh negatif")
    .max(1000, "Takaran kafein maksimal 1000 mg"),
  name: z.string().trim().max(80).optional(),
});

export const recoveryKindSchema = z.enum(["session", "nap", "walk"]);
export type RecoveryEntryKind = z.infer<typeof recoveryKindSchema>;

export const recoveryEntrySchema = z.object({
  time: decimalHourSchema,
  boost: z
    .number()
    .min(0, "Bonus pemulihan tidak boleh negatif")
    .max(15, "Bonus pemulihan maksimal 15"),
  protocol_id: z.string().trim().min(1).max(64).optional(),
  verified: z.boolean().optional().default(true),
  kind: recoveryKindSchema.optional().default("session"),
  minutes: z
    .number()
    .int("Durasi aktivitas harus bilangan bulat")
    .min(1, "Durasi minimal 1 menit")
    .max(180, "Durasi maksimal 180 menit")
    .optional(),
});

export const dailyLogSchema = z.object({
  id: z.string().uuid("ID log harus berupa UUID yang valid").optional(),
  log_date: isoDateSchema,
  wake_hour: decimalHourSchema,
  sleep_hours: z
    .number({ error: "Durasi tidur wajib diisi" })
    .min(3, "Durasi tidur minimal 3 jam")
    .max(10, "Durasi tidur maksimal 10 jam"),
  screen_hours: z
    .number()
    .min(0, "Durasi layar minimal 0 jam")
    .max(24, "Durasi layar maksimal 24 jam")
    .default(0),
  screen_intensity: screenIntensitySchema.default("sedang"),
  target_bedtime: decimalHourSchema,
  screen_off_time: decimalHourSchema,
  mental_state: mentalStateSchema.default("biasa"),
  caffeine_entries: z.array(caffeineEntrySchema).max(20).default([]),
  recovery_entries: z
    .array(recoveryEntrySchema)
    .max(20)
    .default([])
    .refine(
      (entries) =>
        entries.reduce((sum, entry) => sum + entry.boost, 0) <=
        DEFAULT_CONSTANTS.R_harian_max,
      {
        message: `Total bonus pemulihan harian maksimal ${DEFAULT_CONSTANTS.R_harian_max}%`,
      },
    ),
  fatigue_score: z
    .number()
    .int("Indeks kelelahan harus bilangan bulat")
    .min(0, "Indeks kelelahan minimal 0")
    .max(100, "Indeks kelelahan maksimal 100")
    .nullable()
    .optional()
    .default(null),
  fatigue_time: decimalHourSchema.nullable().optional().default(null),
  noise_category: noiseCategorySchema.nullable().optional().default(null),
  noise_time: decimalHourSchema.nullable().optional().default(null),
  recovery_count: z.number().int().min(0).max(50).optional().default(0),
  avg_energy: z
    .number()
    .int()
    .min(0)
    .max(100)
    .nullable()
    .optional()
    .default(null),
  sleep_readiness: z
    .number()
    .int()
    .min(0)
    .max(100)
    .nullable()
    .optional()
    .default(null),
  journal_text: z
    .string()
    .max(280, "Jurnal maksimal 280 karakter")
    .nullable()
    .optional()
    .default(null),
  ai_insight: z.record(z.string(), z.unknown()).nullable().optional().default(null),
  updated_at: isoTimestampSchema,
});

export const dailyLogsQuerySchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
  })
  .superRefine((val, ctx) => {
    const start = Date.parse(`${val.from}T00:00:00Z`);
    const end = Date.parse(`${val.to}T00:00:00Z`);
    if (Number.isNaN(start) || Number.isNaN(end)) {
      ctx.addIssue({
        code: "custom",
        path: ["from"],
        message: "Tanggal tidak valid",
      });
      return;
    }
    if (end < start) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "Tanggal akhir tidak boleh sebelum tanggal awal",
      });
      return;
    }
    const diffDays = Math.floor((end - start) / (24 * 60 * 60 * 1000)) + 1;
    if (diffDays > 31) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "Rentang tanggal maksimal 31 hari",
      });
    }
  });

export const dailyLogsSyncSchema = z.object({
  logs: z
    .array(dailyLogSchema)
    .max(31, "Maksimal 31 log harian per permintaan")
    .default([]),
  tasks: z
    .array(taskSchema)
    .max(200, "Maksimal 200 tugas per permintaan")
    .default([]),
});

export const deleteUserDataSchema = z.object({
  confirm: z.literal("HAPUS", {
    error: 'Ketik "HAPUS" untuk mengonfirmasi penghapusan akun dan data',
  }),
});

export type DailyLogInput = z.input<typeof dailyLogSchema>;
export type DailyLogRecord = z.output<typeof dailyLogSchema>;
export type DailyLogsSyncInput = z.output<typeof dailyLogsSyncSchema>;
