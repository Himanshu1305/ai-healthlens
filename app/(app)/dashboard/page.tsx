import { redirect } from "next/navigation";
import Link from "next/link";
import { Check, TriangleAlert, OctagonAlert, HelpCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { loadEngagementData } from "@/lib/engagement/load";
import { detectImprovement, buildImprovementCopy } from "@/lib/engagement/trends";
import { familyCompleteness } from "@/lib/engagement/family";
import { LockedSection } from "@/components/LockedSection";
import { getUserEntitlements } from "@/lib/plans/current";
import {
  buildReportCard,
  sortReports,
  type CardParam,
  type DashboardReport,
  type CardTone,
  type ReportCardVM,
} from "@/lib/dashboard/report-card";

function EmptyIllustration() {
  return (
    <svg viewBox="0 0 240 60" className="h-16 w-60" aria-hidden>
      <line x1="10" y1="30" x2="230" y2="30" stroke="var(--brand)" strokeOpacity="0.2" strokeWidth="2" />
      {[30, 90, 150, 210].map((cx) => (
        <circle key={cx} cx={cx} cy="30" r="6" fill="var(--brand)" fillOpacity="0.2" />
      ))}
    </svg>
  );
}

const TONE: Record<CardTone, { text: string; Icon: typeof Check }> = {
  good: { text: "text-status-good", Icon: Check },
  warn: { text: "text-status-warn", Icon: TriangleAlert },
  critical: { text: "text-status-critical", Icon: OctagonAlert },
  muted: { text: "text-muted", Icon: HelpCircle },
};

function FlagSummary({ vm }: { vm: ReportCardVM }) {
  const c = TONE[vm.flags.tone];
  const Icon = c.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${c.text}`}>
      <Icon className="size-4 shrink-0" aria-hidden />
      {vm.flags.label}
    </span>
  );
}

function ReportCard({ vm }: { vm: ReportCardVM }) {
  return (
    <Link
      href={`/results/${vm.id}`}
      className="block rounded-xl border border-hairline bg-surface p-card hover:border-brand/50"
      data-testid="report-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-ink tabular-nums" data-testid="card-test-date">
            {vm.testDate.isUpload ? `Uploaded ${vm.testDate.label}` : vm.testDate.label}
          </p>
          <p className="text-sm text-muted" data-testid="card-lab-name">
            {vm.labName}
          </p>
        </div>
        <FlagSummary vm={vm} />
      </div>

      {vm.panels.labels.length > 0 && (
        <p className="mt-3 text-sm text-ink/80" data-testid="card-panels">
          {vm.panels.labels.join(" · ")}
          {vm.panels.moreCount > 0 && (
            <span className="text-muted"> +{vm.panels.moreCount} more</span>
          )}
        </p>
      )}

      {vm.headline && (
        <p
          className={`mt-2 text-sm font-medium tabular-nums ${TONE[vm.headline.tone].text}`}
          data-testid="card-headline"
        >
          {vm.headline.name} {vm.headline.value} {vm.headline.unit} ({vm.headline.flagLabel})
        </p>
      )}
    </Link>
  );
}

function PendingCard({
  id,
  dateLabel,
  statusLabel,
}: {
  id: string;
  dateLabel: string;
  statusLabel: string;
}) {
  return (
    <Link
      href={`/results/${id}`}
      className="flex items-center justify-between rounded-xl border border-hairline bg-surface p-card hover:border-brand/50"
      data-testid="report-card"
    >
      <span className="font-medium text-ink tabular-nums">{dateLabel}</span>
      <span className="text-sm text-muted">{statusLabel}</span>
    </Link>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard");

  const t = await getTranslations("dashboard");
  const g = await getTranslations("gating");
  const entitlements = await getUserEntitlements(supabase, user.id);
  const { data } = await supabase
    .from("reports")
    .select("id, created_at, report_date, lab_name, panel_summary, status")
    .eq("owner_id", user.id);

  const reports = sortReports((data ?? []) as DashboardReport[]);

  if (reports.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6" data-testid="dashboard-empty">
        <div className="flex justify-center">
          <EmptyIllustration />
        </div>
        <h1 className="mt-6 font-serif text-2xl font-semibold text-ink">{t("emptyTitle")}</h1>
        <p className="mt-2 text-muted">{t("emptyBody")}</p>
        <Link
          href="/upload"
          className="mt-6 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("emptyCta")}
        </Link>
      </div>
    );
  }

  // Load all parameters for the user's COMPLETE reports in one query, grouped by
  // report. Deterministic flags/values only — the AI is never consulted here.
  const service = createServiceClient();
  const completeIds = reports.filter((r) => r.status === "complete").map((r) => r.id);
  const paramsByReport = new Map<string, CardParam[]>();
  if (completeIds.length) {
    const { data: rows } = await service
      .from("report_parameters")
      .select("report_id, raw_name, value, canonical_value, unit, flag, ref_low, ref_high, parameters(display_name)")
      .in("report_id", completeIds);
    for (const r of (rows ?? []) as unknown[]) {
      const row = r as {
        report_id: string;
        raw_name: string | null;
        value: number | null;
        canonical_value: number | null;
        unit: string | null;
        flag: string;
        ref_low: number | null;
        ref_high: number | null;
        parameters?: { display_name?: string | null } | null;
      };
      const arr = paramsByReport.get(row.report_id) ?? [];
      arr.push({
        canonical: row.parameters?.display_name || row.raw_name || "",
        // BUG 6: the lab's PRINTED value pairs with its PRINTED unit.
        value: row.value ?? row.canonical_value,
        unit: row.unit,
        flag: row.flag,
        refLow: row.ref_low,
        refHigh: row.ref_high,
      });
      paramsByReport.set(row.report_id, arr);
    }
  }

  const statusLabel = (s: string) =>
    s === "failed" ? t("statusFailed") : t("statusProcessing");

  // Ethical engagement surfaces (unchanged): genuine improvement + factual family.
  const nowISO = new Date().toISOString();
  const eng = await loadEngagementData(supabase, user.id);
  const improvements: string[] = [];
  for (const [canonical, series] of eng.seriesByCanonical) {
    const imp = detectImprovement(series);
    if (imp) improvements.push(buildImprovementCopy(canonical, imp, series[series.length - 1]?.unit ?? ""));
  }
  const family = familyCompleteness(eng.family, nowISO);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6" data-testid="dashboard-timeline">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
        <Link
          href="/upload"
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("uploadAnother")}
        </Link>
      </div>

      {/* Trend summary — "what the pattern across reports means". Interpretation,
          so gated behind Pro. The raw numbers + arrows stay fully free on the
          report cards below and on /dashboard/compare. */}
      {improvements.length > 0 && (
        <div className="mt-6">
          <LockedSection
            locked={!entitlements.trendInsights}
            heading={g("trendHeading")}
            body={g("trendBody")}
            benefits={[g("benefitTrends"), g("benefitPdf")]}
            ctaLabel={g("cta")}
            testId="trend-summary-lock"
          >
            <section
              data-testid="improvement-surface"
              className="rounded-xl border border-status-good/30 bg-status-good/10 p-4"
            >
              <h2 className="text-sm font-medium text-status-good">
                {t("improvementTitle")}
              </h2>
              <ul className="mt-2 space-y-1 text-sm text-ink tabular-nums">
                {improvements.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          </LockedSection>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        {reports.length >= 2 && (
          <Link
            href="/dashboard/compare"
            className="font-medium text-brand hover:underline"
            data-testid="compare-link"
          >
            Compare last 3 reports
          </Link>
        )}
        {family.total > 0 && <span data-testid="family-completeness">{family.label}</span>}
        <Link href="/annual-review" className="text-brand hover:underline">
          {t("annualReviewLink")}
        </Link>
      </div>

      <ul className="mt-8 space-y-3" data-testid="report-cards">
        {reports.map((r) =>
          r.status === "complete" ? (
            <li key={r.id}>
              <ReportCard vm={buildReportCard(r, paramsByReport.get(r.id) ?? [])} />
            </li>
          ) : (
            <li key={r.id}>
              <PendingCard
                id={r.id}
                dateLabel={
                  r.report_date
                    ? buildReportCard(r, []).testDate.label
                    : `Uploaded ${buildReportCard(r, []).testDate.label}`
                }
                statusLabel={statusLabel(r.status)}
              />
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
