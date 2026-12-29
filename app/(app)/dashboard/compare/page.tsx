import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { MESSAGE_LOCALES } from "@/lib/i18n";
import { getTranslations } from "next-intl/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { decryptName } from "@/lib/profile/name";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { CompareTable } from "@/components/CompareTable";
import { CompareSummary } from "@/components/CompareSummary";
import { LockedSection } from "@/components/LockedSection";
import { DoctorSummaryButton } from "@/components/DoctorSummaryButton";
import { SectionErrorBoundary } from "@/components/SectionErrorBoundary";
import { getUserEntitlements } from "@/lib/plans/current";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import {
  buildComparison,
  type CompareParamInput,
  type CompareReportInput,
} from "@/lib/compare/build";
import { loadDocumentTypes } from "@/lib/documents/store";
import { buildCompareChangeSummary } from "@/lib/compare/summary";

// Authenticated app page → never indexed and excluded from the sitemap/llms.txt.
export const metadata: Metadata = {
  title: `Compare your last 3 reports | ${brand.name}`,
  description:
    "See your last three lab reports side by side, one row per test, with exact values from each lab's own report.",
  robots: { index: false, follow: false },
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ person?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard%2Fcompare");

  // Phase 5.2: comparison is PER-PERSON. A report belongs to a family member
  // (member_id) or the account holder (null). Comparing across people would be
  // actively misleading, so we scope the query to exactly one person — never a
  // mix. An absent/`self` param means the account holder (member_id IS NULL).
  const sp = await searchParams;
  const personId = sp.person && sp.person !== "self" ? sp.person : null;

  // Resolve the person's name for the heading (S4 — whose reports these are).
  let personName: string | null = null;
  if (personId) {
    const { data: member } = await supabase
      .from("family_members")
      .select("label")
      .eq("id", personId)
      .eq("owner_id", user.id)
      .maybeSingle();
    personName = (member as { label?: string | null } | null)?.label ?? null;
  }

  // Owner's completed reports for THIS person only (RLS + owner + member scope),
  // newest first.
  let query = supabase
    .from("reports")
    .select("id, report_date, created_at, status, patient_name, lab_name")
    .eq("owner_id", user.id)
    .eq("status", "complete");
  query = personId ? query.eq("member_id", personId) : query.is("member_id", null);
  const { data: reportRows } = await query
    .order("created_at", { ascending: false })
    .limit(12);

  // Only lab reports are comparable.
  const documents = await loadDocumentTypes(supabase, (reportRows ?? []).map((r) => r.id as string));
  const reports = (reportRows ?? []).filter((r) => !documents.has(r.id as string)).slice(0, 3) as Array<{
    id: string;
    report_date: string | null;
    created_at: string;
    status: string;
    patient_name: string | null;
    lab_name: string | null;
  }>;

  if (reports.length < 2) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <h1 className="font-serif text-2xl font-semibold text-ink">
          Compare your last 3 reports
        </h1>
        {personName && (
          <p className="mt-2 text-sm font-medium text-ink" data-testid="compare-person">
            {personName}
          </p>
        )}
        <p className="mt-3 text-muted">
          {personName
            ? `${personName} needs at least two completed reports to compare. Upload another for them and their results will line up side by side here.`
            : "You need at least two completed reports to compare. Upload another report and your results will line up side by side here."}
        </p>
        <Link
          href="/upload"
          className="mt-6 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Analyse another report
        </Link>
      </div>
    );
  }

  // Load parameters for these reports in one query (deterministic values/flags).
  const service = createServiceClient();
  const ids = reports.map((r) => r.id);
  const { data: paramRows } = await service
    .from("report_parameters")
    .select("report_id, raw_name, value, canonical_value, unit, ref_low, ref_high, flag, parameters(display_name, category)")
    .in("report_id", ids);

  const paramsByReport = new Map<string, CompareParamInput[]>();
  for (const r of (paramRows ?? []) as unknown[]) {
    const row = r as {
      report_id: string;
      raw_name: string | null;
      value: number | null;
      canonical_value: number | null;
      unit: string | null;
      ref_low: number | null;
      ref_high: number | null;
      flag: string;
      parameters?: { display_name?: string | null; category?: string | null } | null;
    };
    const arr = paramsByReport.get(row.report_id) ?? [];
    arr.push({
      canonical: row.parameters?.display_name || row.raw_name || "",
      category: row.parameters?.category ?? null,
      // BUG 6: the lab's PRINTED value pairs with its PRINTED unit (below).
      value: row.value ?? row.canonical_value,
      unit: row.unit,
      flag: row.flag,
      // Phase 2: the lab's PRINTED reference bounds, shown per-lab-aware below.
      refLow: row.ref_low,
      refHigh: row.ref_high,
    });
    paramsByReport.set(row.report_id, arr);
  }

  const compareInput: CompareReportInput[] = reports.map((r) => ({
    id: r.id,
    report_date: r.report_date,
    created_at: r.created_at,
    // Decrypted for display only — distinguishes different people's reports.
    patientName: decryptName(r.patient_name) || null,
    // Phase 2: the identified lab name decides shared vs per-cell ranges.
    labName: r.lab_name,
    params: paramsByReport.get(r.id) ?? [],
  }));

  const comparison = buildComparison(compareInput);

  // Redesign Phase 7: the one-liner (what each parameter IS) for every row, and a
  // deterministic "what changed" reading — the same cited-content sourcing as the
  // results page. Content lookup lives here (the pure builders take a resolver).
  const bodyRoleOf = (canonical: string) =>
    getParameterPageByCanonical(canonical)?.inPlainWords ?? undefined;
  const oneLiners: Record<string, string> = {};
  for (const grp of comparison.groups) {
    for (const row of grp.rows) {
      const ol = bodyRoleOf(row.canonical);
      if (ol) oneLiners[row.canonical] = ol;
    }
  }
  const changeSummary = buildCompareChangeSummary(comparison);
  // NIGHT4 — localise the compare reading via the reader's rmr_lang_pref (the page
  // is already dynamic/auth-gated). Unset/en → English, byte-identical to before.
  const localePref = (await cookies()).get("rmr_lang_pref")?.value;
  const locale = localePref && MESSAGE_LOCALES.has(localePref) ? localePref : "en";
  const c = await getTranslations({ locale, namespace: "compare" });
  const changeCountLabel = c("countChanged", { count: changeSummary.changedCount });
  const changeLabels = {
    new: c("new"), persistent: c("persistent"), resolved: c("resolved"),
    improved: c("improved"), worsened: c("worsened"),
  };

  const entitlements = await getUserEntitlements(supabase, user.id);
  const g = await getTranslations("gating");
  const newestReportId = reports[0].id;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/dashboard" className="hover:text-ink">
          Your reports
        </Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">Compare</span>
      </nav>

      <h1 className="mt-3 font-serif text-3xl font-semibold text-ink">
        Compare your last 3 reports
      </h1>

      {/* Whose reports these are (S4) — never a mix across people (Phase 5.2). */}
      {personName && (
        <p className="mt-2 font-medium text-ink" data-testid="compare-person">
          {personName}
        </p>
      )}

      <p className="mt-3 text-sm leading-relaxed text-muted">
        Each value comes from that report&rsquo;s own lab. Reference ranges can
        differ between labs, so read a change alongside its own range and discuss
        it with your doctor [CLSI, C28-A3].
      </p>

      {/* What changed — a deterministic reading, gated as interpretation (the
          values themselves are always visible below). Free users see the unlock. */}
      {changeSummary.hasContent && (
        <div className="mt-6" data-testid="compare-summary-slot">
          <LockedSection
            locked={!entitlements.trendInsights}
            heading={g("summaryHeading")}
            body={g("summaryBody")}
            benefits={[g("benefitSummary"), g("benefitTrends")]}
            ctaLabel={g("cta")}
            placeholderLines={4}
            testId="compare-summary-lock"
          >
            <SectionErrorBoundary
              reportId={newestReportId}
              label="compare-summary"
              message="We couldn't display this reading just now. Your comparison is still shown below."
              testId="compare-summary-error"
            >
              <CompareSummary
                summary={changeSummary}
                heading={c("heading")}
                countLabel={changeCountLabel}
                changeLabels={changeLabels}
                readTogetherLabel={c("readTogether")}
              />
            </SectionErrorBoundary>
          </LockedSection>
        </div>
      )}

      <div className="mt-6">
        <CompareTable comparison={comparison} oneLiners={oneLiners} />
      </div>

      {/* Summary PDF for your doctor — a Pro feature. The comparison numbers above
          are always fully visible; only the PDF tool is gated. */}
      <div className="mt-8">
        <LockedSection
          locked={!entitlements.doctorVisitPdf}
          heading={g("pdfHeading")}
          body={g("pdfBody")}
          benefits={[g("benefitPdf"), g("benefitTrends")]}
          ctaLabel={g("cta")}
          placeholderLines={2}
          testId="doctor-pdf-lock"
        >
          <DoctorSummaryButton reportId={newestReportId} />
        </LockedSection>
      </div>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
