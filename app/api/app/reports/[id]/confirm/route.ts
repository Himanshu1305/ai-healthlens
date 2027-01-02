/** POST — own report only, then the website's confirm-review code runs unchanged. */
import type { NextResponse } from "next/server";
import { appError, appOptions, appRoute, loadOwnReport } from "@/lib/app-api/route";
import { POST as siteRoute } from "@/app/api/reports/[id]/confirm-review/route";

export const OPTIONS = appOptions;
type P = { id: string };

export const POST = appRoute<P>(
  async (request, { user, service, params }) => {
    if (!(await loadOwnReport(service, user.id, params.id, "id, owner_id"))) return appError("not_found", 404);
    return (await siteRoute(request, { params: Promise.resolve(params) })) as NextResponse;
  },
  { consent: true },
);
