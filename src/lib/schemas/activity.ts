import { z } from "zod";

export const ACTIVITY_EVENTS = [
  "auth.login",
  "auth.login_failed",
  "auth.register",
  "auth.logout",
  "nav.page_view",
  "action.onboarding_complete",
  "action.onboarding_skip",
  "action.checkin_save",
  "action.caffeine_add",
  "action.task_add",
  "action.whatif_toggle",
  "action.scenario_apply",
  "action.fatigue_scan",
  "action.noise_check",
  "action.recovery_start",
  "action.recovery_complete",
  "action.ai_insight",
  "action.ai_schedule",
  "action.csv_export",
  "action.demo_seed",
] as const;

export type ActivityEvent = (typeof ACTIVITY_EVENTS)[number];

export const ACTIVITY_ROUTES = [
  "/",
  "/hari-ini",
  "/recovery",
  "/history",
  "/settings",
  "/privacy",
  "/cara-kerja",
  "/auth",
  "/admin",
] as const;

export type ActivityRoute = (typeof ACTIVITY_ROUTES)[number];

export const ACTIVITY_METHODS = [
  "password",
  "demo",
  "manual",
  "sensor",
  "ai",
  "fallback",
] as const;

export type ActivityMethod = (typeof ACTIVITY_METHODS)[number];

/**
 * Skema ketat untuk log aktivitas & login (tanpa teks bebas dan tanpa PII).
 * Dipakai bersama di klien (`trackActivity`) dan server (`POST /api/logs/activity`).
 */
export const activityLogSchema = z.object({
  event: z.enum(ACTIVITY_EVENTS, {
    error: "Jenis aktivitas tidak valid",
  }),
  route: z.enum(ACTIVITY_ROUTES, {
    error: "Rute aktivitas tidak valid",
  }),
  status: z.enum(["OK", "DENIED"]).optional().default("OK"),
  method: z.enum(ACTIVITY_METHODS).optional(),
  /** Kode terstruktur pendek (mis. id protokol `rec-4` atau slug skenario), bukan teks bebas. */
  code: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,32}$/, "Kode aktivitas tidak valid")
    .optional(),
});

export type ActivityLogInput = z.input<typeof activityLogSchema>;

export const adminActivityQuerySchema = z.object({
  group: z.enum(["all", "auth", "action", "error"]).default("all"),
  status: z.enum(["OK", "DENIED", "ERROR"]).optional(),
  search: z.string().trim().max(64).optional(),
  page: z.coerce.number().int().min(1).max(200).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
});
