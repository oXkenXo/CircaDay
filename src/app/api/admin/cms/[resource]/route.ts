import {
  createCmsResource,
  deleteCmsResource,
  listCmsResource,
  parseCmsResource,
  updateCmsResource,
} from "@/lib/server/adminCms";
import { requireRole } from "@/lib/server/auth";
import { handleApiError, readJsonBody } from "@/lib/server/errors";
import { getClientIpHash } from "@/lib/server/ip";

type RouteContext = { params: Promise<{ resource: string }> };

function safeIpHash(req: Request): string {
  try {
    return getClientIpHash(req);
  } catch {
    return "unknown";
  }
}

export async function GET(req: Request, context: RouteContext) {
  try {
    await requireRole(req, ["admin", "demo_admin"]);
    const { resource: rawResource } = await context.params;
    const resource = parseCmsResource(rawResource);
    const url = new URL(req.url);
    const includeInactive = url.searchParams.get("includeInactive") === "1";

    const data = await listCmsResource(resource, includeInactive);
    return Response.json(data, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.admin.cms.get", ipHash: safeIpHash(req) });
  }
}

export async function POST(req: Request, context: RouteContext) {
  const ipHash = safeIpHash(req);
  try {
    const session = await requireRole(req, ["admin", "demo_admin"], { write: true });
    const { resource: rawResource } = await context.params;
    const resource = parseCmsResource(rawResource);
    const body = await readJsonBody(req);

    const data = await createCmsResource(resource, body, session.user.id, ipHash);
    return Response.json(data, { status: 201 });
  } catch (err) {
    return handleApiError(err, { action: "api.admin.cms.post", ipHash });
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  const ipHash = safeIpHash(req);
  try {
    const session = await requireRole(req, ["admin", "demo_admin"], { write: true });
    const { resource: rawResource } = await context.params;
    const resource = parseCmsResource(rawResource);
    const body = await readJsonBody(req);

    const data = await updateCmsResource(resource, body, session.user.id, ipHash);
    return Response.json(data, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.admin.cms.patch", ipHash });
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  const ipHash = safeIpHash(req);
  try {
    const session = await requireRole(req, ["admin", "demo_admin"], { write: true });
    const { resource: rawResource } = await context.params;
    const resource = parseCmsResource(rawResource);
    const url = new URL(req.url);
    const id = url.searchParams.get("id");

    const data = await deleteCmsResource(resource, id, session.user.id, ipHash);
    return Response.json(data, { status: 200 });
  } catch (err) {
    return handleApiError(err, { action: "api.admin.cms.delete", ipHash });
  }
}
