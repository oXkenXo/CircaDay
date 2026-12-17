import { activityLogSchema } from "@/lib/schemas/activity";
import { getSessionUser } from "@/lib/server/auth";
import { getClientIpHash } from "@/lib/server/ip";
import { logAudit } from "@/lib/server/log";

/**
 * POST /api/logs/activity
 * Pencatat login, navigasi, dan aksi utama pengguna/juri ke `system_logs` (category: "audit").
 * Hanya menerima enum terstruktur (tanpa teks bebas/PII). Aktor dan peran selalu dibaca dari sesi server.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = activityLogSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "Data log aktivitas tidak valid." } },
      { status: 400 },
    );
  }

  let ipHash: string | null = null;
  try {
    ipHash = getClientIpHash(req);
  } catch {
    ipHash = null;
  }

  let actorId: string | null = null;
  let role: string = "guest";
  try {
    const session = await getSessionUser();
    if (session) {
      actorId = session.user.id;
      role = session.role;
    }
  } catch {
    // Tetap catat sebagai tamu jika Supabase env tidak diatur
  }

  const { event, route, status, method, code } = parsed.data;
  await logAudit({
    action: event,
    status,
    level: status === "DENIED" ? "WARN" : "INFO",
    actor_id: actorId,
    ip_hash: ipHash,
    metadata: {
      role,
      route,
      ...(method ? { method } : {}),
      ...(code ? { code } : {}),
    },
  });

  return Response.json({ ok: true }, { status: 200 });
}
