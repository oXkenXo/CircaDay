import { adminUsersPatchSchema } from "@/lib/schemas/cms";
import { maskEmailForDemo, requireRole } from "@/lib/server/auth";
import {
  ApiError,
  handleApiError,
  readJsonBody,
  validationErrorFromZod,
} from "@/lib/server/errors";
import { getClientIpHash } from "@/lib/server/ip";
import { logAudit } from "@/lib/server/log";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  try {
    const session = await requireRole(req, ["admin", "demo_admin"]);
    const url = new URL(req.url);
    const daysParam = Number(url.searchParams.get("days") ?? 7);
    const days =
      Number.isInteger(daysParam) && daysParam >= 1 && daysParam <= 31
        ? daysParam
        : 7;

    const supabase = await createClient();
    const [profilesRes, statsRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, full_name, role, chronotype, caffeine_sensitivity, target_sleep_hours, created_at, updated_at")
        .order("created_at", { ascending: false }),
      supabase.rpc("admin_daily_stats", { days }),
    ]);

    if (profilesRes.error) {
      throw new Error("ADMIN_USERS_FETCH_FAILED");
    }

    const users = (profilesRes.data ?? []).map((u) => ({
      ...u,
      email:
        session.role === "demo_admin"
          ? maskEmailForDemo(u.email as string | null)
          : u.email,
    }));

    return Response.json(
      {
        users,
        dailyStats: statsRes.error ? [] : (statsRes.data ?? []),
      },
      { status: 200 },
    );
  } catch (err) {
    return handleApiError(err, { action: "api.admin.users.get" });
  }
}

export async function PATCH(req: Request) {
  let ipHash = "unknown";
  try {
    ipHash = getClientIpHash(req);
  } catch {
    ipHash = "unknown";
  }

  try {
    const session = await requireRole(req, ["admin", "demo_admin"], { write: true });
    const body = await readJsonBody(req);
    const parsed = adminUsersPatchSchema.safeParse(body);
    if (!parsed.success) {
      throw validationErrorFromZod(parsed.error);
    }

    if (parsed.data.id === session.user.id && parsed.data.role !== "admin") {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Admin tidak diperbolehkan menurunkan perannya sendiri.",
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .update({ role: parsed.data.role })
      .eq("id", parsed.data.id)
      .select("id, role, updated_at")
      .maybeSingle();

    if (error) {
      throw new Error("ADMIN_USER_ROLE_UPDATE_FAILED");
    }

    if (!data) {
      throw new ApiError(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    await logAudit({
      action: "user.role_change",
      status: "OK",
      actor_id: session.user.id,
      ip_hash: ipHash,
      metadata: {
        target_role: parsed.data.role,
      },
    });

    return Response.json({ user: data }, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.admin.users.patch", ipHash });
  }
}
