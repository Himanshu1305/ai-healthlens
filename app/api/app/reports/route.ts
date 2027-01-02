/**
 * GET  /api/app/reports — my reports, newest first, with in/out-of-range counts.
 * POST /api/app/reports — upload. Consent is checked here, then the website's own
 * upload code runs unchanged (file checks, AI budget, rate limit, plan limit).
 */
import { NextResponse } from "next/server";
import { appOptions, appRoute } from "@/lib/app-api/route";
import { POST as siteUpload } from "@/app/api/reports/route";
import { loadDocumentTypes } from "@/lib/documents/store";

export const OPTIONS = appOptions;

const OUTSIDE = new Set(["low", "high", "borderline_low", "borderline_high", "critical_low", "critical_high"]);

export const GET = appRoute(async (_request, { user, service }) => {
  const { data, error } = await service
    .from("reports")
    .select("id, status, failure_stage, lab_name, report_date, created_at")
    .eq("owner_id", user.id)
    .is("member_id", null)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("reports lookup failed");
  const reports = data ?? [];
  const ids = reports.filter((r) => r.status === "complete").map((r) => r.id as string);
  const documents = await loadDocumentTypes(service, ids);
  const counts = new Map<string, { total: number; within: number; outside: number }>();
  for (let from = 0; ids.length; from += 1000) {
    const { data: rows, error: e } = await service
      .from("report_parameters")
      .select("report_id, flag")
      .in("report_id", ids)
      .order("id")
      .range(from, from + 999);
    if (e) throw new Error("counts lookup failed");
    for (const r of rows ?? []) {
      const c = counts.get(r.report_id) ?? { total: 0, within: 0, outside: 0 };
      c.total++;
      if (r.flag === "normal") c.within++;
      if (OUTSIDE.has(r.flag)) c.outside++;
      counts.set(r.report_id, c);
    }
    if ((rows ?? []).length < 1000) break;
  }
  return NextResponse.json({
    reports: reports.map((r) => ({
      id: r.id,
      status: r.status,
      failureStage: r.failure_stage ?? null,
      labName: (r.lab_name as string | null)?.trim() || null,
      date: r.report_date ?? (r.created_at as string).slice(0, 10),
      isDocument: documents.has(r.id as string),
      counts: counts.get(r.id as string) ?? null,
    })),
  });
});

export const POST = appRoute(async (request) => (await siteUpload(request)) as NextResponse, { consent: true });
