import { z } from "zod";

export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const isoDateSchema = z
  .string()
  .regex(ISO_DATE_REGEX, "Tanggal harus berformat YYYY-MM-DD");

export const isoTimestampSchema = z
  .string()
  .datetime({ offset: true, message: "Timestamp harus berformat ISO-8601 yang valid" });

export const mentalLoadSchema = z.enum(["light", "medium", "heavy"], {
  error: "Beban tugas harus light, medium, atau heavy",
});

export const taskSchema = z.object({
  id: z.string().uuid("ID tugas harus berupa UUID yang valid"),
  log_date: isoDateSchema,
  title: z
    .string()
    .trim()
    .min(1, "Judul tugas wajib diisi")
    .max(120, "Judul tugas maksimal 120 karakter"),
  mental_load: mentalLoadSchema,
  scheduled_hour: z
    .number()
    .int("Jam jadwal harus bilangan bulat")
    .min(0, "Jam jadwal minimal 0")
    .max(23, "Jam jadwal maksimal 23")
    .nullable()
    .optional()
    .default(null),
  is_completed: z.boolean().optional().default(false),
  is_deferred: z.boolean().optional().default(false),
  updated_at: isoTimestampSchema,
});

export type TaskInput = z.input<typeof taskSchema>;
export type TaskRecord = z.output<typeof taskSchema>;
