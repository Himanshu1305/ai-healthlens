import { redirect } from "next/navigation";
import Link from "next/link";
import { Check, TriangleAlert, OctagonAlert, HelpCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { savedLocale } from "@/lib/i18n/saved-lang";
import { localeDir } from "@/lib/i18n";
import { htmlLangFor } from "@/lib/i18n/home-lang";
import { langFontStyle } from "@/content/i18n/fonts";
import { isBetaActive } from "@/lib/beta";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { loadEngagementData } from "@/lib/engagement/load";
import { familyCompleteness } from "@/lib/engagement/family";
import {
  buildReportCard,
  reportDateLine,
  localDate,
  panelLabelKey,
  sortReports,
  visibleReports,
  type CardParam,
  type DashboardReport,
  type CardTone,
  type ReportCardVM,
} from "@/lib/dashboard/report-card";
import { decryptName } from "@/lib/profile/name";
import {
  buildPersonList,
  resolveSelectedPerson,
  filterReportsForPerson,
  shouldShowSelector,
  personHeading,
} from "@/lib/dashboard/person-selector";
import { PersonSelector } from "@/components/PersonSelector";
import { DeleteReportControl } from "@/components/DeleteReportControl";
import { compareAvailability } from "@/lib/dashboard/compare-availability";
import { loadDocumentTypes } from "@/lib/documents/store";
import { DOCUMENT_TYPE_KEY } from "@/components/DocumentExplanation";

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

/** 30 Dec 2026 — the card's words in the reader's language (built on the server). */
type CardText = {
  date: (vm: ReportCardVM) => string;
  flags: (vm: ReportCardVM) => string;
  panel: (label: string) => string;
  more: (n: number) => string;
};

function FlagSummary({ vm, text }: { vm: ReportCardVM; text?: CardText }) {
  const c = TONE[vm.flags.tone];
  const Icon = c.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium ${c.text}`}
      data-testid="card-flags"
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {text ? text.flags(vm) : vm.flags.label}
    </span>
  );
}

function ReportCard({
  vm,
  personLabel,
  documentLabel,
  text,
}: {
  vm: ReportCardVM;
  text?: CardText;
  personLabel?: string | null;
  /** Set for an explained document, which has no flag count. */
  documentLabel?: string | null;
}) {
  // Whose report (S4): the extracted name if we have one, else — when a family
  // member is selected — that person's name, so EVERY card in a filtered view
  // is unmistakably theirs, not only the selector.
  const whose = vm.patientName || personLabel || null;
  return (
    <Link
      href={`/results/${vm.id}`}
      className="block p-card"
      data-testid="report-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {/* Whose report — shown when known (S4). Placed above the date so a
              family member's report is identifiable at a glance. Truncates so a
              very long name never breaks the card at 390px. */}
          {whose && (
            <p className="truncate font-medium text-ink" data-testid="card-patient-name">
              {whose}
            </p>
          )}
          {/* Always a labelled date — never bare (Phase 3.1). */}
          <p
            className={`tabular-nums ${whose ? "text-sm text-muted" : "font-medium text-ink"}`}
            data-testid="card-test-date"
          >
            {text ? text.date(vm) : reportDateLine(vm.testDate)}
          </p>
          <p className="text-sm text-muted" data-testid="card-lab-name">
            {vm.labName}
          </p>
        </div>
        {documentLabel ? (
          <span className="text-sm font-medium text-brand" data-testid="card-document-type">
            {documentLabel}
          </span>
        ) : (
          <FlagSummary vm={vm} text={text} />
        )}
      </div>

      {vm.panels.labels.length > 0 && (
        <p className="mt-3 text-sm text-ink/80" data-testid="card-panels">
          {vm.panels.labels.map((l) => (text ? text.panel(l) : l)).join(" · ")}
          {vm.panels.moreCount > 0 && (
            <span className="text-muted"> {text ? text.more(vm.panels.moreCount) : `+${vm.panels.moreCount} more`}</span>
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
      className="flex items-center justify-between p-card"
      data-testid="report-card"
    >
      <span className="font-medium text-ink tabular-nums">{dateLabel}</span>
      <span className="text-sm text-muted">{statusLabel}</span>
    </Link>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ person?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard");

  // 30 Dec 2026 — the dashboard follows the reader's saved language.
  const locale = await savedLocale();
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const beta = isBetaActive();
  const hl = htmlLangFor(locale);
  type DashKey = Parameters<typeof t>[0];
  const cardText = {
    date: (vm: ReportCardVM) =>
      locale === "en"
        ? reportDateLine(vm.testDate)
        : t(vm.testDate.isUpload ? "cardUploaded" : "cardTested", {
            date: localDate(vm.testDate.iso, vm.testDate.label, hl),
          }),
    flags: (vm: ReportCardVM) =>
      vm.flags.unreadable
        ? t("cardUnreadable")
        : vm.flags.count === 0
          ? t("cardAllInRange")
          : t("cardFlagged", { count: vm.flags.count }),
    panel: (label: string) => {
      const k = panelLabelKey(label);
      return k ? t(k as DashKey) : label;
    },
    more: (n: number) => t("cardMore", { count: n }),
  };
  const deleteLabels = {
    deleteReport: t("delDelete"),
    deleteReportConfirm: t("delConfirm"),
    // A plain string with {name} (functions cannot cross to a client component).
    deleteReportConfirmMember: t.raw("delConfirmMember") as string,
    deleteAttestPermission: t("delAttest"),
    deleteAttestSignaturePlaceholder: t("delSignPlaceholder"),
    deleteReportYes: t("delYes"),
    deleteReportError: t("delError"),
    cancel: t("delCancel"),
  };
  const langAttrs = {
    lang: htmlLangFor(locale),
    dir: localeDir(locale),
    style: langFontStyle(locale) as React.CSSProperties,
  };
  const { data } = await supabase
    .from("reports")
    .select("id, created_at, report_date, lab_name, panel_summary, status, patient_name, member_id")
    .eq("owner_id", user.id)
    // Finding 2: a failed report gave the user nothing — never list it. Retained
    // in the DB, filtered from display (belt-and-suspenders with visibleReports).
    .neq("status", "failed");

  // Decrypt the extracted patient name here (Phase 3.3) so the pure card builder
  // stays I/O-free. A null/empty name renders nothing — never a placeholder.
  const rawReports = ((data ?? []) as Array<DashboardReport & { patient_name?: string | null }>).map(
    (r) => ({ ...r, patientName: decryptName(r.patient_name) || null }),
  );
  const allReports = visibleReports(sortReports(rawReports as DashboardReport[]));

  if (allReports.length === 0) {
    const steps = [
      { title: t("emptyStep1Title"), body: t("emptyStep1Body") },
      { title: t("emptyStep2Title"), body: t("emptyStep2Body") },
      { title: t("emptyStep3Title"), body: t("emptyStep3Body") },
    ];
    return (
      <div className="px-4 py-16 sm:px-6" data-testid="dashboard-empty" {...langAttrs}>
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
            <h2 className="font-serif text-lg font-semibold text-ink">{t(beta ? "emptyFreeTitleBeta" : "emptyFreeTitle")}</h2>
            <p className="mt-1 text-sm text-ink/80">{t(beta ? "emptyFreeBodyBeta" : "emptyFreeBody")}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center">
          <Link
            href="/upload"
            className="inline-flex rounded-md bg-brand px-6 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            {t(beta ? "emptyCtaBeta" : "emptyCta")}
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

  // Family person selector (Phase 4). Resolve the account holder's name and the
  // family members, build the person list, and read the selected person from the
  // ?person= param (defaults to the account holder). The list is then filtered to
  // that person; a report with no member_id (the holder's own, or one whose
  // extracted name matched nobody) stays under the account holder (Phase 4.4).
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  const accountName = decryptName((profileRow as { display_name?: string | null } | null)?.display_name);
  const { data: memberRows } = await supabase
    .from("family_members")
    .select("id, label")
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  const members = ((memberRows ?? []) as Array<{ id: string; label: string }>);
  // A report's family-member label (for the deletion attestation), or null when
  // it is the account holder's own report.
  const memberLabelFor = (r: { member_id?: string | null }): string | null =>
    r.member_id ? members.find((m) => m.id === r.member_id)?.label ?? "this person" : null;

  const persons = buildPersonList(accountName, members);
  const sp = await searchParams;
  const selectedPerson = resolveSelectedPerson(persons, sp.person);
  const showSelector = shouldShowSelector(members);
  const reports = filterReportsForPerson(allReports, selectedPerson);
  // The name to stamp on every card of a NON-self selection (S4).
  const personLabel = selectedPerson.isSelf ? null : selectedPerson.name;
  // Comparison availability is PER-PERSON (Phase 5) — computed from this
  // person's reports only, so it never offers to compare across people.
  const documents = await loadDocumentTypes(supabase, reports.map((r) => r.id));
  const d = await getTranslations({ locale, namespace: "documents" });
  const compare = compareAvailability(reports.filter((r) => !documents.has(r.id)).length);

  // Load all parameters for the selected person's COMPLETE reports in one query,
  // grouped by report. Deterministic flags/values only — the AI is never here.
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
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6" data-testid="dashboard-timeline" {...langAttrs}>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
        <Link
          href="/upload"
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("uploadAnother")}
        </Link>
      </div>

      {/* Family person selector (Phase 4) — hidden entirely when there is no
          family (a one-option dropdown is noise). The selected person's name is
          ALSO shown as a heading here, unmistakable outside the dropdown (S4). */}
      {showSelector && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <h2
            className="font-serif text-lg font-semibold text-ink"
            data-testid="selected-person-heading"
          >
            {personHeading(selectedPerson)}
          </h2>
          <PersonSelector persons={persons} selectedId={selectedPerson.id} />
        </div>
      )}

      {/* Finding 5: the cross-report links read as body text before. Give them
          clear button affordance with ≥44px targets so they are obviously
          tappable actions, not prose. */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {compare.available && (
          <Link
            href={selectedPerson.isSelf ? "/dashboard/compare" : `/dashboard/compare?person=${selectedPerson.id}`}
            className="inline-flex min-h-11 items-center rounded-md border border-brand/40 bg-brand/5 px-4 py-2 text-sm font-medium text-brand hover:bg-brand/10"
            data-testid="compare-link"
          >
            {t("compareLastReports")}
          </Link>
        )}
        <Link
          href="/dashboard/questions"
          className="inline-flex min-h-11 items-center rounded-md border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-brand/50"
          data-testid="questions-notebook-link"
        >
          {t("questionsNotebookLink")}
        </Link>
        <Link
          href="/annual-review"
          className="inline-flex min-h-11 items-center rounded-md border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-brand/50"
          data-testid="annual-review-link"
        >
          {t("annualReviewLink")}
        </Link>
        {/* AGENT 6.2 — an entry point to the health agent on the most recent
            report's results page (the agent tab is first; free users see the
            upsell there, never a broken state). */}
        {reports.length > 0 && (
          <Link
            href={`/results/${reports[0].id}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-brand/40 bg-brand/5 px-4 py-2 text-sm font-medium text-brand hover:bg-brand/10"
            data-testid="ask-agent-link"
          >
            {t("askAgentLink")}
          </Link>
        )}
        {family.total > 0 && (
          <span className="text-sm text-muted" data-testid="family-completeness">
            {family.label}
          </span>
        )}
      </div>

      {/* Phase 5.1: with a single report, comparison would simply vanish —
          explain why instead of disappearing. Shown only when there is exactly
          one report for the selected person (zero is the person-empty state). */}
      {compare.explainSingle && (
        <p className="mt-4 text-sm text-muted" data-testid="compare-needs-two">
          {t("compareNeedsTwo")}
        </p>
      )}

      {/* A family member (or the holder) with no reports of their own: a calm,
          person-named empty state — the report is not hidden anywhere, there
          simply are none for this person yet (Phase 4 edge). */}
      {reports.length === 0 ? (
        <div className="mt-8 rounded-xl border border-hairline bg-surface p-card" data-testid="person-empty">
          <p className="text-muted">{t("personEmpty", { name: selectedPerson.name })}</p>
          <Link
            href="/upload"
            className="mt-4 inline-flex rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            {t("personEmptyCta")}
          </Link>
        </div>
      ) : (
      <ul className="mt-8 space-y-3" data-testid="report-cards">
        {reports.map((r) => {
          // Whose report — the family member's label (for the deletion
          // attestation), or null for the account holder's own report.
          const memberLabel = memberLabelFor(r as { member_id?: string | null });
          return (
            <li key={r.id}>
              <div className="overflow-hidden rounded-xl border border-hairline bg-surface hover:border-brand/50">
                {r.status === "complete" ? (
                  <ReportCard
                    vm={buildReportCard(r, paramsByReport.get(r.id) ?? [])}
                    personLabel={personLabel}
                    documentLabel={documents.has(r.id) ? d(DOCUMENT_TYPE_KEY[documents.get(r.id)!]) : null}
                    text={cardText}
                  />
                ) : (
                  <PendingCard
                    id={r.id}
                    dateLabel={cardText.date(buildReportCard(r, []))}
                    statusLabel={statusLabel(r.status)}
                  />
                )}
                {/* Report deletion — the SINGLE implementation, on the Dashboard. */}
                <DeleteReportControl reportId={r.id} memberLabel={memberLabel} labels={deleteLabels} />
              </div>
            </li>
          );
        })}
      </ul>
      )}
    </div>
  );
}
