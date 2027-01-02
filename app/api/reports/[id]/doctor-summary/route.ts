import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { pdfLabelsFromMessages, EN_PDF_LABELS, PDF_LOCALES } from "@/lib/pdf/doctor-summary";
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
  doctorSummaryFilename,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { recordDoctorPdfUsage } from "@/lib/pdf/metering";
import { loadEngagementData } from "@/lib/engagement/load";
import { buildProgress, type ProgressReading } from "@/lib/results/progress";
import type { AnalysisOutput } from "@/lib/types";
import { loadDocumentTypes } from "@/lib/documents/store";
import { currentAppCall } from "@/lib/app-api/context";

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
    .select("id, owner_id, report_date, created_at, lab_name, member_id, status, patient_name, age_band, sex")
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

  // The doctor PDF summarises lab values; an explained document has none.
  if ((await loadDocumentTypes(service, [id])).size) {
    return NextResponse.json({ error: "not_a_lab_report" }, { status: 409 });
  }

  // Load parameters + analysis (same sources as the results page).
  // FINAL task-2 — value_text/value_operator (detection-limit + qualitative) are
  // selected DEFENSIVELY so the PDF still generates before migration 0028 is applied.
  const PDF_BASE =
    "parameter_id, raw_name, value, canonical_value, unit, ref_low, ref_high, ref_source, flag, quality_flags, parameters(display_name, canonical_unit)";
  let paramRows: unknown[] | null = null;
  {
    const ext = await service.from("report_parameters").select(`${PDF_BASE}, value_text, value_operator`).eq("report_id", id);
    if (ext.error) {
      const base = await service.from("report_parameters").select(PDF_BASE).eq("report_id", id);
      paramRows = base.data ?? null;
    } else {
      paramRows = ext.data ?? null;
    }
  }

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
  let previousReportDate: string | null = null;
  const { data: prev } = await service
    .from("reports")
    .select("id, report_date, created_at")
    .eq("owner_id", user.id)
    .eq("status", "complete")
    .neq("id", id)
    .order("created_at", { ascending: false })
    .limit(10);
  const prevDocuments = await loadDocumentTypes(service, (prev ?? []).map((r) => r.id as string));
  const previous = (prev ?? []).find((r) => !prevDocuments.has(r.id as string));
  if (previous) {
    const prevRow = previous as { id: string; report_date?: string | null; created_at?: string | null };
    previousReportDate =
      (prevRow.report_date as string | null) ?? (prevRow.created_at ? prevRow.created_at.slice(0, 10) : null);
    const { data: prevParams } = await service
      .from("report_parameters")
      .select("raw_name, value, canonical_value, unit, parameters(display_name, canonical_unit)")
      .eq("report_id", previous.id);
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
    ...generateReportQuestions(engineParams, {
      sex: (report as { sex?: string | null }).sex ?? null,
      ageBand: (report as { age_band?: string | null }).age_band ?? null,
    }),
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
    valueDisplay: p.displayValue,
    refText: p.refText,
    method: p.method,
    enteredByHand: p.enteredByHand,
    explanation: p.matched
      ? explanationFor(view.analysisByName[p.canonical]) || undefined
      : undefined,
    // Redesign Phase 2: the cited one-liner, so the PDF reading explains "so what?".
    bodyRole: p.matched
      ? getParameterPageByCanonical(p.canonical)?.inPlainWords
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

  // Session 4 Task 6 — the progress narrative when 3+ reports exist. Loaded from
  // the user's report series (same source as the annual review), computed
  // deterministically; undefined below 3 reports.
  let progress: Awaited<ReturnType<typeof buildProgress>> | undefined;
  // NIGHT1B task-12 — prior readings (most-recent-first, current report excluded)
  // per canonical, each carrying the range as printed THEN, for the PDF table.
  const priorReadings = new Map<string, { value: number; refLow: number | null; refHigh: number | null }[]>();
  try {
    const eng = await loadEngagementData(supabase, user.id);
    const series = new Map<string, ProgressReading[]>();
    for (const [canonical, readings] of eng.seriesByCanonical) {
      series.set(
        canonical,
        readings.map((r) => ({ value: r.value, refLow: r.refLow, refHigh: r.refHigh, dateISO: r.dateISO })),
      );
      // Sort newest-first, drop the current report's own reading (index 0), keep 3.
      const sorted = [...readings].sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1));
      priorReadings.set(
        canonical,
        sorted.slice(1, 4).map((r) => ({ value: r.value, refLow: r.refLow, refHigh: r.refHigh })),
      );
    }
    progress = buildProgress(series, eng.reports.length);
  } catch {
    progress = undefined;
  }

  const data = buildDoctorSummaryData({
    params: paramInputs,
    priorParams: priorReports[0]?.params ?? [],
    previousReportDate,
    progress,
    priorReadings,
    questionGroups,
    reportDate: report.report_date ?? null,
    uploadDate: (report.created_at as string).slice(0, 10),
    labName: (report.lab_name as string | null) ?? null,
    personName,
    // Whose report — decrypted for display only, NEVER sent to the AI.
    patientName: decryptName((report as { patient_name: string | null }).patient_name),
    // FIX-2 — age band + sex from the report (already loaded above), shown in the
    // PDF header. Age is the stored coarse band, never an exact age.
    patientAge: (report as { age_band?: string | null }).age_band ?? null,
    patientSex: (report as { sex?: string | null }).sex ?? null,
    generatedOn: new Date().toISOString().slice(0, 10),
    // Part B (13.2) — carry the C4 banner when the report has any tumour marker.
    hasTumourMarkers: view.params.some(
      (p) => getParameterPageByCanonical(p.canonical)?.isTumourMarker === true,
    ),
    // Task 9B — qualitative morphology comments (doctor-facing only).
    labComments: analysis?.labComments ?? [],
  });

  // Redesign Phase 6: render the PDF IN-RUNTIME (pdf-lib) — no external Browser
  // Rendering service, so no dependency on secrets that were never configured (the
  // real cause of the broken button). On any failure we return a clear, typed
  // error, NEVER HTML masquerading as a PDF.
  // NIGHT5 Task 4 — render section headings / flag words / triage / framing in the
  // reader's language when rmr_lang_pref is a Devanagari locale (hi). Parameter
  // names, values, units and ranges stay English (set in `data`, never here).
  // NIGHT6 Task 3 — + Telugu, Tamil, Kannada (embedded Noto per script; see
  // lib/pdf/doctor-summary-pdf.ts). Any other preference → the English PDF.
  const localePref = currentAppCall()?.lang ?? (await cookies()).get("rmr_lang_pref")?.value;
  const pdfLocale = localePref && PDF_LOCALES.has(localePref) ? localePref : "en";
  let labels = EN_PDF_LABELS;
  if (pdfLocale !== "en") {
    const tPdf = await getTranslations({ locale: pdfLocale, namespace: "pdf" });
    labels = pdfLabelsFromMessages(pdfLocale, (k) => tPdf(k as "readingOfReport"));
    // The triage sentence is level-keyed in the `results` namespace (Night 4).
    const tRes = await getTranslations({ locale: pdfLocale, namespace: "results" });
    const lvl = data.summary.triageLevel;
    const triageKey = lvl === "all-clear" ? "triageAllClear" : lvl === "timely" ? "triageTimely" : "triageRoutine";
    labels = { ...labels, triageText: tRes(triageKey as "triageAllClear") };
  }

  let bytes: Uint8Array;
  try {
    bytes = await renderDoctorSummaryPdf(data, labels);
  } catch (err) {
    console.error(`[doctor-summary] PDF generation failed for report ${id}: ${String(err)}`);
    return NextResponse.json(
      {
        error: "pdf_generation_failed",
        message: "We couldn't generate the PDF just now — please try again in a moment.",
      },
      { status: 502 },
    );
  }

  // Sanity: the bytes must begin with the %PDF- magic; never serve non-PDF bytes.
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  if (!isPdf) {
    console.error(`[doctor-summary] generator returned non-PDF bytes for report ${id}`);
    return NextResponse.json(
      { error: "pdf_generation_failed", message: "We couldn't generate the PDF just now — please try again in a moment." },
      { status: 502 },
    );
  }

  // Meter + audit exactly once, only after a successful render.
  await recordDoctorPdfUsage(service, { userId: user.id, reportId: id });

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${doctorSummaryFilename(data)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
