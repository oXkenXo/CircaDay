import { adminLogsQuerySchema } from "@/lib/schemas/cms";
import { requireRole } from "@/lib/server/auth";
import { ApiError, handleApiError, validationErrorFromZod } from "@/lib/server/errors";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  try {
    const session = await requireRole(req, ["admin", "demo_admin"]);

    const url = new URL(req.url);
    const rawParams = {
      category: url.searchParams.get("category") || undefined,
      level: url.searchParams.get("level") || undefined,
      status: url.searchParams.get("status") || undefined,
      search: url.searchParams.get("search") || undefined,
      from: url.searchParams.get("from") || undefined,
      to: url.searchParams.get("to") || undefined,
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
    };

    const parsed = adminLogsQuerySchema.safeParse(rawParams);
    if (!parsed.success) {
      throw validationErrorFromZod(parsed.error);
    }

    const { category, level, status, search, from, to, page, pageSize } = parsed.data;
    // Akun juri (demo_admin) hanya boleh melihat Log AI (FR-39), bukan log audit/login rahasia developer.
    if (session.role === "demo_admin" && category && category !== "ai") {
      throw new ApiError(403, "FORBIDDEN", "Akses ke log ini hanya untuk developer.");
    }
    const effectiveCategory = session.role === "demo_admin" ? "ai" : category;
    const offset = (page - 1) * pageSize;

    const supabase = await createClient();
    let query = supabase
      .from("system_logs")
      .select(
        "id, category, level, action, actor_id, ip_hash, latency_ms, status, metadata, created_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (effectiveCategory) query = query.eq("category", effectiveCategory);
    if (level) query = query.eq("level", level);
    if (status) query = query.eq("status", status);
    if (search) query = query.ilike("action", `%${search}%`);
    if (from) query = query.gte("created_at", `${from}T00:00:00+07:00`);
    if (to) query = query.lte("created_at", `${to}T23:59:59.999+07:00`);

    const { data, count, error } = await query;
    if (error) {
      throw new Error("ADMIN_LOGS_FETCH_FAILED");
    }

    return Response.json(
      {
        items: data ?? [],
        total: count ?? 0,
        page,
        pageSize,
      },
      { status: 200 },
    );
  } catch (err) {
    return handleApiError(err, { action: "api.admin.logs" });
  }
}
