import "server-only";
import { z } from "zod";

const optionalNonEmptyString = z.preprocess(
  (value) => {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  },
  z.string().min(1).optional(),
);

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string({ error: "NEXT_PUBLIC_SUPABASE_URL wajib diisi" })
    .trim()
    .url("NEXT_PUBLIC_SUPABASE_URL harus berupa URL yang valid"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ error: "NEXT_PUBLIC_SUPABASE_ANON_KEY wajib diisi" })
    .trim()
    .min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY wajib diisi"),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string({ error: "SUPABASE_SERVICE_ROLE_KEY wajib diisi" })
    .trim()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY wajib diisi"),
  IP_HASH_SALT: z
    .string({ error: "IP_HASH_SALT wajib diisi" })
    .trim()
    .min(1, "IP_HASH_SALT wajib diisi"),
  GEMINI_API_KEY: optionalNonEmptyString,
  GEMINI_MODEL: optionalNonEmptyString,
  DEMO_JUDGE_EMAIL: optionalNonEmptyString,
  DEMO_JUDGE_PASSWORD: optionalNonEmptyString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Validasi lazy environment variable server dengan Zod + cache memori.
 * GEMINI_API_KEY dan GEMINI_MODEL boleh kosong (jalur fallback NO_API_KEY).
 * DEMO_JUDGE_EMAIL dan DEMO_JUDGE_PASSWORD opsional dan dicek di /api/auth/demo.
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    IP_HASH_SALT: process.env.IP_HASH_SALT,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    DEMO_JUDGE_EMAIL: process.env.DEMO_JUDGE_EMAIL,
    DEMO_JUDGE_PASSWORD: process.env.DEMO_JUDGE_PASSWORD,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => {
        const key = issue.path.join(".") || "ENV";
        return `- ${key}: ${issue.message}`;
      })
      .join("\n");
    throw new Error(`Konfigurasi environment server tidak valid:\n${details}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function hasGeminiConfig(env: ServerEnv = getServerEnv()): boolean {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_MODEL);
}

/** Hanya untuk pengujian unit. */
export function resetServerEnvCache(): void {
  cachedEnv = null;
}
