import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/server";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { ReportSummary } from "@/components/ReportSummary";
import { SystemResults } from "@/components/SystemResults";
import { AppointmentGuide } from "@/components/AppointmentGuide";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { buildReportSummary, type SynthParam } from "@/lib/results/synthesis";
import { groupResultsBySystem } from "@/lib/results/system-groups";
import { buildAppointmentGuide } from "@/lib/results/appointment-guide";
import { generateReportQuestions, type EngineParam } from "@/lib/questions/generate";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { decideSharedLink, isValidShareToken } from "@/lib/share/token";
import type { AnalysisOutput } from "@/lib/types";

export const metadata = { robots: { index: false, follow: false } };

/** A calm full-page message (expired / not found), no personal data, no nav prompts. */
function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6" data-testid="share-notice" data-share-view>
      <h1 className="font-serif text-2xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-muted">{body}</p>
    </div>
  );
}

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // Validate the token shape before any DB hit.
  if (!isValidShareToken(token)) {
    return <Notice title="This link was not found" body="The link may be incorrect or it may have been removed." />;
  }

  const service = createServiceClient();
  // Dormant-safe: the shared_links table is created by a manual DDL step. If it is
  // absent (or the token is unknown), treat it as not-found — never a crash.
  let found = false;
  let reportId: string | null = null;
  let expiresAtISO: string | null = null;
  try {
    const { data } = await service
      .from("shared_links")
      .select("report_id, expires_at")
      .eq("token", token)
      .maybeSingle();
    if (data) {
      found = true;
      reportId = data.report_id as string;
      expiresAtISO = data.expires_at as string;
    }
  } catch {
    found = false;
  }

  const verdict = decideSharedLink({ found, expiresAtISO, nowISO: new Date().toISOString() });
  if (verdict === "expired") {
    return <Notice title="This link has expired" body="Shared links are valid for 72 hours. Please ask for a fresh link." />;
  }
  if (verdict === "not_found" || !reportId) {
    return <Notice title="This link was not found" body="The link may be incorrect or it may have been removed." />;
  }

  // Load the report's deterministic results — the SAME sources as the results page,
  // but we render only the doctor-facing summary. We NEVER read or show the patient
  // name, the owner, plan/pricing, upload controls or account nav (Task 20 safety).
  const { data: report } = await service
    .from("reports")
    .select("id, status")
    .eq("id", reportId)
    .maybeSingle();
  if (!report || report.status !== "complete") {
    return <Notice title="This link was not found" body="The link may be incorrect or it may have been removed." />;
  }

  const BASE_COLS =
    "parameter_id, raw_name, value, canonical_value, unit, ref_low, ref_high, ref_source, ref_text, flag, quality_flags, parameters(display_name, canonical_unit)";
  let paramRows: unknown[] | null = null;
  {
    const ext = await service.from("report_parameters").select(`${BASE_COLS}, value_text, value_operator`).eq("report_id", reportId);
    paramRows = ext.error
      ? (await service.from("report_parameters").select(BASE_COLS).eq("report_id", reportId)).data ?? null
      : ext.data ?? null;
  }
  const { data: analysisRow } = await service
    .from("analyses").select("output").eq("report_id", reportId)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  let analysis: AnalysisOutput | null = null;
  const rawOutput = analysisRow?.output as unknown;
  if (rawOutput && typeof rawOutput === "object" && !Array.isArray(rawOutput)) analysis = rawOutput as AnalysisOutput;

  const view = buildResultsView((paramRows ?? []) as unknown as DbReportParameter[], analysis);
  const ordered = view.params;

  const synthParams: SynthParam[] = ordered.map((p) => ({
    canonical: p.canonical, value: p.value, unit: p.unit, flag: p.flag,
    refLow: p.hasRange ? p.refLow : null, refHigh: p.hasRange ? p.refHigh : null,
    bodyRole: getParameterPageByCanonical(p.canonical)?.inPlainWords,
    word: p.isQualitative && p.displayValue && p.refText ? { value: p.displayValue, expected: p.refText.replace(/\s+/g, " ").trim() } : undefined,
  }));
  const reportSummary = buildReportSummary(synthParams, { partACap: Infinity });

  const engineParams: EngineParam[] = ordered.map((p) => ({
    canonical: p.canonical, value: p.value, unit: p.unit, flag: p.flag, refLow: p.refLow, refHigh: p.refHigh,
  }));
  const appointmentGuide = buildAppointmentGuide({
    params: engineParams.map((p) => ({ canonical: p.canonical, flag: p.flag })),
    questions: generateReportQuestions(engineParams, { sex: null, ageBand: null }).flatMap((g) => g.questions),
  });

  const t = await getTranslations({ locale: "en", namespace: "results" });
  const triageKey = reportSummary.triageLevel === "all-clear" ? "triageAllClear" : reportSummary.triageLevel === "timely" ? "triageTimely" : "triageRoutine";
  const summaryLabels = {
    heading: t("summaryReadingHeading"), standOut: t("summaryStandOut"), readTogether: t("summaryReadTogether"),
    reassuring: t("summaryReassuring"), steady: t("summarySteady"), cannotTell: t("summaryCannotTell"),
    triageText: t(triageKey as "summaryReadingHeading"), partAMore: t("partAMore", { count: reportSummary.partAOverflow }), learnMore: t("learnMoreArrow"),
  };
  const grouped = groupResultsBySystem(view.params);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6" data-testid="shared-report" data-share-view>
      <p className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1 text-xs text-muted" data-testid="share-readonly">
        <Check className="size-3.5 text-status-good" aria-hidden /> Shared summary — read-only
      </p>
      <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">A blood test summary to discuss</h1>
      <div className="mt-4"><MedicalDisclaimer /></div>

      {reportSummary.hasContent && (
        <div className="mt-6"><ReportSummary summary={reportSummary} labels={summaryLabels} /></div>
      )}

      <div className="mt-8">
        <SystemResults grouped={grouped} labels={{
          heading: t("systemHeading"), tested: t("systemTested"), tripletOut: t("systemTripletOut"),
          tripletWithin: t("systemTripletWithin"), withinHealthy: t("systemWithinHealthy", { count: grouped.totalWithinRange }),
          fraction: (out, tested) => t("systemFraction", { out, tested }), groupOut: t("systemGroupOut"),
          groupWithin: t("systemGroupWithin"), groupNotTested: t("systemGroupNotTested"), notTestedNote: t("systemNotTestedNote"),
        }} />
      </div>

      <div className="mt-8" data-testid="share-appointment-guide"><AppointmentGuide guide={appointmentGuide} /></div>

      <div className="mt-10"><MedicalDisclaimer variant="inline" /></div>
    </div>
  );
}
