import { getServerEnv } from "@/lib/server/env";
import { ApiError, apiError, handleApiError } from "@/lib/server/errors";
import { getClientIpHash } from "@/lib/server/ip";
import { logAudit } from "@/lib/server/log";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const DEMO_JUDGE_DISPLAY_NAME = "Juri CircaDay";

/**
 * POST /api/auth/demo (FR-04, BACKEND.md 5.3, FRONTEND.md 8.6.1 E)
 * Mengembalikan kata sandi & full_name akun juri ke nilai env sebelum login
 * agar tombol “Masuk sebagai juri” selalu berhasil walau ada yang mengubahnya lewat DevTools.
 */
export async function POST(req: Request) {
  let ipHash = "unknown";
  try {
    ipHash = getClientIpHash(req);
  } catch {
    ipHash = "unknown";
  }

  try {
    const rate = await checkRateLimit(ipHash, {
      category: "audit",
      action: "auth.demo_login",
    });

    if (!rate.allowed) {
      await logAudit({
        action: "auth.demo_login",
        status: "DENIED",
        level: "WARN",
        ip_hash: ipHash,
        metadata: { reason: "RATE_LIMITED" },
      });
      return apiError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak permintaan. Coba lagi sebentar.",
        { headers: { "Retry-After": String(rate.retryAfterSec) } },
      );
    }

    const env = getServerEnv();
    if (!env.DEMO_JUDGE_EMAIL || !env.DEMO_JUDGE_PASSWORD) {
      throw new Error("DEMO_JUDGE_CREDENTIALS_MISSING");
    }

    // Pulihkan kata sandi & full_name akun demo_admin ke nilai env sebelum login (FE6 / DECISIONS)
    try {
      const admin = createAdminClient();
      const { data: judgeProfile } = await admin
        .from("profiles")
        .select("id, role")
        .eq("email", env.DEMO_JUDGE_EMAIL)
        .eq("role", "demo_admin")
        .maybeSingle();

      if (judgeProfile?.id) {
        await admin.auth.admin.updateUserById(judgeProfile.id as string, {
          password: env.DEMO_JUDGE_PASSWORD,
          user_metadata: { full_name: DEMO_JUDGE_DISPLAY_NAME },
        });
        await admin
          .from("profiles")
          .update({ full_name: DEMO_JUDGE_DISPLAY_NAME })
          .eq("id", judgeProfile.id as string);
      }
    } catch {
      // Lanjutkan mencoba login; jika memang gagal, tangani di bawah
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: env.DEMO_JUDGE_EMAIL,
      password: env.DEMO_JUDGE_PASSWORD,
    });

    if (error || !data.user) {
      await logAudit({
        action: "auth.demo_login",
        status: "DENIED",
        level: "WARN",
        ip_hash: ipHash,
        metadata: { reason: "AUTH_FAILED" },
      });
      throw new ApiError(
        401,
        "UNAUTHENTICATED",
        "Akun demo juri sedang tidak tersedia. Hubungi panitia/tim.",
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.role !== "demo_admin") {
      await supabase.auth.signOut();
      await logAudit({
        action: "auth.demo_login",
        status: "DENIED",
        level: "WARN",
        actor_id: data.user.id,
        ip_hash: ipHash,
        metadata: { reason: "INVALID_DEMO_ROLE" },
      });
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Konfigurasi peran akun demo juri tidak sesuai.",
      );
    }

    await logAudit({
      action: "auth.demo_login",
      status: "OK",
      actor_id: data.user.id,
      ip_hash: ipHash,
      metadata: { role: "demo_admin" },
    });

    return Response.json(
      { ok: true, redirectTo: "/admin", role: "demo_admin" },
      { status: 200 },
    );
  } catch (err) {
    return handleApiError(err, { action: "api.auth.demo", ipHash });
  }
}
