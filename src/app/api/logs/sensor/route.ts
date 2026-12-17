import { z } from "zod";
import { getClientIpHash } from "@/lib/server/ip";
import { logSensorWarn } from "@/lib/server/log";

const sensorWarnSchema = z.object({
  feature: z.enum(["fatigue_scan", "recovery", "work_mode"]),
  kind: z.enum([
    "insecure",
    "unsupported",
    "denied",
    "busy",
    "not_found",
    "model",
    "unknown",
  ]),
});

/**
 * Endpoint ringan pencatat WARN kegagalan kamera/model sensor ke `system_logs`.
 * Hanya menerima pasangan enum `{ feature, kind }` — tanpa teks bebas maupun PII.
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

  try {
    const parsed = sensorWarnSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: { code: "VALIDATION_ERROR", message: "Data log sensor tidak valid." } },
        { status: 400 },
      );
    }

    let ipHash: string | null = null;
    try {
      ipHash = getClientIpHash(req);
    } catch {
      ipHash = null;
    }

    await logSensorWarn({
      feature: parsed.data.feature,
      kind: parsed.data.kind,
      ip_hash: ipHash,
    });

    return Response.json({ ok: true }, { status: 200 });
  } catch {
    return Response.json({ ok: false }, { status: 200 });
  }
}
