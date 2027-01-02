/**
 * GET    — one of my reports: still working, needs checking, failed, or finished.
 * DELETE — its stored files, then its results and the report itself.
 */
import { NextResponse } from "next/server";
import { appError, appOptions, appRoute, loadOwnReport } from "@/lib/app-api/route";
import { buildAppReport, type CompleteReportRow } from "@/lib/app-api/view";
import { removeReportFiles } from "@/lib/app-api/files";
import { deleteReport } from "@/lib/settings/reports";
import { loadDocument } from "@/lib/documents/store";

export const OPTIONS = appOptions;
type P = { id: string };

interface ReportRow extends CompleteReportRow {
  owner_id: string | null;
  status: string;
  failure_stage: string | null;
  review_candidates: {
    matches?: Array<{
      canonicalName: string | null;
      rawName: string;
      rawValue: string;
      unit: string | null;
      refLow: number | null;
      refHigh: number | null;
      sourcePage?: number;
      confidence?: number | null;
    }>;
  } | null;
}

export const GET = appRoute<P>(async (_request, { user, service, lang, params }) => {
  const report = await loadOwnReport<ReportRow>(
    service,
    user.id,
    params.id,
    "id, owner_id, status, failure_stage, lab_name, report_date, created_at, age_band, sex, review_candidates",
  );
  if (!report) return appError("not_found", 404);

  if (report.status === "review") {
    return NextResponse.json({
      id: report.id,
      status: "review",
      values: (report.review_candidates?.matches ?? []).map((m, index) => ({
        index,
        name: m.canonicalName ?? m.rawName ?? "",
        value: m.rawValue ?? "",
        unit: m.unit ?? "",
        low: m.refLow ?? null,
        high: m.refHigh ?? null,
        page: m.sourcePage ?? 1,
        unsure: m.confidence != null && m.confidence < 0.5,
      })),
    });
  }
  if (report.status !== "complete") {
    return NextResponse.json({ id: report.id, status: report.status, failureStage: report.failure_stage });
  }
  const document = await loadDocument(service, report.id);
  if (document) return NextResponse.json({ id: report.id, status: "document" });
  return NextResponse.json(await buildAppReport(service, report, lang));
});

export const DELETE = appRoute<P>(async (_request, { user, service, params }) => {
  const report = await loadOwnReport(service, user.id, params.id, "id, owner_id");
  if (!report) return appError("not_found", 404);
  await removeReportFiles(service, user.id, params.id);
  const result = await deleteReport(service, user.id, params.id);
  if (result !== "deleted") return appError(result, 404);
  // deleteReport does not report a database error, so make sure before saying so.
  if (await loadOwnReport(service, user.id, params.id, "id, owner_id")) throw new Error("report still present");
  return NextResponse.json({ deleted: true });
});
