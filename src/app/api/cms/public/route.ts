import { getPublicCmsData } from "@/lib/server/cms";
import { handleApiError } from "@/lib/server/errors";

export async function GET() {
  try {
    const payload = await getPublicCmsData();
    return Response.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    return handleApiError(err, { action: "api.cms.public" });
  }
}
