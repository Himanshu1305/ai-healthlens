import { notFound } from "next/navigation";
import { flagOn } from "@/lib/flags";
import { cookies } from "next/headers";
import Link from "next/link";
import {
  Check,
  TriangleAlert,
  OctagonAlert,
  HelpCircle,
  ArrowLeft,
  Trash2,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { failureKey, failureTitleKey } from "@/lib/results/processing";
import { ReviewStep } from "@/components/ReviewStep";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { decryptName } from "@/lib/profile/name";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { ParameterCard } from "@/components/ParameterCard";
import { PanelGroup } from "@/components/PanelGroup";
import { SystemResults } from "@/components/SystemResults";
import { groupResultsBySystem } from "@/lib/results/system-groups";
import { Tabs } from "@/components/Tabs";
import { triageParams } from "@/lib/results/triage";
import { PANEL_BY_KEY } from "@/content/parameters/types";
import { QuestionGroups } from "@/components/QuestionGroups";
import { LockedSection } from "@/components/LockedSection";
import { SectionErrorBoundary } from "@/components/SectionErrorBoundary";
import { ReportSummary } from "@/components/ReportSummary";
import { LangCookieSync } from "@/components/LangCookieSync";
import { LocalizedSection } from "@/components/LocalizedSection";
import { savedLocale } from "@/lib/i18n/saved-lang";
import { LocalizeBanner } from "@/components/LocalizeBanner";
import {
  translator,
  translateSummary,
  translateGuide,
  type Translate,
} from "@/lib/results/report-prose";
import { MESSAGE_LOCALES, localeDir } from "@/lib/i18n";
import {
  buildReportSummary,
  type SynthParam,
} from "@/lib/results/synthesis";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { curatedOneLinerFor } from "@/content/parameters/curated-one-liners";
import {
  generateReportQuestions,
  generateComparisonQuestions,
  type EngineParam,
  type PriorReport,
} from "@/lib/questions/generate";
import { SaveResultsBanner } from "@/components/SaveResultsBanner";
import { DoctorSummaryButton } from "@/components/DoctorSummaryButton";
import { ShareWithDoctorButton } from "@/components/ShareWithDoctorButton";
import { PrintButton } from "@/components/PrintButton";
import { AppointmentGuide } from "@/components/AppointmentGuide";
import { buildAppointmentGuide } from "@/lib/results/appointment-guide";
import { AssistantSection } from "@/components/AssistantSection";
import { AgentChat, type AgentReportOption } from "@/components/AgentChat";
import { AGENT_MESSAGE_CAP } from "@/lib/ai/agent";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { hasAiChatConsent } from "@/lib/ai/assistant-consent";
import { getUserEntitlements } from "@/lib/plans/current";
import { entitlementsFor } from "@/lib/entitlements";
import { isBetaActive } from "@/lib/beta";
import { ReportFeedback } from "@/components/ReportFeedback";
import { ProcessingScreen } from "@/app/(app)/results/[id]/processing";
import { decideResultsView } from "@/lib/results/access";
import { DocumentExplanation, DOCUMENT_TYPE_KEY } from "@/components/DocumentExplanation";
import { documentsAvailable, loadDocument, loadDocumentTypes } from "@/lib/documents/store";
// fixtures/mock-report.ts is used by tests only — not imported here.
import {
  buildResultsView,
  type DbReportParameter,
} from "@/lib/results/build";
import { allWithinRange } from "@/lib/results/summary";
import { buildGlance } from "@/lib/results/glance";
import { buildVoiceScript, type VoiceTranslators } from "@/lib/results/voice-script";
import { ReportGlance } from "@/components/ReportGlance";
import type { AnalysisOutput } from "@/lib/types";
import {
  getArticlesForParameter,
  type ArticleLink,
} from "@/lib/results/article-links";
import type { Flag } from "@/lib/types";

/** The subset of a stored review candidate the review step displays. */
interface ReviewMatch {
  canonicalName: string | null;
  rawName: string;
  rawValue: string;
  unit: string | null;
  refLow: number | null;
  refHigh: number | null;
  sourcePage?: number;
  confidence?: number | null;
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
    .select("id, owner_id, status, failure_stage, patient_name, age_band, sex, member_id, review_candidates, input_kind")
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
  // The waiting and check-your-numbers screens use the reader's saved language too.
  const waitingLocale = await savedLocale();
  if (access === "processing") {
    return (
      <LocalizedSection locale={waitingLocale} namespaces={["processing"]}>
        <ProcessingScreen reportId={id} processingHint={processing === "true"} />
      </LocalizedSection>
    );
  }
  if (access === "forbidden") {
    // Not the owner — surfaced by results/[id]/error.tsx.
    throw new Error("forbidden");
  }
  if (access === "review") {
    // MULTIPAGE Part B — the extraction-review step. Map the stored candidates to
    // the display shape (name + value + unit + printed range + page). Flags are
    // never editable and are recomputed in code on confirm.
    const rc = (report!.review_candidates ?? null) as { matches?: ReviewMatch[] } | null;
    const candidates = (rc?.matches ?? []).map((m, i) => ({
      index: i,
      name: m.canonicalName ?? m.rawName ?? "",
      value: m.rawValue ?? "",
      unit: m.unit ?? null,
      rangeLow: m.refLow ?? null,
      rangeHigh: m.refHigh ?? null,
      page: m.sourcePage ?? 1,
      confidence: m.confidence ?? null,
    }));
    return (
      <LocalizedSection locale={waitingLocale} namespaces={["review"]}>
        <ReviewStep reportId={id} candidates={candidates} />
      </LocalizedSection>
    );
  }
  // From here `report` is present and terminal (complete or failed).
  const rep = report!;

  // NIGHT4 — resolve the reader's locale from rmr_lang_pref (mirrored to a cookie
  // by LangCookieSync). Any MESSAGE_LOCALES code switches (NIGHT6: all 9); anything
  // else → English. The page is already dynamic (Supabase auth reads cookies), so
  // this adds no static-rendering cost. Untranslated keys fall back to English
  // (deep-merge in i18n/request.ts), so the English path is byte-identical.
  const localePref = (await cookies()).get("rmr_lang_pref")?.value;
  const locale = localePref && MESSAGE_LOCALES.has(localePref) ? localePref : "en";

  const t = await getTranslations({ locale, namespace: "results" });

  if (rep.status === "failed") {
    // User-safe message derived from the failure stage (no internal errors). A
    // document-type rejection (MULTIPAGE Part A) gets its own calm title + body —
    // never the "low-quality photo" wording — since the user did nothing wrong.
    const isDocType = rep.failure_stage === "document_type";
    const stageKey = failureKey(rep.failure_stage);
    // Where documents can be explained (0035), the lab-only wording is untrue.
    const dt =
      isDocType && (await documentsAvailable(service))
        ? await getTranslations({ locale, namespace: "documents" })
        : null;
    return (
      <div
        className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6"
        data-testid={isDocType ? "failed-document-type" : "failed-report"}
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-status-warn/10 text-status-warn">
          <TriangleAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">
          {dt ? dt("failedTitle") : t(failureTitleKey(rep.failure_stage))}
        </h1>
        <p className="mt-2 text-muted" data-testid="failed-message">
          {dt ? dt("failedBody") : t(stageKey as "failedBody")}
        </p>
        <Link
          href="/upload"
          className="mt-6 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("failedCta")}
        </Link>
      </div>
    );
  }

  // Discharge summary / prescription / scan report: its own view. Reached only
  // after the same access decision as a lab report. Null before 0035.
  const explained = await loadDocument(service, id);
  if (explained) {
    const d = await getTranslations({ locale, namespace: "documents" });
    const owner = !!(user && rep.owner_id);
    return (
      <div
        className={`mx-auto max-w-[1400px] space-y-block px-4 py-10 sm:px-6${localeDir(locale) === "rtl" ? " rtl-mixed-text" : ""}`}
        lang={locale}
        dir={localeDir(locale)}
      >
        <LangCookieSync />
        {owner && (
          <Link
            href="/dashboard"
            data-testid="back-to-reports"
            data-print-hide
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            {t("backToReports")}
          </Link>
        )}
        <MedicalDisclaimer />
        <p data-testid="file-deleted-confirmation" className="flex items-center gap-1.5 text-sm text-muted">
          <Trash2 className="size-4 shrink-0 text-status-good" aria-hidden />
          {t("fileDeleted")}
        </p>
        <div data-print-hide>
          <SaveResultsBanner authed={!!user} />
        </div>
        <DocumentExplanation
          docType={explained.docType}
          explanation={explained.explanation}
          labels={{
            type: d(DOCUMENT_TYPE_KEY[explained.docType]),
            intro: d("intro"),
            englishNote: locale === "en" ? null : d("englishNote"),
            summaryHeading: d("summaryHeading"),
            findingsHeading: d("findingsHeading"),
            meaningLabel: d("meaningLabel"),
            termsHeading: d("termsHeading"),
            medicinesHeading: d("medicinesHeading"),
            medicineName: d("medicineName"),
            medicineUse: d("medicineUse"),
            medicineNoUse: d("medicineNoUse"),
            medicineSafety: d("medicineSafety"),
            doseNote: d("doseNote"),
            followUpHeading: d("followUpHeading"),
            followUpNote: d("followUpNote"),
            questionsHeading: d("questionsHeading"),
          }}
        />
        <div data-print-hide>
          <PrintButton />
        </div>
        <MedicalDisclaimer variant="inline" />
      </div>
    );
  }

  // Real data: deterministic parameter rows (flag + range) + AI analysis (prose).
  // We display canonical_value / value (plaintext) — raw_value stays encrypted
  // and is never read here, so no decryption is needed.
  // FINAL task-2 — the results query wants value_text/value_operator (detection
  // limit + qualitative display). Those columns arrive with migration 0028; select
  // them DEFENSIVELY so deploying this code BEFORE the migration is applied never
  // breaks the results page (fall back to the base column set on an undefined-column
  // error). Once 0028 is applied the extended select simply succeeds.
  const BASE_COLS =
    "parameter_id, raw_name, value, canonical_value, unit, ref_low, ref_high, ref_source, ref_text, flag, quality_flags, source_location, parameters(display_name, canonical_unit, category)";
  const EXT_COLS = `${BASE_COLS}, value_text, value_operator`;
  let paramRows: unknown[] | null = null;
  {
    // 30 Dec 2026 — lab_note (0038) when present; each step falls back cleanly.
    const withNote = await service.from("report_parameters").select(`${EXT_COLS}, lab_note`).eq("report_id", id);
    const ext = withNote.error ? await service.from("report_parameters").select(EXT_COLS).eq("report_id", id) : withNote;
    if (ext.error) {
      const base = await service.from("report_parameters").select(BASE_COLS).eq("report_id", id);
      paramRows = base.data ?? null;
    } else {
      paramRows = ext.data ?? null;
    }
  }

  const { data: analysisRow } = await service
    .from("analyses")
    .select("id, output")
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

  // Dec 2026 — dictionary category per test (for the body-system strip of tests
  // that have no guide page yet), and the cached one-line explanation for those
  // same tests, read server-side so the card opens complete (no client wait).
  const categoryByCanonical = new Map<string, string>();
  for (const r of (paramRows ?? []) as Array<{ raw_name?: string | null; parameters?: { display_name?: string | null; category?: string | null } | null }>) {
    const name = r.parameters?.display_name || r.raw_name || "";
    if (name && r.parameters?.category) categoryByCanonical.set(name, r.parameters.category);
  }
  const fallbackByCanonical = new Map<string, string>();
  {
    const noPage = [...new Set(ordered.map((p) => p.canonical).filter((c) => c && !getParameterPageByCanonical(c) && !curatedOneLinerFor(c)))];
    if (noPage.length > 0) {
      const { data: fbRows } = await service
        .from("parameter_fallbacks")
        .select("name, description, t2_passed")
        .in("name", noPage);
      for (const r of (fbRows ?? []) as Array<{ name: string; description: string | null; t2_passed: boolean | null }>) {
        if (r.description && r.t2_passed !== false) fallbackByCanonical.set(r.name, r.description);
      }
    }
  }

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
      .limit(10);
    // An explained document has no values to compare against.
    const documents = await loadDocumentTypes(service, (prev ?? []).map((r) => r.id as string));
    const previous = (prev ?? []).find((r) => !documents.has(r.id as string));
    if (previous) {
      const { data: prevParams } = await service
        .from("report_parameters")
        .select("raw_name, value, canonical_value, unit, parameters(display_name, canonical_unit)")
        .eq("report_id", previous.id);
      priorReports = [
        {
          // Finding 11 — the question is spoken by the PATIENT to their doctor,
          // so it must read "my last report", never "your previous report".
          label: "my last report",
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
  // Phase 5: fewer, genuinely useful questions, using age/sex from the report
  // where citable (never inferred — absent means those questions are skipped).
  const singleReportQuestions = generateReportQuestions(engineParams, {
    sex: (rep as { sex?: string | null }).sex ?? null,
    ageBand: (rep as { age_band?: string | null }).age_band ?? null,
  });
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
    word: p.isQualitative && p.displayValue && p.refText ? { value: p.displayValue, expected: p.refText.replace(/\s+/g, " ").trim() } : undefined,
  }));
  // NIGHT5 Task 1 — the results screen now lists EVERY flagged parameter in Part A,
  // matching the doctor PDF (which already passes Infinity). The old 4-item cap +
  // "Another N values listed below ↓" overflow anchor are removed: with no cap,
  // partAOverflow is 0, so ReportSummary renders no overflow link. (Prior behaviour:
  // buildReportSummary(synthParams) capped Part A at MAX_PART_A_SENTENCES = 4.)
  const reportSummary = buildReportSummary(synthParams, { partACap: Infinity });
  // Session 4 Task 3 — the appointment preparation guide. Deterministic, and
  // educational (NOT Pro), so it renders outside the gated summary below.
  const appointmentGuide = buildAppointmentGuide({
    params: engineParams.map((p) => ({ canonical: p.canonical, flag: p.flag })),
    questions: singleReportQuestions.flatMap((grp) => grp.questions),
  });
  const glance = buildGlance(
    ordered.map((p) => ({ canonical: p.canonical, flag: p.flag, hasRange: p.hasRange, isQualitative: p.isQualitative })),
    (c) => categoryByCanonical.get(c),
  );
  const gl = await getTranslations({ locale, namespace: "glance" });
  const sc = await getTranslations({ locale, namespace: "shareCard" });
  // "Listen" — the spoken summary, in the page language and in English (for a
  // phone with no voice for that language). Test names only, never values.
  const voiceScript = async (lang: string) => {
    const [voice, glanceT, results, shareCard] = await Promise.all(
      (["voice", "glance", "results", "shareCard"] as const).map((namespace) => getTranslations({ locale: lang, namespace })),
    );
    return buildVoiceScript(glance, reportSummary.triageLevel, lang, {
      voice,
      glance: glanceT,
      results,
      shareCard,
    } as unknown as VoiceTranslators);
  };
  const spoken = await voiceScript(locale);
  const spokenEnglish = locale === "en" ? spoken : await voiceScript("en");
  const vo = await getTranslations({ locale, namespace: "voice" });
  const triageKey =
    reportSummary.triageLevel === "all-clear"
      ? "triageAllClear"
      : reportSummary.triageLevel === "timely"
        ? "triageTimely"
        : "triageRoutine";
  const summaryLabels = {
    heading: t("summaryReadingHeading"),
    standOut: t("summaryStandOut"),
    readTogether: t("summaryReadTogether"),
    reassuring: t("summaryReassuring"),
    steady: t("summarySteady"),
    cannotTell: t("summaryCannotTell"),
    // NIGHT4 — localised triage sentence + Part-A overflow line + pattern link.
    triageText: t(triageKey as "summaryReadingHeading"),
    partAMore: t("partAMore", { count: reportSummary.partAOverflow }),
    learnMore: t("learnMoreArrow"),
  };
  // Calm, pre-translated fallbacks for the per-section error boundaries (Phase 1).
  const sectionErrorSummary = t("sectionErrorSummary");
  const sectionErrorParameter = t("sectionErrorParameter");

  // The explanation in the reader's language, when it has been written. English
  // readers skip all of this; any lookup error (e.g. migration 0036 not applied
  // yet) leaves the plain English page.
  let tr: Translate | null = null;
  let needsLocalizing = false;
  if (locale !== "en" && analysisRow?.id && analysis) {
    const { data: loc, error: locError } = await service
      .from("analysis_localizations")
      .select("output")
      .eq("analysis_id", analysisRow.id)
      .eq("language", locale)
      .maybeSingle();
    if (!locError) {
      // 31 Dec 2026 — sentences the checks kept in English carry a native note.
      const note = (await flagOn(service, "lang_english_note", true))
        ? (await getTranslations({ locale, namespace: "localize" }))("englishOnly")
        : undefined;
      tr = translator(loc?.output, note);
      needsLocalizing = !tr;
    }
  }
  const say: Translate = tr ?? ((s) => s);
  const lz = locale === "en" ? null : await getTranslations({ locale, namespace: "localize" });
  const groupLabels = lz
    ? {
        about_this_result: lz("groupThisResult"),
        what_to_do_next: lz("groupNext"),
        about_retesting: lz("groupRetest"),
        about_changes: lz("groupChanges"),
        about_the_bigger_picture: lz("groupBigger"),
      }
    : undefined;
  const cardProps = {
    translate: tr ?? undefined,
    unknownTestText: lz ? (name: string) => lz("unknownTest", { name }) : undefined,
  };

  // Bounded assistant is gated on ai_chat consent (authenticated users only).
  const aiChatConsent = user ? await hasAiChatConsent(supabase, user.id) : false;

  // Entitlements — the gating line. Data (values/ranges/flags/critical) is always
  // visible; only interpretation (the comparison questions here) is gated.
  const entitlements = user
    ? await getUserEntitlements(supabase, user.id)
    : entitlementsFor("free");
  const g = await getTranslations({ locale, namespace: "gating" });
  const bt = await getTranslations({ locale, namespace: "beta" });
  const betaActive = isBetaActive();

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

  // Phase 4 — triage by ATTENTION. Critical first (ungated, un-collapsed),
  // out-of-range expanded, within-range collapsed by panel, uncomparable in its
  // own honest group. The panel label comes from content (unmatched → "Other").
  const triage = triageParams(
    ordered,
    (canonical) => {
      const pg = getParameterPageByCanonical(canonical);
      return pg
        ? { key: pg.panel, label: PANEL_BY_KEY[pg.panel].name }
        : { key: "other", label: "Other results" };
    },
    // Part B — a tumour marker is never collapsed (11.1): pulled into its own
    // always-expanded section so its C1 framing shows even when it is in range.
    (canonical) => getParameterPageByCanonical(canonical)?.isTumourMarker === true,
  );

  // Finding I: a clear way back to the list (not the browser button). When this
  // report belongs to a family member, return to THAT person's filtered list.
  const backHref =
    (rep as { member_id?: string | null }).member_id
      ? `/dashboard?person=${(rep as { member_id: string | null }).member_id}`
      : "/dashboard";

  // The health agent's report selector (AGENT D2): the user's own + family
  // members' COMPLETE reports, labelled by lab + date (family reports carry the
  // person's label — never a patient name). Loaded only for a signed-in user.
  const agentReports: AgentReportOption[] = [];
  // Questions remaining today (per user per UTC day, across all reports) — seeded
  // server-side so the counter survives a reload with the true count, not an
  // optimistic full cap. Mirrors the cap query in app/api/agent/route.ts.
  let agentRemaining = AGENT_MESSAGE_CAP;
  if (user) {
    const startOfUtcDay = new Date(
      Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()),
    ).toISOString();
    const { count: usedToday } = await service
      .from("audit_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("action", "agent_message")
      .gte("created_at", startOfUtcDay);
    agentRemaining = Math.max(0, AGENT_MESSAGE_CAP - (usedToday ?? 0));
    const [{ data: myReports }, { data: famRows }] = await Promise.all([
      service
        .from("reports")
        .select("id, lab_name, report_date, member_id, created_at")
        .eq("owner_id", user.id)
        .eq("status", "complete")
        .order("created_at", { ascending: false }),
      service.from("family_members").select("id, label").eq("owner_id", user.id).is("deleted_at", null),
    ]);
    const famLabel = new Map((famRows ?? []).map((f) => [f.id as string, f.label as string]));
    const myDocuments = await loadDocumentTypes(service, (myReports ?? []).map((r) => r.id as string));
    for (const r of (myReports ?? []).filter((x) => !myDocuments.has(x.id as string))) {
      const rr = r as { id: string; lab_name: string | null; report_date: string | null; member_id: string | null };
      const date = rr.report_date
        ? new Date(rr.report_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
        : "";
      const label = [rr.lab_name?.trim() || "Report", date].filter(Boolean).join(" · ");
      agentReports.push({
        id: rr.id,
        label,
        personLabel: rr.member_id ? famLabel.get(rr.member_id) ?? "Family member" : null,
      });
    }
  }

  return (
    // NIGHT6 Task 5 — Arabic renders right-to-left; every other locale keeps ltr.
    <div
      className={`mx-auto max-w-[1400px] px-4 py-10 sm:px-6${localeDir(locale) === "rtl" ? " rtl-mixed-text" : ""}`}
      lang={locale}
      dir={localeDir(locale)}
    >
      {/* NIGHT4 — mirror rmr_lang_pref (localStorage) → cookie so the server can
          render this page in the reader's language; paints nothing. */}
      <LangCookieSync />
      <h1 className="sr-only">{t("srReportResults")}</h1>
      {user && rep.owner_id && (
        <Link
          href={backHref}
          data-testid="back-to-reports"
          data-print-hide
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {t("backToReports")}
        </Link>
      )}
      {patientName && (
        <p
          data-testid="patient-name"
          className="font-serif text-lg font-semibold text-ink"
        >
          {t("reportFor", { name: patientName })}
        </p>
      )}
      <MedicalDisclaimer locale={locale} />

      {needsLocalizing && lz && (
        <div className="mt-4">
          <LocalizeBanner reportId={id} lang={locale} writingText={lz("writing")} failedText={lz("failed")} />
        </div>
      )}

      {/* C2 — visible trust at the moment it matters: the original file is gone.
          Only rendered on a COMPLETED report (a failed report returns earlier). */}
      {(rep as { input_kind?: string | null }).input_kind === "manual" ? (
        // Hand-entered: there was never a file, so never claim one was deleted.
        <p data-testid="entered-by-hand" className="mt-4 text-sm text-muted">
          {(await getTranslations({ locale, namespace: "manual" }))("resultsNote")}
        </p>
      ) : (
        <p
          data-testid="file-deleted-confirmation"
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted"
        >
          <Trash2 className="size-4 shrink-0 text-status-good" aria-hidden />
          {t("fileDeleted")}
        </p>
      )}

      <div className="mt-4" data-print-hide>
        <SaveResultsBanner authed={!!user} />
      </div>

      {/* SECTION 1 — CRITICAL (S1). The urgent-care message AND every critical
          card render fully expanded, above everything, visible to free users,
          OUTSIDE any error boundary, accordion or LockedSection. A critical value
          is never degraded to a calm note, never collapsed, never gated. */}
      {(urgent || triage.critical.length > 0) && (
        <section data-testid="critical-section" className="mt-4 space-y-block">
          {urgent && (
            <div
              data-testid="urgent-callout"
              className="rounded-lg border border-status-critical/40 bg-status-critical/5 p-4"
            >
              <p className="flex items-center gap-2 font-semibold text-status-critical">
                <OctagonAlert className="size-5 shrink-0" aria-hidden />
                {t("urgentTitle")}
              </p>
              <p className="mt-1 text-sm text-ink">{t("urgentBody")}</p>
            </div>
          )}
          {triage.critical.map((p, i) => (
            // S1: deliberately NOT wrapped in a SectionErrorBoundary — a critical
            // value must never be swallowed into a muted "couldn't display" note.
            <ParameterCard
              key={`crit-${p.canonical}-${i}`}
              p={p}
              analysisParam={analysisByName[p.canonical]} fallbackDescription={fallbackByCanonical.get(p.canonical) ?? null}
              locale={locale}
              {...cardProps}
            />
          ))}
        </section>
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

      {/* Dec 2026 — At a glance: score, next step, body systems, food tips and a
          typical recheck date. Deterministic, from the lab's own flags. */}
      {ordered.length > 0 && (
        <div className="mt-4">
          <ReportGlance
            glance={{
              ...glance,
              // Body-system chips in the reader's language from the fixed system
              // names (shareCard.system_*), with or without a localized report.
              systems: glance.systems.map((s) => ({
                ...s,
                name: locale === "en" ? s.name : sc(`system_${s.slug}`),
              })),
              foodTips: tr ? glance.foodTips.map((f) => ({ ...f, nutrient: say(f.nutrient) })) : glance.foodTips,
            }}
            actions={{
              listen: {
                locale,
                sentences: spoken,
                englishSentences: spokenEnglish,
                labels: {
                  button: vo("button"),
                  pause: vo("pause"),
                  resume: vo("resume"),
                  stop: vo("stop"),
                  speaking: vo("speaking"),
                  paused: vo("paused"),
                  fallbackNote: vo("fallbackNote"),
                  error: vo("error"),
                },
              },
              share: {
                reportId: id,
                locale,
                labels: {
                  button: sc("button"),
                  preparing: sc("preparing"),
                  error: sc("error"),
                  shareImage: sc("shareImage"),
                  whatsapp: sc("whatsapp"),
                  download: sc("download"),
                  previewAlt: sc("previewAlt"),
                  privacyNote: sc("privacyNote"),
                  message: sc("message"),
                },
              },
            }}
            labels={{
              heading: gl("heading"),
              scoreLabel: gl("scoreLabel"),
              // 31 Dec 2026 — say how many need a look, and why some tests are not counted.
              scoreExplain: [
                glance.flagged > 0
                  ? gl("scoreExplainOut", { within: glance.within, total: glance.comparable, out: glance.flagged })
                  : gl("scoreExplain", { within: glance.within, total: glance.comparable }),
                ordered.length > glance.comparable
                  ? gl("scoreNotCounted", { n: ordered.length - glance.comparable })
                  : "",
              ].filter(Boolean).join(" "),
              noScore: gl("noScore"),
              nextStep: gl("nextStep"),
              triageText: t(triageKey as "summaryReadingHeading"),
              urgencyLabel: gl(
                glance.critical > 0 ? "urgencyWeek" : glance.flagged > 0 ? "urgencyNextVisit" : "urgencyRoutine",
              ),
              systemsHeading: gl("systemsHeading"),
              status: { good: gl("statusGood"), attention: gl("statusAttention"), urgent: gl("statusUrgent") },
              outOf: (out, tested) => gl("outOf", { out, tested }),
              foodHeading: gl("foodHeading"),
              foodRichIn: (nutrient) => gl("foodRichIn", { nutrient }),
              retestHeading: gl("retestHeading"),
              retestText: glance.retest.systemName
                ? gl("retestTextSystem", { system: say(glance.retest.systemName), weeks: glance.retest.weeks })
                : gl("retestTextRoutine"),
              retestNoInterval: gl("retestNoInterval"),
              retestIcs: gl("retestIcs"),
              retestGoogle: gl("retestGoogle"),
              retestDateLabel: gl("retestDateLabel"),
            }}
          />
        </div>
      )}

      {/* 31 Dec 2026 — a jump bar: the results come first, but the reader can see
          up front that "Prepare for your appointment" exists further down. */}
      <nav data-testid="results-jump" aria-label={lz ? lz("jumpLabel") : "Jump to"} className="mt-6 flex flex-wrap gap-2 text-sm">
        {triage.attention.length > 0 && (
          <a href="#attention-section" className="rounded-full border border-hairline bg-white px-3 py-1 text-ink hover:border-brand">
            {t("attentionHeading")}
          </a>
        )}
        <a href="#system-results" className="rounded-full border border-hairline bg-white px-3 py-1 text-ink hover:border-brand">
          {t("systemHeading")}
        </a>
        <a href="#appointment-guide" data-testid="jump-appointment" className="rounded-full border border-brand/40 bg-brand/5 px-3 py-1 font-medium text-brand hover:border-brand">
          {lz ? lz("apptHeading") : "Prepare for your appointment"} ↓
        </a>
      </nav>

      {/* SECTION 3 — Results needing attention. Every out-of-range (non-critical)
          parameter is a FULL expanded card — number line, one-liner, explanation —
          visible without any interaction. This is where visual-search efficiency
          comes from. Each card is its own error boundary. */}
      {triage.attention.length > 0 && (
        // FIX-7 — id is the scroll target for Part A's "shown in the cards below"
        // anchor; scroll-mt keeps the heading clear of the sticky header.
        <section id="attention-section" data-testid="attention-section" className="mt-8 scroll-mt-24">
          <h2 className="mb-block font-serif text-xl font-semibold text-ink">
            {t("attentionHeading")}
          </h2>
          <div className="space-y-block" data-testid="result-cards">
            {triage.attention.map((p, i) => (
              <SectionErrorBoundary
                key={`att-${p.canonical}-${i}`}
                reportId={id}
                label={`parameter:${p.canonical}`}
                message={sectionErrorParameter}
                testId="parameter-card-error"
              >
                <ParameterCard p={p} analysisParam={analysisByName[p.canonical]} fallbackDescription={fallbackByCanonical.get(p.canonical) ?? null} locale={locale} {...cardProps} />
              </SectionErrorBoundary>
            ))}
          </div>
        </section>
      )}

      {/* TUMOUR MARKERS — always expanded, never collapsed (Part B, 11.1), even in
          range, because an in-range marker is exactly the result a reader most
          wants context on. Each card carries the calm C4 banner + the C1 framing
          (per-card, 11.3). A critical marker is NOT here — it renders in the
          critical section above, urgent message first (C5). */}
      {triage.markers.length > 0 && (
        <section data-testid="markers-section" className="mt-8">
          <h2 className="mb-block font-serif text-xl font-semibold text-ink">
            {t("markersHeading")}
          </h2>
          <div className="space-y-block" data-testid="marker-cards">
            {triage.markers.map((p, i) => (
              <SectionErrorBoundary
                key={`mk-${p.canonical}-${i}`}
                reportId={id}
                label={`parameter:${p.canonical}`}
                message={sectionErrorParameter}
                testId="parameter-card-error"
              >
                <ParameterCard p={p} analysisParam={analysisByName[p.canonical]} fallbackDescription={fallbackByCanonical.get(p.canonical) ?? null} locale={locale} {...cardProps} />
              </SectionErrorBoundary>
            ))}
          </div>
        </section>
      )}

      {/* NIGHT1B Task 11 — the same results grouped by BODY SYSTEM: a triplet
          (tested / out of range / within range), per-system out-of-range fraction,
          and a completeness-only "not tested" list. Additive to the attention +
          panel sections above (which stay the primary, heavily-tested layout). */}
      <div id="system-results" className="mt-8 scroll-mt-24">
        {(() => {
          const bySystem = groupResultsBySystem(view.params);
          const grouped = tr
            ? { ...bySystem, systems: bySystem.systems.map((s) => ({ ...s, name: say(s.name) })) }
            : bySystem;
          return (
            <SystemResults
              grouped={grouped}
              labels={{
                heading: t("systemHeading"),
                tested: t("systemTested"),
                tripletOut: t("systemTripletOut"),
                tripletWithin: t("systemTripletWithin"),
                withinHealthy: t("systemWithinHealthy", { count: grouped.totalWithinRange }),
                fraction: (out, tested) => t("systemFraction", { out, tested }),
                groupOut: t("systemGroupOut"),
                groupWithin: t("systemGroupWithin"),
                groupNotTested: t("systemGroupNotTested"),
                notTestedNote: t("systemNotTestedNote"),
              }}
            />
          );
        })()}
      </div>

      {/* SECTION 4 — Results within range, collapsed by panel group. The header
          answers "what will I find?" (panel name + count + "all within range") so
          collapsing hides nothing that needs the reader. Expanding shows the SAME
          full card, one-liner included. A group with any flagged value is NEVER
          here — those parameters are in the attention section above. */}
      {triage.withinGroups.length > 0 && (
        <section data-testid="within-range-section" className="mt-8 space-y-block">
          <h2 className="mb-block font-serif text-xl font-semibold text-ink">
            {t("withinRangeHeading")}
          </h2>
          {triage.withinGroups.map((grp) => (
            <PanelGroup
              key={grp.key}
              label={say(grp.label)}
              count={grp.params.length}
              countText={lz?.("countResults", { count: grp.params.length })}
              statusLabel={t("withinAllStatus")}
            >
              {grp.params.map((p, i) => (
                <SectionErrorBoundary
                  key={`in-${p.canonical}-${i}`}
                  reportId={id}
                  label={`parameter:${p.canonical}`}
                  message={sectionErrorParameter}
                  testId="parameter-card-error"
                >
                  <ParameterCard p={p} analysisParam={analysisByName[p.canonical]} fallbackDescription={fallbackByCanonical.get(p.canonical) ?? null} locale={locale} {...cardProps} />
                </SectionErrorBoundary>
              ))}
            </PanelGroup>
          ))}
        </section>
      )}

      {/* Uncomparable — a value with no reference range printed. Its own honest,
          collapsed group; never mislabelled as within range. */}
      {triage.uncomparable.length > 0 && (
        <section data-testid="uncomparable-section" className="mt-8">
          <PanelGroup
            label={t("uncomparableHeading")}
            count={triage.uncomparable.length}
            countText={lz?.("countResults", { count: triage.uncomparable.length })}
            statusLabel={t("uncomparableStatus")}
            tone="muted"
            testId="uncomparable-group"
          >
            {triage.uncomparable.map((p, i) => (
              <SectionErrorBoundary
                key={`un-${p.canonical}-${i}`}
                reportId={id}
                label={`parameter:${p.canonical}`}
                message={sectionErrorParameter}
                testId="parameter-card-error"
              >
                <ParameterCard p={p} analysisParam={analysisByName[p.canonical]} fallbackDescription={fallbackByCanonical.get(p.canonical) ?? null} locale={locale} {...cardProps} />
              </SectionErrorBoundary>
            ))}
          </PanelGroup>
        </section>
      )}

      {/* Session 4 Task 3 — appointment preparation guide. Educational (shown to
          free users too). 31 Dec 2026 — AFTER the results: questions make sense
          once the reader has seen and understood their values. */}
      <div id="appointment-guide" className="mt-8 scroll-mt-24" data-testid="appointment-guide-slot">
        <AppointmentGuide
          guide={tr ? translateGuide(appointmentGuide, tr) : appointmentGuide}
          labels={
            lz
              ? {
                  heading: lz("apptHeading"),
                  bring: lz("apptBring"),
                  tell: lz("apptTell"),
                  questions: lz("apptQuestions"),
                  questionsNote: lz("apptQuestionsNote"),
                  next: lz("apptNext"),
                  copy: lz("apptCopy"),
                  copied: lz("apptCopied"),
                  print: lz("apptPrint"),
                }
              : undefined
          }
        />
      </div>

      {/* Empty state — no parameters matched at all. */}
      {ordered.length === 0 && (
        <div className="mt-8 rounded-lg border border-hairline bg-surface p-5">
          <h2 className="font-serif text-lg font-semibold text-ink">
            {t("emptyTitle")}
          </h2>
          <p className="mt-1 text-muted">{t("emptyBody")}</p>
        </div>
      )}

      {/* Friends & Family beta: thumbs + comment on every report. */}
      {ordered.length > 0 && (
        <div className="mt-8">
          <ReportFeedback reportId={id} />
        </div>
      )}

      {/* Beta note (lib/beta.ts): signed-in readers have Pro free; guests are
          invited to sign up free. Replaces the Pro card while the beta runs. */}
      {betaActive && ordered.length > 0 && (
        <aside
          data-testid={user ? "beta-note" : "beta-signup"}
          data-print-hide
          className="mt-4 flex flex-col gap-3 rounded-xl border border-hairline bg-brand-wash px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="text-sm">
            <p className="font-semibold text-ink">{user ? bt("title") : bt("guestTitle")}</p>
            <p className="text-muted">{user ? bt("signedInBody") : bt("guestBody")}</p>
          </div>
          {!user && (
            <Link
              href="/signup"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground"
            >
              {bt("signupCta")}
            </Link>
          )}
        </aside>
      )}

      {/* Slim Pro card — AFTER the free results, never above them, never blurred.
          Shown only to readers who don't already have the Pro features. */}
      {!betaActive && !entitlements.assistant && ordered.length > 0 && (
        <aside
          data-testid="pro-strip"
          data-print-hide
          className="mt-8 flex flex-col gap-3 rounded-xl border border-hairline bg-brand-wash px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="text-sm">
            <p className="font-semibold text-ink">{g("proStripHeading")}</p>
            <p className="text-muted">
              {[g("benefitAssistant"), g("benefitPdf"), g("benefitTrends")].join(" · ")}
            </p>
          </div>
          <Link
            href="/pricing"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground"
          >
            {g("cta")}
          </Link>
        </aside>
      )}

      {/* SECONDARY SECTIONS AS TABS (Phase 5). These are things a reader goes to
          deliberately — questions, guidance, and the doctor PDF (which the founder
          noted was "almost not visible"). Tabs are NEVER used for the parameters
          themselves: those are always visible above. Gating is unchanged — a free
          user sees the tab with a LockedSection inside, not a hidden tab. */}
      <div className="mt-10" data-print-hide>
        <Tabs
          ariaLabel={t("tabsAriaLabel")}
          testId="results-tabs"
          tabs={[
            {
              // OVERNIGHT tab order (1): Report summary — a calm reading, plus the
              // bounded assistant, related reading and the compare link. Renamed
              // from "What this means overall". Signposts across to Ask Meera.
              id: "overall",
              label: t("tabSummary"),
              panel: (
                <div className="space-y-8">
                  <p
                    data-testid="signpost-summary"
                    className="rounded-md border border-hairline bg-surface px-3 py-2 text-sm text-muted"
                  >
                    {t("signpostSummary")}
                  </p>
                  {/* The report summary is rule-based (no AI cost), so it is FREE for
                      everyone, signed in or not. It used to sit near the top as a
                      blurred Pro teaser, which pushed real results down and left this
                      tab empty for anonymous visitors. Pro sells Meera, the doctor
                      PDF and trends — never the plain reading of your own report. */}
                  {reportSummary.hasContent && (
                    <div data-testid="report-summary-slot">
                      <SectionErrorBoundary
                        reportId={id}
                        label="report-summary"
                        message={sectionErrorSummary}
                        testId="report-summary-error"
                      >
                        <ReportSummary summary={tr ? translateSummary(reportSummary, tr) : reportSummary} labels={summaryLabels} />
                      </SectionErrorBoundary>
                    </div>
                  )}
                  {user ? (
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
                  ) : (
                    <p className="text-muted">{t("tabSummaryEmpty")}</p>
                  )}

                  {relatedReading.length > 0 && (
                    <section data-testid="related-reading">
                      <h2 className="font-serif text-xl font-semibold text-ink">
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

                  {user && (
                    <Link
                      href="/dashboard/compare"
                      data-testid="compare-link"
                      className="inline-flex text-sm font-medium text-brand hover:underline"
                    >
                      {t("compareLink")}
                    </Link>
                  )}
                </div>
              ),
            },
            {
              // OVERNIGHT tab order (2): Ask Meera — the Pro health guide, grounded
              // in the selected report's actual values. Free users see a calm upsell
              // (never a broken tab). Signposts back to Report summary.
              id: "agent",
              label: t("tabMeera"),
              panel: (
                <div className="space-y-6">
                  <p
                    data-testid="signpost-meera"
                    className="rounded-md border border-hairline bg-surface px-3 py-2 text-sm text-muted"
                  >
                    {t("signpostMeera")}
                  </p>
                  {user ? (
                    entitlements.assistant ? (
                      <AgentChat
                        reports={agentReports}
                        initialReportId={id}
                        initialRemaining={agentRemaining}
                      />
                    ) : (
                      <div data-testid="agent-upsell">
                        <UpgradePrompt
                          heading={g("agentHeading")}
                          body={g("agentBody")}
                          benefits={[g("agentBenefit1"), g("agentBenefit2")]}
                          ctaLabel={g("cta")}
                          ctaHref="/pricing"
                        />
                      </div>
                    )
                  ) : (
                    <p className="text-muted">{t("tabMeeraSignedOut")}</p>
                  )}
                </div>
              ),
            },
            {
              // OVERNIGHT tab order (3): For your doctor — unchanged. The questions
              // to bring, then the one-page PDF to download.
              id: "doctor",
              label: t("tabDoctor"),
              panel: (
                <div className="space-y-10">
                  <div className="space-y-8">
                    {singleReportQuestions.length > 0 && (
                      <QuestionGroups
                        groups={singleReportQuestions}
                        display={tr ?? undefined}
                        groupLabels={groupLabels}
                        title={t("questionsTitle")}
                        intro={t("questionsIntro")}
                        testId="doctor-questions"
                        save={user ? { reportId: id } : undefined}
                      />
                    )}
                    {comparisonQuestions.length > 0 && (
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
                          display={tr ?? undefined}
                          groupLabels={groupLabels}
                          title={g("questionsHeading")}
                          intro={g("questionsBody")}
                          testId="comparison-questions"
                          save={user && entitlements.comparisonQuestions ? { reportId: id } : undefined}
                        />
                      </LockedSection>
                    )}
                    {singleReportQuestions.length === 0 && comparisonQuestions.length === 0 && (
                      <p className="text-muted">{t("tabQuestionsEmpty")}</p>
                    )}
                  </div>

                  {user ? (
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
                  ) : (
                    <p className="text-muted">{t("tabDoctorSignedOut")}</p>
                  )}

                  {/* NIGHT5 Task 20 — a 72-hour read-only share link for a doctor. */}
                  {user && rep.owner_id && (
                    <div data-testid="share-with-doctor-slot" className="flex flex-wrap items-center gap-3">
                      <ShareWithDoctorButton reportId={id} />
                      <PrintButton />
                    </div>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" locale={locale} />
      </div>
    </div>
  );
}
