import { redirect } from "next/navigation";
import Link from "next/link";
import { Check, TriangleAlert, OctagonAlert, HelpCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { loadEngagementData } from "@/lib/engagement/load";
import { familyCompleteness } from "@/lib/engagement/family";
import {
  buildReportCard,
  reportDateLine,
  sortReports,
  visibleReports,
  type CardParam,
  type DashboardReport,
  type CardTone,
  type ReportCardVM,
} from "@/lib/dashboard/report-card";
import { decryptName } from "@/lib/profile/name";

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
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium ${c.text}`}
      data-testid="card-flags"
    >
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
        <div className="min-w-0">
          {/* Whose report — shown when a name was extracted (S4). Placed above
              the date so a family member's report is identifiable at a glance.
              Truncates so a very long name never breaks the card at 390px. */}
          {vm.patientName && (
            <p className="truncate font-medium text-ink" data-testid="card-patient-name">
              {vm.patientName}
            </p>
          )}
          {/* Always a labelled date — never bare (Phase 3.1). */}
          <p
            className={`tabular-nums ${vm.patientName ? "text-sm text-muted" : "font-medium text-ink"}`}
            data-testid="card-test-date"
          >
            {reportDateLine(vm.testDate)}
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
      {/* Finding 4: no single headline value — the flag count above is enough. */}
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
  const { data } = await supabase
    .from("reports")
    .select("id, created_at, report_date, lab_name, panel_summary, status, patient_name")
    .eq("owner_id", user.id)
    // Finding 2: a failed report gave the user nothing — never list it. Retained
    // in the DB, filtered from display (belt-and-suspenders with visibleReports).
    .neq("status", "failed");

  // Decrypt the extracted patient name here (Phase 3.3) so the pure card builder
  // stays I/O-free. A null/empty name renders nothing — never a placeholder.
  const rawReports = ((data ?? []) as Array<DashboardReport & { patient_name?: string | null }>).map(
    (r) => ({ ...r, patientName: decryptName(r.patient_name) || null }),
  );
  const reports = visibleReports(sortReports(rawReports as DashboardReport[]));

  if (reports.length === 0) {
    const steps = [
      { title: t("emptyStep1Title"), body: t("emptyStep1Body") },
      { title: t("emptyStep2Title"), body: t("emptyStep2Body") },
      { title: t("emptyStep3Title"), body: t("emptyStep3Body") },
    ];
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6" data-testid="dashboard-empty">
        <div className="flex justify-center">
          <EmptyIllustration />
        </div>
        <h1 className="mt-6 text-center font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("emptyTitle")}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted">{t("emptyBody")}</p>

        {/* Three steps — what happens when you upload. */}
        <ol className="mt-8 grid gap-4 sm:grid-cols-3" data-testid="empty-steps">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-hairline bg-surface p-card">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand/10 font-serif text-sm font-semibold text-brand">
                {i + 1}
              </span>
              <p className="mt-3 font-medium text-ink">{s.title}</p>
              <p className="mt-1 text-sm text-muted">{s.body}</p>
            </li>
          ))}
        </ol>

        {/* What you'll see + what's free. */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-hairline bg-surface p-card">
            <h2 className="font-serif text-lg font-semibold text-ink">{t("emptySeeTitle")}</h2>
            <p className="mt-1 text-sm text-muted">{t("emptySeeBody")}</p>
          </div>
          <div className="rounded-xl border border-brand/30 bg-brand/5 p-card">
            <h2 className="font-serif text-lg font-semibold text-ink">{t("emptyFreeTitle")}</h2>
            <p className="mt-1 text-sm text-ink/80">{t("emptyFreeBody")}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center">
          <Link
            href="/upload"
            className="inline-flex rounded-md bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            {t("emptyCta")}
          </Link>
          {/* Calm privacy line — the moat, on the first screen. */}
          <p className="mt-5 text-center text-sm text-muted">
            {t("emptyPrivacyLine")}{" "}
            <Link href="/privacy-first" className="font-medium text-brand hover:underline">
              {t("emptyPrivacyLink")}
            </Link>
          </p>
        </div>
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

  // Ethical engagement surface (factual family completeness). Finding 6: the
  // single cherry-picked "Moving in the right direction — your basophils moved
  // from 1.1 to 0.8%" banner is REMOVED — one arbitrary parameter is not a
  // summary and duplicated noise the comparison page now carries as a real
  // change summary. Genuine cross-report reading lives on /dashboard/compare.
  const nowISO = new Date().toISOString();
  const eng = await loadEngagementData(supabase, user.id);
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

      {/* Finding 5: the cross-report links read as body text before. Give them
          clear button affordance with ≥44px targets so they are obviously
          tappable actions, not prose. */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {reports.length >= 2 && (
          <Link
            href="/dashboard/compare"
            className="inline-flex min-h-11 items-center rounded-md border border-brand/40 bg-brand/5 px-4 py-2 text-sm font-medium text-brand hover:bg-brand/10"
            data-testid="compare-link"
          >
            {t("compareLastReports")}
          </Link>
        )}
        <Link
          href="/annual-review"
          className="inline-flex min-h-11 items-center rounded-md border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-brand/50"
          data-testid="annual-review-link"
        >
          {t("annualReviewLink")}
        </Link>
        {family.total > 0 && (
          <span className="text-sm text-muted" data-testid="family-completeness">
            {family.label}
          </span>
        )}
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
                dateLabel={reportDateLine(buildReportCard(r, []).testDate)}
                statusLabel={statusLabel(r.status)}
              />
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
