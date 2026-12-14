import { z } from "zod";

const DISPLAY_NAME_REGEX = /^[\p{L}\s.'’-]+$/u;

/**
 * Validasi nama panggilan (FRONTEND.md 8.6.1 B.2):
 * trim, rapikan spasi ganda, 1–24 karakter, hanya huruf Unicode/spasi/titik/hubung/apostrof.
 */
export const displayNameSchema = z
  .string()
  .transform((raw) => raw.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Nama tidak boleh kosong.")
      .max(24, "Nama maksimal 24 karakter.")
      .refine((v) => DISPLAY_NAME_REGEX.test(v), {
        message:
          "Nama hanya boleh berisi huruf, spasi, titik, tanda hubung, atau apostrof.",
      }),
  );

/**
 * Validasi ubah kata sandi (FRONTEND.md 8.6.1 C).
 */
export function createPasswordChangeSchema(email?: string) {
  const emailLocal = (email ?? "").split("@")[0]?.trim().toLowerCase() ?? "";

  return z
    .object({
      currentPassword: z
        .string()
        .min(1, "Isi kata sandi sekarang."),
      newPassword: z
        .string()
        .min(8, "Kata sandi baru minimal 8 karakter.")
        .max(72, "Kata sandi maksimal 72 karakter.")
        .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), {
          message: "Tambahkan setidaknya satu huruf dan satu angka.",
        }),
      confirmPassword: z.string(),
      signOutOthers: z.boolean().optional().default(false),
    })
    .superRefine((val, ctx) => {
      if (val.newPassword && val.currentPassword && val.newPassword === val.currentPassword) {
        ctx.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "Kata sandi baru harus berbeda dari yang sekarang.",
        });
      }
      if (
        emailLocal.length >= 3 &&
        val.newPassword.toLowerCase().includes(emailLocal)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "Jangan pakai bagian dari emailmu.",
        });
      }
      if (val.confirmPassword !== val.newPassword) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmPassword"],
          message: "Kata sandi tidak sama.",
        });
      }
    });
}

export const passwordChangeSchema = createPasswordChangeSchema();
