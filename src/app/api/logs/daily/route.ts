import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import { dailyLogsQuerySchema, dailyLogsSyncSchema } from "@/lib/schemas/dailyLog";
import { requireRole } from "@/lib/server/auth";
import { getAppConfig } from "@/lib/server/config";
import { getUserDailyData, syncUserDailyData } from "@/lib/server/dailyLogs";
import {
  ApiError,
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

    let maxDailyBoost = DEFAULT_CONSTANTS.R_harian_max;
    try {
      const cfg = await getAppConfig();
      const configured = cfg.engine_constants?.R_harian_max;
      if (typeof configured === "number" && Number.isFinite(configured) && configured >= 0) {
        maxDailyBoost = configured;
      }
    } catch {
      // Gunakan DEFAULT_CONSTANTS.R_harian_max bila app_config tidak dapat dibaca
    }

    for (const log of parsed.data.logs) {
      const totalBoost = log.recovery_entries.reduce(
        (sum, entry) => sum + Math.max(0, entry.boost),
        0,
      );
      if (totalBoost > maxDailyBoost) {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          `Total bonus pemulihan pada ${log.log_date} melebihi batas harian ${maxDailyBoost}%.`,
        );
      }
    }

    const data = await syncUserDailyData(session.user.id, parsed.data);
    return Response.json(data, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.logs.daily.post" });
  }
}
