/** GET — the doctor-visit summary PDF (own report; plan checked by the site's code). */
import type { NextResponse } from "next/server";
import { appError, appOptions, appRoute, loadOwnReport } from "@/lib/app-api/route";
import { GET as sitePdf } from "@/app/api/reports/[id]/doctor-summary/route";

export const OPTIONS = appOptions;
type P = { id: string };

export const GET = appRoute<P>(async (request, { user, service, params }) => {
  if (!(await loadOwnReport(service, user.id, params.id, "id, owner_id"))) return appError("not_found", 404);
  return (await sitePdf(request, { params: Promise.resolve(params) })) as NextResponse;
});
