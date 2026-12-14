import { dailyLogsQuerySchema, dailyLogsSyncSchema } from "@/lib/schemas/dailyLog";
import { requireRole } from "@/lib/server/auth";
import { getUserDailyData, syncUserDailyData } from "@/lib/server/dailyLogs";
import {
  handleApiError,
  readJsonBody,
  validationErrorFromZod,
} from "@/lib/server/errors";

export async function GET(req: Request) {
  try {
    const session = await requireRole(req, ["user", "demo_admin", "admin"]);
    const url = new URL(req.url);
    const parsed = dailyLogsQuerySchema.safeParse({
      from: url.searchParams.get("from") ?? "",
      to: url.searchParams.get("to") ?? "",
    });
    if (!parsed.success) {
      throw validationErrorFromZod(parsed.error);
    }

    const data = await getUserDailyData(
      session.user.id,
      parsed.data.from,
      parsed.data.to,
    );
    return Response.json(data, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.logs.daily.get" });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireRole(req, ["user", "demo_admin", "admin"], {
      write: true,
    });
    const body = await readJsonBody(req);
    const parsed = dailyLogsSyncSchema.safeParse(body);
    if (!parsed.success) {
      throw validationErrorFromZod(parsed.error);
    }

    const data = await syncUserDailyData(session.user.id, parsed.data);
    return Response.json(data, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.logs.daily.post" });
  }
}
