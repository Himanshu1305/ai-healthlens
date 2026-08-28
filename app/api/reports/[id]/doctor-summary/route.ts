import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { decryptName } from "@/lib/profile/name";
import { getUserEntitlements } from "@/lib/plans/current";
import { effectivePlanLabel } from "@/lib/upload/gate";
import { getUserPlan } from "@/lib/plans/current";
import {
  buildResultsView,
  explanationFor,
  type DbReportParameter,
} from "@/lib/results/build";
import {
  generateReportQuestions,
  generateComparisonQuestions,
  type EngineParam,
  type PriorReport,
} from "@/lib/questions/generate";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  doctorSummaryFilename,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import {
  renderPdfFromHtml,
  renderEnvFromProcess,
} from "@/lib/pdf/browser-rendering";
import { recordDoctorPdfUsage } from "@/lib/pdf/metering";
import type { AnalysisOutput } from "@/lib/types";

/**
 * GET /api/reports/[id]/doctor-summary — the doctor-visit summary PDF.
 * Auth + owner-only + doctorVisitPdf entitlement. Renders HTML → PDF via
 * Cloudflare Browser Rendering; on failure returns a clear error (never HTML
 * masquerading as a PDF). Meters usage + audit exactly once on success.
 */
export async function GET(
  _request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const service = createServiceClient();
  const { data: report } = await service
    .from("reports")
    .select("id, owner_id, report_date, created_at, lab_name, member_id, status, patient_name")
    .eq("id", id)
    .maybeSingle();

  if (!report) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  // Owner-only.
  if (report.owner_id !== user.id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  // Entitlement gate — the doctor PDF is a Pro feature.
  const entitlements = await getUserEntitlements(supabase, user.id);
  if (!entitlements.doctorVisitPdf) {
    const plan = await getUserPlan(supabase, user.id);
    return NextResponse.json(
      { error: "doctor_pdf_locked", plan: effectivePlanLabel(plan) },
      { status: 402 },
    );
  }

  // Load parameters + analysis (same sources as the results page).
  const { data: paramRows } = await service
    .from("report_parameters")
    .select(
      "parameter_id, raw_name, value, canonical_value, unit, ref_low, ref_high, ref_source, flag, quality_flags, parameters(display_name, canonical_unit)",
    )
    .eq("report_id", id);

  const { data: analysisRow } = await service
    .from("analyses")
    .select("output")
    .eq("report_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let analysis: AnalysisOutput | null = null;
  const rawOutput = analysisRow?.output as unknown;
  if (rawOutput && typeof rawOutput === "object" && !Array.isArray(rawOutput)) {
    analysis = rawOutput as AnalysisOutput;
  }

  const view = buildResultsView(
    (paramRows ?? []) as unknown as DbReportParameter[],
    analysis,
  );

  // Previous report (for the "what has changed" section + comparison questions).
  let priorReports: PriorReport[] = [];
  const { data: prev } = await service
    .from("reports")
    .select("id")
    .eq("owner_id", user.id)
    .eq("status", "complete")
    .neq("id", id)
    .order("created_at", { ascending: false })
    .limit(1);
  if (prev && prev.length) {
    const { data: prevParams } = await service
      .from("report_parameters")
      .select("raw_name, value, canonical_value, unit, parameters(display_name, canonical_unit)")
      .eq("report_id", prev[0].id);
    priorReports = [
      {
        label: "your previous report",
        params: (prevParams ?? [])
          .map((r) => {
            const rr = r as unknown as {
              raw_name: string | null;
              value: number | null;
              canonical_value: number | null;
              unit: string | null;
              parameters?: { display_name?: string | null; canonical_unit?: string | null } | null;
            };
            return {
              canonical: rr.parameters?.display_name || rr.raw_name || "",
              // BUG 6: prefer the lab's PRINTED value + unit (never relabel).
              value: rr.value ?? rr.canonical_value ?? 0,
              unit: rr.unit || rr.parameters?.canonical_unit || "",
            };
          })
          .filter((p) => p.canonical),
      },
    ];
  }

  const engineParams: EngineParam[] = view.params.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.refLow,
    refHigh: p.refHigh,
  }));
  const questionGroups = [
    ...generateReportQuestions(engineParams),
    ...generateComparisonQuestions(engineParams, priorReports),
  ];

  const paramInputs: DoctorSummaryParamInput[] = view.params.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    refLow: p.hasRange ? p.refLow : null,
    refHigh: p.hasRange ? p.refHigh : null,
    hasRange: p.hasRange,
    flag: p.flag,
    explanation: p.matched
      ? explanationFor(view.analysisByName[p.canonical]) || undefined
      : undefined,
  }));

  // Family member name, if the report is for one.
  let personName: string | null = null;
  if (report.member_id) {
    const { data: member } = await service
      .from("family_members")
      .select("label")
      .eq("id", report.member_id)
      .maybeSingle();
    personName = (member?.label as string | undefined) ?? null;
  }

  const data = buildDoctorSummaryData({
    params: paramInputs,
    priorParams: priorReports[0]?.params ?? [],
    questionGroups,
    reportDate: report.report_date ?? null,
    uploadDate: (report.created_at as string).slice(0, 10),
    labName: (report.lab_name as string | null) ?? null,
    personName,
    // Whose report — decrypted for display only, NEVER sent to the AI.
    patientName: decryptName((report as { patient_name: string | null }).patient_name),
    generatedOn: new Date().toISOString().slice(0, 10),
  });

  const html = buildDoctorSummaryHtml(data);
  const rendered = await renderPdfFromHtml(html, renderEnvFromProcess());

  if (!rendered.ok) {
    // Loud, honest failure — NEVER return HTML masquerading as a PDF (Phase 4.1).
    console.error(
      `[doctor-summary] PDF render failed for report ${id}: ${rendered.error}`,
    );
    return NextResponse.json(
      {
        error: "pdf_generation_failed",
        message:
          "We couldn't generate the PDF just now — please try again in a moment.",
      },
      { status: 502 },
    );
  }

  // Meter + audit exactly once, only after a successful render.
  await recordDoctorPdfUsage(service, { userId: user.id, reportId: id });

  return new NextResponse(Buffer.from(rendered.bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${doctorSummaryFilename(data)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
