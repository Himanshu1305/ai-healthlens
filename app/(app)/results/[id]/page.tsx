import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Check,
  TriangleAlert,
  OctagonAlert,
  HelpCircle,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { decryptName } from "@/lib/profile/name";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DirectionChip } from "@/components/DirectionChip";
import { RangeContextNote } from "@/components/RangeContextNote";
import { QuestionGroups } from "@/components/QuestionGroups";
import { LockedSection } from "@/components/LockedSection";
import { SectionErrorBoundary } from "@/components/SectionErrorBoundary";
import { ReportSummary } from "@/components/ReportSummary";
import {
  buildReportSummary,
  type SynthParam,
} from "@/lib/results/synthesis";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import {
  generateReportQuestions,
  generateComparisonQuestions,
  type EngineParam,
  type PriorReport,
} from "@/lib/questions/generate";
import { SaveResultsBanner } from "@/components/SaveResultsBanner";
import { DoctorSummaryButton } from "@/components/DoctorSummaryButton";
import { AssistantSection } from "@/components/AssistantSection";
import { hasAiChatConsent } from "@/lib/ai/assistant-consent";
import { getUserEntitlements } from "@/lib/plans/current";
import { entitlementsFor } from "@/lib/entitlements";
import { ProcessingScreen } from "@/app/(app)/results/[id]/processing";
import { decideResultsView } from "@/lib/results/access";
// fixtures/mock-report.ts is used by tests only — not imported here.
import {
  buildResultsView,
  cardExplanation,
  type DbReportParameter,
} from "@/lib/results/build";
import {
  statusTone,
  allWithinRange,
  type Tone,
} from "@/lib/results/summary";
import type { AnalysisOutput } from "@/lib/types";
import { getParameterPageUrl } from "@/lib/results/parameter-page-links";
import {
  getArticlesForParameter,
  type ArticleLink,
} from "@/lib/results/article-links";
import type { Flag } from "@/lib/types";

const TONE: Record<Tone, { text: string; border: string; bg: string; Icon: typeof Check }> = {
  good: { text: "text-status-good", border: "border-hairline", bg: "", Icon: Check },
  warn: { text: "text-status-warn", border: "border-status-warn/30", bg: "bg-status-warn/5", Icon: TriangleAlert },
  critical: { text: "text-status-critical", border: "border-status-critical/40", bg: "bg-status-critical/5", Icon: OctagonAlert },
  muted: { text: "text-muted", border: "border-hairline", bg: "", Icon: HelpCircle },
};

function statusKey(flag: string): string {
  if (flag === "borderline_low" || flag === "borderline_high") return "status_borderline";
  if (flag === "critical_low") return "status_critical_low";
  if (flag === "critical_high") return "status_critical_high";
  if (flag === "low") return "status_low";
  if (flag === "high") return "status_high";
  if (flag === "normal") return "status_normal";
  return "status_unparsed";
}

function blurbKey(flag: string): string {
  if (flag.startsWith("borderline")) return "blurb_borderline";
  if (flag.startsWith("critical")) return "blurb_critical";
  if (flag === "low") return "blurb_low";
  if (flag === "high") return "blurb_high";
  return "blurb_normal";
}

export default async function ResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ processing?: string }>;
}) {
  const { id } = await params;
  const { processing } = await searchParams;
  const service = createServiceClient();
  const { data: report } = await service
    .from("reports")
    .select("id, owner_id, status, failure_stage, patient_name")
    .eq("id", id)
    .maybeSingle();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Decide what to render BEFORE gating on ownership. A still-processing report
  // shows the processing screen without requiring the session read to have
  // resolved — that read can race a beat behind a just-completed upload/sign-in
  // and used to throw a false "couldn't load this report" (BUG 3). Real errors
  // are preserved: a missing report still 404s and a failed one still fails.
  const access = decideResultsView({
    reportExists: !!report,
    status: report?.status ?? null,
    isOwnedReport: !!report?.owner_id,
    isOwner: !!(report?.owner_id && user && user.id === report.owner_id),
    processingHint: processing === "true",
  });

  if (access === "not_found") notFound();
  if (access === "processing") return <ProcessingScreen reportId={id} />;
  if (access === "forbidden") {
    // Not the owner — surfaced by results/[id]/error.tsx.
    throw new Error("forbidden");
  }
  // From here `report` is present and terminal (complete or failed).
  const rep = report!;

  const t = await getTranslations("results");
  const tp = await getTranslations("parameters");
  const directionLabels = {
    higher_is_better: tp("directionHigher"),
    lower_is_better: tp("directionLower"),
    balance: tp("directionBalance"),
  } as const;

  if (rep.status === "failed") {
    // User-safe message derived from the failure stage (no internal errors).
    const stageKey =
      rep.failure_stage === "ocr"
        ? "failedOcr"
        : rep.failure_stage === "extraction"
          ? "failedExtraction"
          : rep.failure_stage === "analysis"
            ? "failedAnalysis"
            : "failedBody";
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-status-warn/10 text-status-warn">
          <TriangleAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">
          {t("failedTitle")}
        </h1>
        <p className="mt-2 text-muted">{t(stageKey as "failedBody")}</p>
        <Link
          href="/upload"
          className="mt-6 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("failedCta")}
        </Link>
      </div>
    );
  }

  // Real data: deterministic parameter rows (flag + range) + AI analysis (prose).
  // We display canonical_value / value (plaintext) — raw_value stays encrypted
  // and is never read here, so no decryption is needed.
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

  // analyses.output is jsonb (already an object); guard against a bad shape.
  let analysis: AnalysisOutput | null = null;
  const rawOutput = analysisRow?.output as unknown;
  if (rawOutput && typeof rawOutput === "object" && !Array.isArray(rawOutput)) {
    analysis = rawOutput as AnalysisOutput;
  }

  const view = buildResultsView(
    (paramRows ?? []) as unknown as DbReportParameter[],
    analysis,
  );
  const { summary, analysisByName } = view;
  const ordered = view.params;
  const urgent = view.urgent;

  // Day 7: report-derived doctor questions. Deterministic — the numbers come
  // from the report data, never from a model. Trend questions use the owner's
  // most recent previous report (authenticated owners only).
  let priorReports: PriorReport[] = [];
  if (rep.owner_id) {
    const { data: prev } = await service
      .from("reports")
      .select("id")
      .eq("owner_id", rep.owner_id)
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
  }

  const engineParams: EngineParam[] = ordered.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.refLow,
    refHigh: p.refHigh,
  }));
  // Session B, Phase 3.3: single-report, per-parameter questions are FREE (the
  // core promise). The cross-report "what changed" questions are comparison-
  // derived and gated behind Pro.
  const singleReportQuestions = generateReportQuestions(engineParams);
  const comparisonQuestions = generateComparisonQuestions(
    engineParams,
    priorReports,
  );

  // Phase 1: the report-level summary — a calm reading of the WHOLE report. This
  // is DETERMINISTIC (built from the trusted flags/ranges, never a model) so it
  // renders for every report, including a single report and an older one whose
  // analysis predates the feature. A model may only rephrase Part A into a warmer
  // opening (analysis v3, `reportSummary`); it can never change which parameters
  // are named. Critical safety stays in the always-visible urgent callout above.
  const synthParams: SynthParam[] = ordered.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.hasRange ? p.refLow : null,
    refHigh: p.hasRange ? p.refHigh : null,
    // Redesign Phase 2: the cited one-liner (what this does in the body), from
    // Content V2 — so the summary explains "so what?", not just the numbers.
    // Undefined for an unmatched parameter → Part A names it plainly (2.4).
    bodyRole: getParameterPageByCanonical(p.canonical)?.inPlainWords,
  }));
  const reportSummary = buildReportSummary(synthParams);
  const summaryLabels = {
    heading: t("summaryReadingHeading"),
    standOut: t("summaryStandOut"),
    readTogether: t("summaryReadTogether"),
    steady: t("summarySteady"),
  };
  // Calm, pre-translated fallbacks for the per-section error boundaries (Phase 1).
  const sectionErrorSummary = t("sectionErrorSummary");
  const sectionErrorParameter = t("sectionErrorParameter");

  // Bounded assistant is gated on ai_chat consent (authenticated users only).
  const aiChatConsent = user ? await hasAiChatConsent(supabase, user.id) : false;

  // Entitlements — the gating line. Data (values/ranges/flags/critical) is always
  // visible; only interpretation (the comparison questions here) is gated.
  const entitlements = user
    ? await getUserEntitlements(supabase, user.id)
    : entitlementsFor("free");
  const g = await getTranslations("gating");

  // Related reading — up to 3 articles for non-normal parameters. Carries no
  // user/report identifiers, just article URLs.
  const relatedReading: ArticleLink[] = [];
  const seenSlugs = new Set<string>();
  for (const p of ordered) {
    if (p.flag === "normal") continue;
    for (const link of getArticlesForParameter(p.canonical, p.flag as Flag)) {
      if (!seenSlugs.has(link.slug) && relatedReading.length < 3) {
        seenSlugs.add(link.slug);
        relatedReading.push(link);
      }
    }
  }

  // Whose report is this? Decrypted for DISPLAY ONLY — the name is never in any
  // AI payload, log line or error (Phase 4.5). Null → render nothing (Phase 4.4).
  const patientName = decryptName((rep as { patient_name: string | null }).patient_name);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="sr-only">Your report results</h1>
      {patientName && (
        <p
          data-testid="patient-name"
          className="font-serif text-lg font-semibold text-ink"
        >
          {t("reportFor", { name: patientName })}
        </p>
      )}
      <MedicalDisclaimer />

      <div className="mt-4">
        <SaveResultsBanner authed={!!user} />
      </div>

      {urgent && (
        <div
          data-testid="urgent-callout"
          className="mt-4 rounded-lg border border-status-critical/40 bg-status-critical/5 p-4"
        >
          <p className="flex items-center gap-2 font-semibold text-status-critical">
            <OctagonAlert className="size-5 shrink-0" aria-hidden />
            {t("urgentTitle")}
          </p>
          <p className="mt-1 text-sm text-ink">{t("urgentBody")}</p>
        </div>
      )}

      {/* Overall picture first — lead with what a worried reader needs: how many
          results are OUTSIDE the range, then the breakdown (BUG 7). */}
      <section data-testid="results-summary" className="mt-6">
        {(() => {
          const allUncomparable =
            summary.total > 0 && summary.uncomparable === summary.total;
          const hasOutside = summary.outside > 0;
          // Headline: outside count when anything is out of range; otherwise the
          // reassuring all-within (or none-comparable) line.
          const HeadIcon = hasOutside
            ? TriangleAlert
            : allUncomparable
              ? HelpCircle
              : Check;
          const headTone = hasOutside
            ? "bg-status-warn/10 text-status-warn"
            : allUncomparable
              ? "bg-muted/10 text-muted"
              : "bg-status-good/10 text-status-good";
          const headText = hasOutside
            ? t("summaryOutside", { outside: summary.outside, total: summary.total })
            : allUncomparable
              ? t("summaryNoneComparable", { total: summary.total })
              : allWithinRange(summary)
                ? t("summaryAllWithin", { total: summary.total })
                : t("summaryWithin", { normal: summary.normal, total: summary.total });
          return (
            <p className="flex items-center gap-3" data-testid="summary-headline">
              <span className={`flex size-10 items-center justify-center rounded-full ${headTone}`}>
                <HeadIcon className="size-6" aria-hidden />
              </span>
              <span className="font-serif text-xl font-semibold text-ink tabular-nums">
                {headText}
              </span>
            </p>
          );
        })()}
        {/* Breakdown beneath: above, below, uncomparable, then within. Borderline
            and critical values are folded into above/below; the borderline
            distinction still appears on the individual cards below. */}
        <ul className="mt-3 space-y-1 text-sm" data-testid="summary-breakdown">
          {summary.above > 0 && (
            <li className="flex items-center gap-2 text-status-warn">
              <TriangleAlert className="size-4" aria-hidden />
              {t("summaryAbove", { count: summary.above })}
            </li>
          )}
          {summary.below > 0 && (
            <li className="flex items-center gap-2 text-status-warn">
              <TriangleAlert className="size-4" aria-hidden />
              {t("summaryBelow", { count: summary.below })}
            </li>
          )}
          {summary.uncomparable > 0 && (
            <li className="flex items-center gap-2 text-muted">
              <HelpCircle className="size-4" aria-hidden />
              {t("summaryUncomparable", { count: summary.uncomparable })}
            </li>
          )}
          {summary.outside > 0 && summary.normal > 0 && (
            <li className="flex items-center gap-2 text-status-good">
              <Check className="size-4" aria-hidden />
              {t("summaryWithinCount", { count: summary.normal })}
            </li>
          )}
        </ul>
      </section>

      {/* Report-level summary (Phase 1) — a calm reading of the whole report.
          Gated behind Pro (interpretation, not data); the critical urgent-care
          message above is ALWAYS visible and unblurred for free users (T8). */}
      {reportSummary.hasContent && (
        <div className="mt-6" data-testid="report-summary-slot">
          <LockedSection
            locked={!entitlements.trendInsights}
            heading={g("summaryHeading")}
            body={g("summaryBody")}
            benefits={[g("benefitSummary"), g("benefitTrends")]}
            ctaLabel={g("cta")}
            placeholderLines={4}
            testId="report-summary-lock"
          >
            {/* Phase 1: a bug in the summary render degrades THIS section only,
                never the whole page. The critical urgent callout above stays
                outside any boundary, so it can never be swallowed (T8). */}
            <SectionErrorBoundary
              reportId={id}
              label="report-summary"
              message={sectionErrorSummary}
              testId="report-summary-error"
            >
              <ReportSummary
                summary={reportSummary}
                labels={summaryLabels}
              />
            </SectionErrorBoundary>
          </LockedSection>
        </div>
      )}

      {/* Parameter cards — attention-worthy first */}
      {ordered.length === 0 ? (
        <div className="mt-8 rounded-lg border border-hairline bg-surface p-5">
          <h2 className="font-serif text-lg font-semibold text-ink">
            {t("emptyTitle")}
          </h2>
          <p className="mt-1 text-muted">{t("emptyBody")}</p>
        </div>
      ) : (
        <section className="mt-8 space-y-block" data-testid="result-cards">
          {ordered.map((p, i) => {
            const tone = statusTone(p.flag);
            const c = TONE[tone];
            const Icon = c.Icon;
            const isUnparsed = p.flag === "unparsed";
            // A "real" flag is an out-of-range verdict (low/high/borderline/
            // critical) — NOT "unparsed", which means we could not compare at all.
            const realFlagged = p.flag !== "normal" && !isUnparsed;
            // Enrichment (direction chip + "Learn about") only when the row both
            // matched the dictionary AND carries a real flag. A null-parameter
            // row therefore renders no chip and no link (Phase 4.4).
            const enrich = realFlagged && p.matched;

            // Status chip text. The two "unparsed" reasons get DISTINCT copy so a
            // card never says "couldn't read" alongside "within range" (BUG 5).
            const statusText = isUnparsed
              ? t((p.unparsedReason === "no_range" ? "status_no_range" : "status_unparsed") as "status_normal")
              : t(statusKey(p.flag) as "status_normal");

            // Row-3 plain-language line:
            //  - no_range unparsed → the honest "no reference range printed" note
            //  - unreadable unparsed → NOTHING (the chip already says it); never
            //    the within-range blurb
            //  - real flag → AI explanation, else the calm flag blurb
            //  - normal → nothing
            // Phase 3: show the stored explanation for ANY matched parameter that
            // carries analysis prose — including IN-RANGE (normal) values like
            // Platelet Count, whose explanation was previously hidden because the
            // read was gated on `enrich` (flagged-only). Only the explanation TEXT
            // is broadened to normal; the direction chip + "Learn about" link stay
            // tied to flagged rows (`enrich`), unchanged.
            const explanation = cardExplanation(p, analysisByName[p.canonical]);
            let line = "";
            if (isUnparsed) {
              line = p.unparsedReason === "no_range" ? t("blurb_no_range" as "blurb_normal") : "";
            } else if (realFlagged) {
              line = explanation || (tone !== "critical" ? t(blurbKey(p.flag) as "blurb_normal") : "");
            } else if (p.flag === "normal") {
              // In-range: render the model's explanation when present. No calm-flag
              // blurb (there is no flag to soften) — just the education.
              line = explanation;
            }
            const url = enrich ? getParameterPageUrl(p.canonical) : null;
            // Educational direction — shown on flagged, matched cards only. Never
            // replaces the flag chip above.
            const direction = enrich
              ? getParameterPageByCanonical(p.canonical)?.direction
              : undefined;
            // Range-context note (e.g. HbA1c): shown beneath the range whenever
            // the matched parameter carries one, regardless of the flag. Calm,
            // cited, never red — context, never the reader's target.
            const rangeContext = getParameterPageByCanonical(p.canonical)?.rangeContext;
            return (
              // Phase 1: each card is its own boundary — one bad parameter's
              // render degrades to a single calm card, the rest still render.
              // Healthy, the boundary adds no DOM (renders children directly).
              <SectionErrorBoundary
                key={`${p.canonical}-${i}`}
                reportId={id}
                label={`parameter:${p.canonical}`}
                message={sectionErrorParameter}
                testId="parameter-card-error"
              >
              <div
                data-flag={p.flag}
                className={`flex flex-col gap-2 rounded-lg border p-card ${c.border} ${c.bg}`}
              >
                {/* Row 1: name + value */}
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-medium text-ink">{p.canonical}</h3>
                  <span
                    className="whitespace-nowrap tabular-nums font-semibold text-ink"
                    data-numeric
                  >
                    {p.value} {p.unit}
                  </span>
                </div>
                {/* Row 2: lab range + status chip. The range is shown only when a
                    usable one exists — never a misleading "0 – 0". */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted tabular-nums">
                    {p.hasRange
                      ? t("rangeLabel", { low: p.refLow, high: p.refHigh, unit: p.unit })
                      : t("noRangePrinted")}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-medium ${c.text}`}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {statusText}
                  </span>
                </div>
                {/* Range-context note beneath the range line (e.g. HbA1c). */}
                {rangeContext && (
                  <RangeContextNote note={rangeContext.note} />
                )}
                {/* Row 3: plain-language line + learn link. Shown for a real flag
                    or the no-range note; never for a normal or unreadable value. */}
                {(line || url || direction) && (
                  <div className="flex flex-col gap-2">
                    {direction && (
                      <DirectionChip
                        direction={direction}
                        labels={directionLabels}
                        className="self-start"
                      />
                    )}
                    {line && (
                      <p
                        className="text-sm text-ink/80"
                        data-testid={explanation ? "ai-explanation" : undefined}
                      >
                        {line}
                      </p>
                    )}
                    {url && (
                      <Link
                        href={url}
                        data-testid="learn-about-link"
                        className="inline-flex text-sm font-medium text-brand hover:underline"
                      >
                        {t("learnAbout", { name: p.canonical })} →
                      </Link>
                    )}
                  </div>
                )}
              </div>
              </SectionErrorBoundary>
            );
          })}
        </section>
      )}

      {/* Related reading — educational context, only when something is outside range */}
      {relatedReading.length > 0 && (
        <section data-testid="related-reading" className="mt-10">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            {t("relatedReadingTitle")}
          </h2>
          <ul className="mt-4 space-y-2">
            {relatedReading.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/learn/${a.category}/${a.slug}`}
                  className="block rounded-lg border border-hairline bg-surface p-3 text-sm text-ink hover:border-brand/50"
                >
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Agency ending — per-parameter, single-report questions. Always FREE
          (the core promise). Numbers come from the report data, never a model. */}
      {singleReportQuestions.length > 0 && (
        <div className="mt-10">
          <QuestionGroups
            groups={singleReportQuestions}
            title={t("questionsTitle")}
            intro={t("questionsIntro")}
            testId="doctor-questions"
          />
        </div>
      )}

      {/* Comparison-derived, cross-report questions — gated behind Pro. The
          real questions are absent from the DOM for a free user (LockedSection
          renders placeholders + an unlock panel instead). */}
      {comparisonQuestions.length > 0 && (
        <div className="mt-8">
          <LockedSection
            locked={!entitlements.comparisonQuestions}
            heading={g("questionsHeading")}
            body={g("questionsBody")}
            benefits={[g("benefitTrends"), g("benefitPdf")]}
            ctaLabel={g("cta")}
            testId="comparison-questions-lock"
          >
            <QuestionGroups
              groups={comparisonQuestions}
              title={g("questionsHeading")}
              intro={g("questionsBody")}
              testId="comparison-questions"
            />
          </LockedSection>
        </div>
      )}

      {/* Doctor-visit summary PDF — a Pro feature. Free users see the unlock
          panel; the safety data above is always fully visible regardless. */}
      {user && (
        <div className="mt-10">
          <LockedSection
            locked={!entitlements.doctorVisitPdf}
            heading={g("pdfHeading")}
            body={g("pdfBody")}
            benefits={[g("benefitPdf"), g("benefitTrends")]}
            ctaLabel={g("cta")}
            placeholderLines={2}
            testId="doctor-pdf-lock"
          >
            <DoctorSummaryButton reportId={id} />
          </LockedSection>
        </div>
      )}

      {user && (
        <div className="mt-10">
          <Link
            href="/dashboard/compare"
            data-testid="compare-link"
            className="inline-flex text-sm font-medium text-brand hover:underline"
          >
            Compare with your last 3 reports →
          </Link>
        </div>
      )}

      {/* Results assistant — a Pro feature. ai_chat consent still applies ON TOP
          of the entitlement (payment never bypasses consent). Free users see the
          lock; entitled users see the panel (which itself handles consent). */}
      {user && (
        <div className="mt-10">
          <LockedSection
            locked={!entitlements.assistant}
            heading={g("assistantHeading")}
            body={g("assistantBody")}
            benefits={[g("benefitAssistant")]}
            ctaLabel={g("cta")}
            testId="assistant-lock"
          >
            <AssistantSection
              reportId={id}
              parameters={ordered.map((p) => p.canonical)}
              available={aiChatConsent}
            />
          </LockedSection>
        </div>
      )}

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
