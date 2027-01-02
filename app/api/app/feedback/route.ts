/** POST /api/app/feedback — "this explanation is wrong" and general problems. */
import { appError, appOptions, appRoute, loadOwnReport } from "@/lib/app-api/route";
import { POST as siteFeedback } from "@/app/api/feedback/route";
import type { NextResponse } from "next/server";

export const OPTIONS = appOptions;

export const POST = appRoute(async (request, { user, service }) => {
  const body = (await request.clone().json().catch(() => null)) as { reportId?: unknown } | null;
  if (body?.reportId != null) {
    const own = typeof body.reportId === "string" && (await loadOwnReport(service, user.id, body.reportId, "id, owner_id"));
    if (!own) return appError("not_found", 404);
  }
  return (await siteFeedback(request)) as NextResponse;
});
