import { adminActivityQuerySchema } from "@/lib/schemas/activity";
import { requireRole } from "@/lib/server/auth";
import { handleApiError, validationErrorFromZod } from "@/lib/server/errors";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/activity
 * Log login & aktivitas pengguna/juri KHUSUS DEVELOPER (`role === "admin"`).
 * Akun juri (`demo_admin`) dan `user` selalu ditolak 403 FORBIDDEN.
 */
export async function GET(req: Request) {
  try {
    await requireRole(req, ["admin"]);

    const url = new URL(req.url);
    const parsed = adminActivityQuerySchema.safeParse({
      group: url.searchParams.get("group") || undefined,
      status: url.searchParams.get("status") || undefined,
      search: url.searchParams.get("search") || undefined,
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
    });
    if (!parsed.success) {
      throw validationErrorFromZod(parsed.error);
    }

    const { group, status, search, page, pageSize } = parsed.data;
    const offset = (page - 1) * pageSize;

    const admin = createAdminClient();
    let query = admin
      .from("system_logs")
      .select(
        "id, category, level, action, actor_id, ip_hash, latency_ms, status, metadata, created_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (group === "error") {
      query = query.eq("category", "error");
    } else if (group === "auth") {
      query = query.eq("category", "audit").ilike("action", "auth.%");
    } else if (group === "action") {
      query = query.eq("category", "audit").not("action", "ilike", "auth.%");
    } else {
      query = query.in("category", ["audit", "error"]);
    }

    if (status) query = query.eq("status", status);
    if (search) query = query.ilike("action", `%${search}%`);

    const { data, count, error } = await query;
    if (error) {
      throw new Error("ADMIN_ACTIVITY_FETCH_FAILED");
    }

    const rows = data ?? [];
    const actorIds = [
      ...new Set(
        rows
          .map((r) => r.actor_id)
          .filter((id): id is string => typeof id === "string" && id.length > 0),
      ),
    ];

    const actorMap = new Map<
      string,
      { email: string | null; full_name: string | null; role: string }
    >();
    if (actorIds.length > 0) {
      const { data: profiles } = await admin
        .from("profiles")
        .select("id, email, full_name, role")
        .in("id", actorIds);
      for (const p of profiles ?? []) {
        actorMap.set(p.id as string, {
          email: (p.email as string | null) ?? null,
          full_name: (p.full_name as string | null) ?? null,
          role: (p.role as string) ?? "user",
        });
      }
    }

    // Ringkasan cepat (24 jam terakhir)
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [judgeLoginsRes, failedLoginsRes, actions24hRes] = await Promise.all([
      admin
        .from("system_logs")
        .select("id", { count: "exact", head: true })
        .eq("category", "audit")
        .eq("action", "auth.demo_login")
        .eq("status", "OK"),
      admin
        .from("system_logs")
        .select("id", { count: "exact", head: true })
        .eq("category", "audit")
        .eq("status", "DENIED")
        .ilike("action", "auth.%"),
      admin
        .from("system_logs")
        .select("id", { count: "exact", head: true })
        .eq("category", "audit")
        .gte("created_at", since24h),
    ]);

    const items = rows.map((row) => {
      const actor =
        typeof row.actor_id === "string" ? actorMap.get(row.actor_id) ?? null : null;
      return {
        ...row,
        actor,
      };
    });

    return Response.json(
      {
        items,
        total: count ?? 0,
        page,
        pageSize,
        summary: {
          judgeLogins: judgeLoginsRes.count ?? 0,
          failedLogins: failedLoginsRes.count ?? 0,
          events24h: actions24hRes.count ?? 0,
        },
      },
      { status: 200 },
    );
  } catch (err) {
    return handleApiError(err, { action: "api.admin.activity" });
  }
}
