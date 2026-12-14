import { deleteUserDataSchema } from "@/lib/schemas/dailyLog";
import { requireRole } from "@/lib/server/auth";
import {
  handleApiError,
  readJsonBody,
  validationErrorFromZod,
} from "@/lib/server/errors";
import { getClientIpHash } from "@/lib/server/ip";
import { deleteUserAndAllData } from "@/lib/server/userData";

/**
 * DELETE /api/user/data (FR-42, BACKEND.md 7.6 & 13)
 * Memerlukan body { confirm: "HAPUS" }. demo_admin ditolak (403 READ_ONLY).
 */
export async function DELETE(req: Request) {
  let ipHash = "unknown";
  try {
    ipHash = getClientIpHash(req);
  } catch {
    ipHash = "unknown";
  }

  try {
    const session = await requireRole(req, ["user", "demo_admin", "admin"], {
      write: true,
    });
    const body = await readJsonBody(req);
    const parsed = deleteUserDataSchema.safeParse(body);
    if (!parsed.success) {
      throw validationErrorFromZod(parsed.error);
    }

    const result = await deleteUserAndAllData(session.user.id, ipHash);
    return Response.json(result, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.user.data.delete", ipHash });
  }
}
