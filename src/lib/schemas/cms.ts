import { z } from "zod";
import {
  decimalHourSchema,
  mentalStateSchema,
  noiseCategorySchema,
  screenIntensitySchema,
} from "./dailyLog";
import { isoDateSchema, mentalLoadSchema } from "./task";

export const CMS_RESOURCES = [
  "recovery-protocols",
  "caffeine-presets",
  "scenarios",
  "energy-tips",
  "app-config",
] as const;

export type CmsResource = (typeof CMS_RESOURCES)[number];
export const cmsResourceSchema = z.enum(CMS_RESOURCES);

export const chronotypeSchema = z.enum(["morning", "normal", "night"]);
export const caffeineSensitivitySchema = z.enum(["rendah", "normal", "tinggi"]);

/** Cermin EngineInput di src/lib/engine/engine.ts (dipakai untuk cms_scenarios.payload). */
export const engineInputSchema = z.object({
  wakeHour: decimalHourSchema,
  bedTime: decimalHourSchema,
  sleepHours: z.number().min(3, "Durasi tidur minimal 3 jam").max(10, "Durasi tidur maksimal 10 jam"),
  targetSleepHours: z.number().min(5).max(10),
  chronotype: chronotypeSchema,
  caffeineSensitivity: caffeineSensitivitySchema,
  mentalState: mentalStateSchema,
  screenHours: z.number().min(0).max(24),
  screenIntensity: screenIntensitySchema,
  screenOffTime: decimalHourSchema,
  caffeine: z
    .array(
      z.object({
        time: decimalHourSchema,
        mg: z.number().min(0).max(1000),
      }),
    )
    .max(20),
  tasks: z
    .array(
      z.object({
        hour: z.number().int().min(0).max(23).nullable(),
        load: mentalLoadSchema,
      }),
    )
    .max(50),
  recovery: z
    .array(
      z.object({
        time: decimalHourSchema,
        boost: z.number().min(0).max(15),
      }),
    )
    .max(20),
  noise: z
    .object({
      time: decimalHourSchema,
      category: noiseCategorySchema,
    })
    .nullable(),
  fatigue: z
    .object({
      time: decimalHourSchema,
      score: z.number().min(0).max(100),
    })
    .nullable(),
});

const nonNeg = z.number().min(0, "Nilai tidak boleh negatif");

/** Validasi rentang konstanta mesin energi (BACKEND.md 7.7, FR-38). */
export const engineConstantsSchema = z
  .object({
    k_tidur: nonNeg.max(50),
    E0_min: nonNeg.max(100),
    B_dasar: nonNeg.max(20),
    P_sirk: nonNeg.max(20),
    P_larut: nonNeg.max(20),
    dip_start: z.number().int().min(0).max(23),
    dip_len: z.number().int().min(0).max(12),
    late_start: z.number().int().min(0).max(23),
    late_len: z.number().int().min(0).max(12),
    w_layar: nonNeg.max(10),
    I_layar: z.object({
      rendah: nonNeg.max(10),
      sedang: nonNeg.max(10),
      tinggi: nonNeg.max(10),
    }),
    w_tugas: z.object({
      light: nonNeg.max(20),
      medium: nonNeg.max(20),
      heavy: nonNeg.max(20),
    }),
    P_bising: z.object({
      Tenang: nonNeg.max(10),
      Sedang: nonNeg.max(10),
      Bising: nonNeg.max(10),
    }),
    dur_bising: z.number().int().min(0).max(12),
    w_lelah: nonNeg.max(1),
    dur_lelah: z.number().int().min(0).max(12),
    H: z.number().min(1, "Waktu paruh kafein minimal 1 jam").max(12, "Waktu paruh kafein maksimal 12 jam"),
    s_k: z.object({
      rendah: z.number().gt(0).max(5),
      normal: z.number().gt(0).max(5),
      tinggi: z.number().gt(0).max(5),
    }),
    w_kafein: nonNeg.max(1),
    cap_kafein: nonNeg.max(20),
    rasio_kafein: nonNeg.max(1),
    R_nap: nonNeg.max(5),
    R_nap_max: nonNeg.max(50),
    R_harian_max: nonNeg.max(100, "R_harian_max maksimal 100"),
    R_tidur: nonNeg.max(50),
    q_min_kafein: z.number().gt(0).max(2000),
    q_max_turun: nonNeg.max(1),
    w_kt: nonNeg.max(5),
    P_layar_30: nonNeg.max(100),
    P_layar_0: nonNeg.max(100),
    m_mental: z.object({
      baik: nonNeg.max(5),
      biasa: nonNeg.max(5),
      tertekan: nonNeg.max(5),
    }),
    shift: z.object({
      morning: z.number().int().min(-6).max(6),
      normal: z.number().int().min(-6).max(6),
      night: z.number().int().min(-6).max(6),
    }),
    zona_puncak: nonNeg.max(100),
    zona_stabil: nonNeg.max(100),
    zona_rendah: nonNeg.max(100),
    kafein_aman_tidur: z.number().gt(0).max(500),
    kafein_acuan_cutoff: z.number().gt(0).max(500),
    caffeine_min_lead_h: nonNeg.max(16).default(8),
  })
  .superRefine((val, ctx) => {
    if (!(val.zona_puncak > val.zona_stabil && val.zona_stabil > val.zona_rendah)) {
      ctx.addIssue({
        code: "custom",
        path: ["zona_puncak"],
        message: "Urutan batas zona harus zona_puncak > zona_stabil > zona_rendah",
      });
    }
  });

// --- 4 tabel CMS ---

export const cmsRecoveryStepCheckSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("yaw"),
    min_deg: z.number().min(-90).max(90).optional(),
    max_deg: z.number().min(-90).max(90).optional(),
  }),
  z.object({
    type: z.literal("pitch"),
    min_deg: z.number().min(-90).max(90).optional(),
    max_deg: z.number().min(-90).max(90).optional(),
  }),
  z.object({
    type: z.literal("blendshape"),
    name: z.string().trim().min(1).max(60),
    min: z.number().min(0).max(1).optional(),
  }),
  z.object({
    type: z.literal("mic_exhale"),
    min_db_above_baseline: z.number().min(1).max(60).optional(),
  }),
  z.object({
    type: z.literal("timer"),
  }),
  z.object({
    type: z.literal("arms_up"),
    margin: z.number().min(0).max(0.3).optional(),
  }),
  z.object({
    type: z.literal("side_bend"),
    dir: z.enum(["left", "right"]),
    min_deg: z.number().min(5).max(45).default(15),
  }),
  z.object({
    type: z.literal("shoulder_shrug_reps"),
    count: z.number().int().min(1).max(20).default(5),
  }),
]);

export const cmsRecoveryStepSchema = z.object({
  text: z.string().trim().min(1).max(160),
  check: cmsRecoveryStepCheckSchema,
  hold_sec: z.number().int().min(1).max(60),
});

export const cmsRecoveryProtocolCreateSchema = z.object({
  title: z.string().trim().min(1, "Judul protokol wajib diisi").max(120),
  category: z.enum(["neck", "eye", "breathing"]),
  sensor_type: z.enum(["camera", "camera_pose", "mic", "timer"]),
  duration_sec: z.number().int().min(10).max(300).default(30),
  energy_boost: z.number().int().min(0).max(15),
  steps: z.array(cmsRecoveryStepSchema).min(1).max(20).default([]),
  is_active: z.boolean().optional().default(true),
  sort_order: z.number().int().min(0).max(1000).optional().default(0),
});

export const cmsRecoveryProtocolPatchSchema = cmsRecoveryProtocolCreateSchema
  .partial()
  .extend({ id: z.string().uuid("ID protokol harus UUID valid") });

export const cmsCaffeinePresetCreateSchema = z.object({
  name: z.string().trim().min(1, "Nama preset wajib diisi").max(120),
  caffeine_mg: z.number().int().min(0).max(500),
  icon_name: z.string().trim().min(1).max(40).optional().default("coffee"),
  is_active: z.boolean().optional().default(true),
  sort_order: z.number().int().min(0).max(1000).optional().default(0),
});

export const cmsCaffeinePresetPatchSchema = cmsCaffeinePresetCreateSchema
  .partial()
  .extend({ id: z.string().uuid("ID preset harus UUID valid") });

export const cmsScenarioCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(240).nullable().optional(),
  payload: engineInputSchema,
  is_active: z.boolean().optional().default(true),
  sort_order: z.number().int().min(0).max(1000).optional().default(0),
});

export const cmsScenarioPatchSchema = cmsScenarioCreateSchema
  .partial()
  .extend({ id: z.string().uuid("ID skenario harus UUID valid") });

export const energyTipZoneSchema = z.enum([
  "Puncak",
  "Stabil",
  "Rendah",
  "Kritis",
  "Semua",
]);

export const energyTipFactorSchema = z.enum([
  "kurang_tidur",
  "layar",
  "tugas",
  "kafein",
  "bising",
  "lelah",
  "umum",
]);

export const suggestedActionSchema = z.enum([
  "recovery",
  "caffeine_cutoff",
  "screen_off",
  "reschedule",
  "nap",
]);

export const cmsEnergyTipCreateSchema = z.object({
  zone: energyTipZoneSchema,
  factor: energyTipFactorSchema,
  template: z
    .string()
    .trim()
    .min(1, "Template saran wajib diisi")
    .max(240, "Template saran maksimal 240 karakter"),
  action: suggestedActionSchema.nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const cmsEnergyTipPatchSchema = cmsEnergyTipCreateSchema
  .partial()
  .extend({ id: z.string().uuid("ID saran harus UUID valid") });

// --- app_config ---

export const appConfigPatchSchema = z.discriminatedUnion("key", [
  z.object({
    key: z.literal("engine_constants"),
    value: engineConstantsSchema,
    description: z.string().trim().max(240).optional(),
  }),
  z.object({
    key: z.literal("ai_rate_limit_per_min"),
    value: z.number().int().min(1).max(1000),
    description: z.string().trim().max(240).optional(),
  }),
  z.object({
    key: z.literal("ai_daily_cap"),
    value: z.number().int().min(1).max(100000),
    description: z.string().trim().max(240).optional(),
  }),
  z.object({
    key: z.literal("ai_timeout_ms"),
    value: z.number().int().min(1).max(30000),
    description: z.string().trim().max(240).optional(),
  }),
]);

// --- Admin logs & users ---

export const adminLogsQuerySchema = z.object({
  category: z.enum(["ai", "audit", "error"]).optional(),
  level: z.enum(["INFO", "WARN", "ERROR"]).optional(),
  status: z.string().trim().max(40).optional(),
  search: z.string().trim().max(80).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const userRoleSchema = z.enum(["user", "demo_admin", "admin"]);

export const adminUsersPatchSchema = z.object({
  id: z.string().uuid("ID pengguna harus UUID valid"),
  role: userRoleSchema,
});
