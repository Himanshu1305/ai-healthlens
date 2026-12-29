/**
 * content/parameters/data.ts — parameter page content (Workers rule: no runtime
 * filesystem; the facts JSON is bundled at build time via static imports).
 *
 * Raw facts live in ./facts/*.json (one object per parameter). Each fact is
 * expanded here by a DETERMINISTIC generator into a full ParameterPageContent so
 * every page uniformly satisfies the SEO/AEO/GEO + content-truth invariants.
 */
import { slugifyParameter } from "@/lib/parameters/catalog";
import {
  PANELS,
  PANEL_BY_KEY,
  type ParameterFact,
  type ParameterPageContent,
  type PanelKey,
  type PanelDef,
  type Source,
  type Faq,
} from "@/content/parameters/types";
import type { QuestionGroup } from "@/lib/types";
import { systemsFor } from "@/content/systems/taxonomy";
import { DIRECTION_OVERRIDES, balanceExplanation } from "@/content/parameters/directions";
import { ANSWER_LEDES } from "@/content/parameters/answer-ledes";
import { RANGE_CONTEXT } from "@/content/parameters/range-context";
import { CANNOT_TELL_YOU } from "@/content/parameters/cannot-tell-you";
import { LIFESTYLE_NOTES } from "@/content/parameters/lifestyle-notes";
import { MEDICATION_NOTES } from "@/content/parameters/medication-notes";
import { TIME_CONTEXT, FAMILY_CONTEXT } from "@/content/parameters/time-family-context";
import { filterPublished } from "@/lib/publish";
import { VALUE_BANDS, SOURCE_IN_TITLE } from "@/content/parameters/value-bands";
import { diagnosticInferenceViolations } from "@/lib/content/synthesis-safety";

import cbc from "./facts/cbc.json";
import lipidIron from "./facts/lipid-iron.json";
import liverKidney from "./facts/liver-kidney.json";
import thyroidDiabetes from "./facts/thyroid-diabetes.json";
import vitaminsMinerals from "./facts/vitamins-minerals.json";
import cardiacInflammation from "./facts/cardiac-inflammation.json";
import hormones from "./facts/hormones.json";
import urine from "./facts/urine.json";
import tumourMarkers from "./facts/tumour-markers.json";
import coagulation from "./facts/coagulation.json";
import oncologyBatch2 from "./facts/oncology-batch2.json";
import dec27Batch from "./facts/dec27-batch.json";

export type { ParameterPageContent, PanelKey, Source } from "@/content/parameters/types";
export { PANELS, PANEL_BY_KEY } from "@/content/parameters/types";

const LAST_REVIEWED = "2026-08-16";

const RANGE_NOTE =
  "Ranges vary by lab, method and equipment — the range printed on your own report is the one that applies to your result.";

const NO_INDIA_RANGE =
  "No India-specific national reference interval is published for this parameter; your lab's printed range is the most reliable comparison.";

const FACTS: ParameterFact[] = [
  ...(cbc as unknown as ParameterFact[]),
  ...(lipidIron as unknown as ParameterFact[]),
  ...(liverKidney as unknown as ParameterFact[]),
  ...(thyroidDiabetes as unknown as ParameterFact[]),
  ...(vitaminsMinerals as unknown as ParameterFact[]),
  ...(cardiacInflammation as unknown as ParameterFact[]),
  ...(hormones as unknown as ParameterFact[]),
  ...(urine as unknown as ParameterFact[]),
  ...(tumourMarkers as unknown as ParameterFact[]),
  ...(coagulation as unknown as ParameterFact[]),
  ...(oncologyBatch2 as unknown as ParameterFact[]),
  ...(dec27Batch as unknown as ParameterFact[]),
];

/** Article cluster links keyed by canonical (falls back to the how-to-read guide). */
const ARTICLE_LINKS: Record<string, string[]> = {
  // Dec 2026 CBC combination articles.
  Neutrophils: ["high-neutrophils-low-lymphocytes"],
  Lymphocytes: ["high-neutrophils-low-lymphocytes"],
  "Absolute Neutrophil Count": ["high-neutrophils-low-lymphocytes"],
  "Absolute Lymphocyte Count": ["high-neutrophils-low-lymphocytes"],
  MCHC: ["high-mchc-blood-test"],
  RDW: ["high-rdw-low-mcv"],
  MCV: ["high-rdw-low-mcv"],
  "LDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  "HDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  "Total Cholesterol": ["what-does-ldl-cholesterol-mean"],
  Triglycerides: ["what-does-ldl-cholesterol-mean"],
  "VLDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  "Non-HDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  TSH: ["understanding-your-thyroid-test-tsh"],
  // SEO Sprint 1 (C) — the new learn articles link back from their parameter pages.
  Ferritin: ["ferritin-blood-test-low-ferritin-meaning"],
  "D-dimer": ["d-dimer-blood-test-elevated-meaning"],
  "Total T3": ["understanding-your-thyroid-test-tsh"],
  "Total T4": ["understanding-your-thyroid-test-tsh"],
  "Free T3 (FT3)": ["understanding-your-thyroid-test-tsh"],
  "Free T4 (FT4)": ["understanding-your-thyroid-test-tsh"],
  "Vitamin D (25-OH)": ["why-is-vitamin-d-low-in-indians"],
  Calcium: ["why-is-vitamin-d-low-in-indians"],
};

function sampleWord(sampleType: ParameterFact["sampleType"]): string {
  return sampleType === "urine" ? "Urine" : sampleType === "stool" ? "Stool" : "Blood";
}

function clampMeta(s: string): string {
  let out = s.replace(/\s+/g, " ").trim();
  if (out.length > 155) {
    out = out.slice(0, 154).replace(/[\s,;:]+\S*$/, "").trim();
    if (!/[.!?]$/.test(out)) out += "…";
  }
  return out;
}

function buildMeta(f: ParameterFact, sit?: { bodies: string[] }): string {
  if (f.metaOverride) return f.metaOverride;
  // Phase 3: when a body governs the thresholds, name it in the meta too.
  const base = sit
    ? `${f.canonical}: ${f.whatItIs} ${sit.bodies.join(" and ")} thresholds, what high and low may mean, and questions for your doctor.`
    : `${f.canonical}: ${f.whatItIs} Normal ranges, what high and low may mean, and questions for your doctor.`;
  let out = clampMeta(base);
  // Day 7: plain-language rewrites can shorten whatItIs; keep meta ≥120 chars
  // (verify-seo floor) by appending a stable clause when it comes out short.
  if (out.length < 120) {
    out = clampMeta(
      `${base} Understand your ${f.layTerm} result in plain language and what to ask your doctor.`,
    );
  }
  return out;
}

/**
 * Session 2 Task 1 — strip a trailing source parenthetical "(ICMR-NIN 2020)" from
 * a range string so the answer block can carry ONE clean inline citation marker.
 */
function stripRangeSource(range: string): string {
  // The citation is appended separately, so drop any trailing "(…source…)".
  return range.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

/** Session 2 Task 1 — the lay term as a short noun phrase (no "test"/sample words),
 * used as the object of "reports your … result" so it never copies the prose of
 * inPlainWords/whatItIs. */
function measuresTerm(f: ParameterFact): string {
  const core = f.layTerm
    .replace(/\b(blood|urine|serum)\b/gi, "")
    .replace(/\btests?\b/gi, "")
    .replace(/\bcount\b/gi, "count")
    .replace(/\s+/g, " ")
    .trim();
  return core.length > 0 ? core : f.canonical;
}

/**
 * Session 2 Task 1 — the range sentence. A clean numeric range is embedded
 * verbatim with its source; but a banded/diagnostic range (which carries band
 * prose like "consistent with diabetes" and runs long) would both blow the word
 * budget and cross the T2 line, so for those the block states that the cited
 * ranges apply without embedding the raw banded text. Never invents a figure.
 */
function rangeClause(f: ParameterFact, citation: string, primaryBody: string): string {
  const raw = stripRangeSource(f.hasIndiaRange ? f.rangeIndia : f.rangeGlobal);
  const tooLongOrBanded =
    raw.split(/\s+/).length > 14 || diagnosticInferenceViolations(raw).length > 0;
  if (f.hasIndiaRange) {
    return tooLongOrBanded
      ? `In most Indian laboratories, reference values for ${f.canonical} are defined by ${primaryBody} ${citation}, and the range printed on your own report applies to your result.`
      : `In most Indian laboratories, the adult reference range for ${f.canonical} is ${raw} ${citation}.`;
  }
  return tooLongOrBanded
    ? `No India-specific interval is published for ${f.canonical}; reference values are defined by ${primaryBody} ${citation}, so your lab's printed range is the best comparison.`
    : `No India-specific interval is published for ${f.canonical}; a commonly used adult range is ${raw} ${citation}.`;
}

/**
 * Session 2 Task 1 — the deterministic answer-first block (60–90 words). Answers
 * "what is it + what is the range + what does outside-range prompt" immediately,
 * with the range's source inline. No model, no invented numbers, no diagnosis.
 */
function buildAnswerBlock(f: ParameterFact, citation: string, primaryBody: string): string {
  const aka = (f.aka ?? []).filter((a) => a && a.trim() && a !== f.canonical).slice(0, 2);
  const akaClause = aka.length ? ` (also written as ${aka.join(", ")})` : "";
  const sampleLower = f.sampleType;
  const s1 = `${f.canonical}${akaClause} is a ${sampleLower} test that reports your ${measuresTerm(f)} result.`;

  const s2 = f.rangeNote
    ? `${f.hasIndiaRange ? "" : `No India-specific interval is published for ${f.canonical}. `}${f.rangeNote} ${citation}.`
    : rangeClause(f, citation, primaryBody);

  const dir = DIRECTION_OVERRIDES[f.canonical]?.direction;
  let s3: string;
  if (dir === "higher_is_better")
    s3 = `For ${f.canonical}, a higher result is generally considered better; your doctor interprets any value with your symptoms, history and related tests.`;
  else if (dir === "lower_is_better")
    s3 = `For ${f.canonical}, a lower result is generally considered better; your doctor interprets any value with your symptoms, history and related tests.`;
  else if (f.rangeNote)
    s3 = `Your doctor interprets the result together with your symptoms, history and related tests.`;
  else
    s3 = `A value outside this range is interpreted by your doctor together with your symptoms, history and related tests.`;

  return `${s1} ${s2} ${s3}`.replace(/\s+/g, " ").trim();
}

function relatedInPanel(f: ParameterFact, all: ParameterFact[]): string[] {
  if (f.relatedParameterCanonicals && f.relatedParameterCanonicals.length) {
    return f.relatedParameterCanonicals.slice(0, 5);
  }
  return all
    .filter((o) => o.panel === f.panel && o.canonical !== f.canonical)
    .slice(0, 5)
    .map((o) => o.canonical);
}

function buildFaqs(f: ParameterFact): Faq[] {
  const rangeText = f.rangeNote
    ? `${f.rangeNote} ${RANGE_NOTE}`
    : f.hasIndiaRange
    ? `In India a typical adult range is ${f.rangeIndia}. Internationally it is around ${f.rangeGlobal}. ${RANGE_NOTE}`
    : `A typical adult range is around ${f.rangeGlobal}. ${NO_INDIA_RANGE} ${RANGE_NOTE}`;
  return [
    { q: `What is ${f.canonical}?`, a: `${f.whatItIs} ${f.whyTested}` },
    {
      q: f.rangeKind === "cutoff" ? `What cut-off is used for ${f.layTerm}?` : `What is a normal ${f.layTerm} range?`,
      a: rangeText,
    },
    { q: `What does a high ${f.canonical} result mean?`, a: f.highMeans },
    { q: `What does a low ${f.canonical} result mean?`, a: f.lowMeans },
    {
      q: `What can affect your ${f.canonical} result?`,
      a: `Several everyday factors can influence it, including ${f.factors
        .slice(0, 5)
        .join(", ")}.`,
    },
    ...(f.extraFaqs ?? []),
  ];
}

/**
 * Day 7: grouped, uncapped doctor questions. If a fact authors its own
 * questionGroups, they win (used for the richer, parameter-specific sets from
 * Phase 3). Otherwise a deterministic default is built from the fact — grouped
 * and ordered, never fewer than the pre-Day-7 three questions.
 */
function buildQuestionGroups(f: ParameterFact, related: string[]): QuestionGroup[] {
  if (f.questionGroups && f.questionGroups.length) {
    return f.questionGroups.filter((g) => g.questions.length > 0);
  }
  const name = f.canonical;
  const lay =
    f.layTerm
      .replace(/\s*(blood )?test.*$/i, "")
      .replace(/\s*count.*$/i, "")
      .trim() || name;
  const dir = DIRECTION_OVERRIDES[name]?.direction;

  const aboutThis = [
    `What does my ${name} result mean for me specifically, given my age and health?`,
  ];
  if (dir === "higher_is_better")
    aboutThis.push(
      `For ${name}, higher is generally considered better — where does my result sit, and is that reassuring?`,
    );
  else if (dir === "lower_is_better")
    aboutThis.push(
      `For ${name}, lower is generally considered better — is my result where you would want it to be?`,
    );
  else
    aboutThis.push(
      `Is my ${name} in the range that is right for me, not just the lab's general range?`,
    );

  const next = [
    `Could anything I eat, do, or take have affected my ${lay} result?`,
    `Is there anything I should do about my ${name}, or is it fine to leave as it is?`,
  ];

  const retest = [`Does my ${name} need to be repeated, and if so, when?`];
  if (!f.hasIndiaRange)
    retest.push(
      `The typical range for ${name} can vary between labs — should I compare my result against my own lab's printed range?`,
    );

  const bigger: string[] = [];
  if (related.length)
    bigger.push(
      `Should my ${name} be looked at together with my ${related.slice(0, 2).join(" and ")} result?`,
    );
  bigger.push(
    `Does my ${name} connect to any condition I already have, or to anything I have noticed in how I feel?`,
  );

  const groups: QuestionGroup[] = [
    { group: "about_this_result", questions: aboutThis },
    { group: "what_to_do_next", questions: next },
    { group: "about_retesting", questions: retest },
    { group: "about_the_bigger_picture", questions: bigger },
  ];
  return groups.filter((g) => g.questions.length > 0);
}

function normYear(y?: string | number): string | undefined {
  if (y === undefined || y === null) return undefined;
  return String(y);
}

/**
 * Day 8 (Phase 0.6): SEO keyword targeting. The PRIMARY keyword is the canonical
 * name — it is what the page's title, H1, meta description and answer-first
 * opening all genuinely contain, so it survives the plain-language rewrites and
 * the verify-seo presence checks. Layman long-tails go in secondaryKeywords.
 */
function buildKeywordFields(f: ParameterFact): {
  primaryKeyword: string;
  secondaryKeywords: string[];
} {
  const primary = f.primaryKeyword ?? f.canonical;
  const secondary =
    f.secondaryKeywords && f.secondaryKeywords.length
      ? f.secondaryKeywords
      : Array.from(
          new Set(
            [
              `${f.layTerm}`,
              `${f.canonical} normal range`,
              `high ${f.canonical} meaning`,
              `low ${f.canonical} meaning`,
              `${f.canonical} test India`,
              ...(f.aka ?? []).slice(0, 2),
            ].filter((s) => s && s.trim().length > 0),
          ),
        );
  return { primaryKeyword: primary, secondaryKeywords: secondary };
}

function normSource(s: Source): Source {
  return {
    body: s.body,
    detail: s.detail,
    year: normYear(s.year),
    ...(s.document ? { document: s.document } : {}),
    ...(s.url ? { url: s.url } : {}),
  };
}

/**
 * Content V2: a new-content CitationRef → Source for the page Sources list. The
 * document title becomes the rendered detail (falling back to any legacy detail),
 * and a verified url is preserved. Only refs with a body are kept.
 */
function refToSource(ref?: Source): Source | null {
  if (!ref || !ref.body) return null;
  return {
    body: ref.body,
    detail: ref.document ?? ref.detail ?? "",
    year: normYear(ref.year),
    ...(ref.document ? { document: ref.document } : {}),
    ...(ref.url ? { url: ref.url } : {}),
  };
}

function generate(f: ParameterFact, all: ParameterFact[]): ParameterPageContent {
  const panels: PanelKey[] = [f.panel, ...(f.extraPanels ?? [])];
  const bandSets = f.valueBandSets ?? VALUE_BANDS[f.canonical];
  // Phase 3: fold the distinct band-citation bodies into the page's Sources so
  // every threshold shown on the page is named in the Sources section (T3), and
  // so a source-in-title body is guaranteed to be listed.
  const authored = [f.primarySource, ...(f.extraSources ?? [])].map(normSource);
  const bandSources = (bandSets ?? [])
    .flatMap((s) => s.bands.map((b) => normSource(b.source)))
    .filter((bs) => !authored.some((a) => a.body === bs.body));
  const seenBand = new Set<string>();
  const dedupBand = bandSources.filter((bs) =>
    seenBand.has(bs.body) ? false : (seenBand.add(bs.body), true),
  );
  // Content V2: fold the structured new-content citations (food / group ranges /
  // compared-with) into the Sources list so every cited body on the page resolves
  // to a full Sources entry. Deduped by body + document.
  const contentV2Refs = [
    f.foodSources?.indian?.source,
    f.foodSources?.international?.source,
    ...(f.groupRanges ?? []).map((g) => g.source),
    f.comparedWith?.source,
    // Tumour markers (Part B): every benign/serious cause citation is folded into
    // the page Sources so every cited body resolves to a Sources entry (T3).
    ...(f.benignCauses ?? []).map((c) => c.source),
    ...(f.seriousCauses ?? []).map((c) => c.source),
  ]
    .map(refToSource)
    .filter((s): s is Source => s !== null);
  const baseSources = [...authored, ...dedupBand];
  const seenV2 = new Set(baseSources.map((s) => `${s.body}|${s.detail}`));
  const dedupV2 = contentV2Refs.filter((s) =>
    seenV2.has(`${s.body}|${s.detail}`) ? false : (seenV2.add(`${s.body}|${s.detail}`), true),
  );
  const sources = [...baseSources, ...dedupV2];
  const primary = sources[0];
  const citation = `[${primary.body}${primary.year ? `, ${primary.year}` : ""}]`;

  const layArticles = ARTICLE_LINKS[f.canonical] ?? [];
  // Every parameter page already links the /learn/reading-your-report pillar.
  const relatedArticleSlugs = Array.from(new Set(layArticles));
  const related = relatedInPanel(f, all);
  const { primaryKeyword, secondaryKeywords } = buildKeywordFields(f);

  // Phase 3: where a named body genuinely governs the thresholds, name it in the
  // title, H1 and meta. Only where TRUE — from the fact or the SOURCE_IN_TITLE
  // map, and always cross-checked against the page's actual sources below.
  const sit = f.sourceInTitle ?? SOURCE_IN_TITLE[f.canonical];
  const sitValid =
    sit && sit.bodies.every((b) => sources.some((s) => s.body === b)) ? sit : undefined;
  const title = f.titleOverride
    ? f.titleOverride
    : f.metaTitle
    ? f.metaTitle
    : sitValid
    ? `${f.canonical} Normal Range — ${sitValid.bodies.join(" & ")} Thresholds`
    : `${f.canonical} — What It Means in Your ${sampleWord(f.sampleType)} Test`;

  // NIGHT1B task-9 — attach the body-system taxonomy (one primary + cross-listings).
  const systems = systemsFor(f.canonical, f.panel);

  return {
    canonical: f.canonical,
    slug: slugifyParameter(f.canonical),
    primarySystem: systems.primarySystem,
    secondarySystems: systems.secondarySystems,
    group: PANEL_BY_KEY[f.panel].name,
    panel: f.panel,
    panels,
    sampleType: f.sampleType,
    unit: f.unit,
    layTerm: f.layTerm,
    title,
    metaDescription: buildMeta(f, sitValid),
    primaryKeyword,
    secondaryKeywords,
    publishEnv: f.publishEnv,
    valueBandSets: bandSets,
    sourceInTitle: sitValid,
    keywords: [
      `${f.layTerm}`,
      `${f.canonical} normal range`,
      `high ${f.canonical} meaning`,
      `${f.canonical} test India`,
    ],
    alsoKnownAs: f.aka ?? [],
    inPlainWords: f.inPlainWords ?? "",
    openingNote: f.openingNote && f.openingNote.trim() ? f.openingNote : undefined,
    answerLede: (f.answerLede ?? ANSWER_LEDES[f.canonical] ?? "").trim(),
    // Session 2 Task 1 — the answer-first block, assembled from cited data above.
    answerBlock: buildAnswerBlock(f, citation, primary.body),
    whatItIs: f.whatItIs,
    whyItMatters: f.whyTested,
    whyTested: f.whyTested,
    direction: DIRECTION_OVERRIDES[f.canonical]?.direction ?? "balance",
    directionExplanation:
      DIRECTION_OVERRIDES[f.canonical]?.explanation ?? balanceExplanation(),
    directionSource: DIRECTION_OVERRIDES[f.canonical]?.source
      ? normSource(DIRECTION_OVERRIDES[f.canonical]!.source)
      : undefined,
    normalRange: {
      india: f.hasIndiaRange ? f.rangeIndia : NO_INDIA_RANGE,
      global: f.rangeGlobal,
      note: RANGE_NOTE,
    },
    rangeContext: f.rangeContext ?? RANGE_CONTEXT[f.canonical],
    rangeKind: f.rangeKind === "cutoff" ? "cutoff" : undefined,
    hasIndiaRange: f.hasIndiaRange,
    highMeans: f.highMeans,
    lowMeans: f.lowMeans,
    urgentHelp: f.urgentHelp && f.urgentHelp.trim() ? f.urgentHelp : undefined,
    factorsAffecting: f.factors ?? [],
    indiaContext: f.indiaContext && f.indiaContext.trim() ? f.indiaContext : undefined,
    questionGroups: buildQuestionGroups(f, related),
    faqs: buildFaqs(f),
    relatedArticleSlugs,
    relatedParameterCanonicals: related,
    sources,
    citation,
    lastReviewed: LAST_REVIEWED,
    // Batch 2, Phase 2: all parameters are founder-reviewed. The draft banner is
    // suppressed in production regardless (lib/publish.shouldShowDraftBanner); the
    // `reviewed` field is retained for internal tracking and stays overridable so
    // a future fact can ship reviewed:false and still surface a draft in staging.
    reviewed: f.reviewed ?? true,
    // NIGHT23 Group D — tumour markers ship noindex (reviewPending); passes through
    // from the fact so Task 5's robots/sitemap/verify-seo machinery applies.
    reviewPending: f.reviewPending,
    // Content V2 (Phase 2–6): pass the authored "so what?" layer straight through.
    // `purpose` is always present on a generated page; verify-content enforces it
    // is non-empty, S1–S8-clean and distinct from the four related prose fields.
    purpose: (f.purpose ?? "").trim(),
    analogy: f.analogy && f.analogy.trim() ? f.analogy.trim() : undefined,
    consequencesHigh:
      f.consequencesHigh && f.consequencesHigh.trim() ? f.consequencesHigh.trim() : undefined,
    consequencesLow:
      f.consequencesLow && f.consequencesLow.trim() ? f.consequencesLow.trim() : undefined,
    foodSources: f.foodSources,
    groupRanges: f.groupRanges && f.groupRanges.length ? f.groupRanges : undefined,
    comparedWith: f.comparedWith,
    // Tumour markers (Part B): pass the category fields straight through. The
    // verifier enforces C1 (cannotTellYou first + cited), C2 (benign before
    // serious, each cited), C4 banner and the no-band honesty.
    isTumourMarker: f.isTumourMarker === true ? true : undefined,
    // Session 1 Task 5 — a per-fact cannotTellYou still wins (tumour markers);
    // otherwise the central map supplies it for the top clinical parameters so
    // regular pages/cards can surface "what this test alone cannot tell you".
    cannotTellYou:
      f.cannotTellYou && f.cannotTellYou.trim()
        ? f.cannotTellYou.trim()
        : CANNOT_TELL_YOU[f.canonical]?.trim() || undefined,
    benignCauses: f.benignCauses && f.benignCauses.length ? f.benignCauses : undefined,
    seriousCauses: f.seriousCauses && f.seriousCauses.length ? f.seriousCauses : undefined,
    trendNote: f.trendNote && f.trendNote.trim() ? f.trendNote.trim() : undefined,
    // Session 3 Task 6 — a per-fact lifestyleNote still wins; otherwise the central
    // map supplies it for the parameters with strong, named lifestyle evidence.
    lifestyleNote:
      f.lifestyleNote && f.lifestyleNote.trim()
        ? f.lifestyleNote.trim()
        : LIFESTYLE_NOTES[f.canonical]?.note,
    lifestyleSource:
      f.lifestyleSource ?? (f.lifestyleNote ? undefined : LIFESTYLE_NOTES[f.canonical]?.source),
    // Session 4 Task 4 — medication/supplement interference (central map wins-back
    // like the others; a per-fact note still overrides).
    medicationNote:
      f.medicationNote && f.medicationNote.trim() ? f.medicationNote.trim() : MEDICATION_NOTES[f.canonical]?.note,
    medicationSource:
      f.medicationSource ?? (f.medicationNote ? undefined : MEDICATION_NOTES[f.canonical]?.source),
    // Session 4 Task 5 — time-to-change + family-context notes (central maps).
    timeContext: f.timeContext && f.timeContext.trim() ? f.timeContext.trim() : TIME_CONTEXT[f.canonical]?.note,
    timeContextSource:
      f.timeContextSource ?? (f.timeContext ? undefined : TIME_CONTEXT[f.canonical]?.source),
    familyContext:
      f.familyContext && f.familyContext.trim() ? f.familyContext.trim() : FAMILY_CONTEXT[f.canonical]?.note,
    familyContextSource:
      f.familyContextSource ?? (f.familyContext ? undefined : FAMILY_CONTEXT[f.canonical]?.source),
    // SEO Sprint Task 6 — pass deep-content sections straight through (authored per-fact).
    deepContent: f.deepContent,
  };
}

export const PARAMETER_PAGES: ParameterPageContent[] = FACTS.map((f) =>
  generate(f, FACTS),
);

const BY_SLUG = new Map(PARAMETER_PAGES.map((p) => [p.slug, p]));
const BY_CANONICAL = new Map(PARAMETER_PAGES.map((p) => [p.canonical, p]));

/** Normalise a name for tolerant matching (case, spacing, punctuation). */
function normParamKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// Tolerant fallback index: normalised canonical AND every `alsoKnownAs` synonym.
// Lets a row whose printed/display name is a spelling variant (e.g. "RDW-CV" →
// "RDW") still resolve to its page and keep its one-liner (finding 9 — the same
// class of "an in-range parameter shows no explanation" bug). Exact canonical
// always wins first; a synonym never overrides an existing canonical key.
const BY_NORM_PARAM = new Map<string, ParameterPageContent>();
for (const p of PARAMETER_PAGES) {
  for (const name of [p.canonical, ...(p.alsoKnownAs ?? [])]) {
    const k = normParamKey(name);
    if (k && !BY_NORM_PARAM.has(k)) BY_NORM_PARAM.set(k, p);
  }
}

export function getParameterPage(slug: string): ParameterPageContent | null {
  return BY_SLUG.get(slug) ?? null;
}

export function getParameterPageByCanonical(
  canonical: string,
): ParameterPageContent | null {
  return (
    BY_CANONICAL.get(canonical) ??
    BY_NORM_PARAM.get(normParamKey(canonical)) ??
    null
  );
}

/** Parameters belonging to a panel (includes multi-panel members like ESR). */
export function getParametersByPanel(panel: PanelKey): ParameterPageContent[] {
  return PARAMETER_PAGES.filter((p) => p.panels.includes(panel));
}

// --- Day 8 publish gating: consumers that generate routes / listings / indexes
// use the *published* views so staging-only content (e.g. cancer markers) is
// absent from the production build. Tests keep using the raw arrays above.
export function publishedParameterPages(): ParameterPageContent[] {
  return filterPublished(PARAMETER_PAGES);
}

export function publishedParametersByPanel(
  panel: PanelKey,
): ParameterPageContent[] {
  return filterPublished(getParametersByPanel(panel));
}

/** Ordered display groups for the index page (only panels that have members). */
export const PARAMETER_GROUPS: string[] = PANELS.filter((panel) =>
  PARAMETER_PAGES.some((p) => p.panel === panel.key),
).map((panel) => panel.name);

export interface PanelPillar {
  def: PanelDef;
  members: ParameterPageContent[];
  faqs: Faq[];
  metaDescription: string;
  lastReviewed: string;
  /**
   * Batch 2, Phase 2/4.3 — founder review state for the panel pillar page. True
   * when every published member parameter is reviewed. Drives the draft banner
   * (suppressed in production regardless).
   */
  reviewed: boolean;
  /** Distinct named standards bodies behind the member ranges (citations). */
  sourceBodies: string[];
  /** Day 7: grouped, uncapped doctor questions for the panel as a whole. */
  questionGroups: QuestionGroup[];
  /** Day 8 (Phase 0.6): SEO keyword targeting. */
  primaryKeyword: string;
  secondaryKeywords: string[];
}

function buildPanelQuestionGroups(def: PanelDef): QuestionGroup[] {
  return [
    {
      group: "about_this_result",
      questions: [
        `What do my ${def.name} results mean when you read them together, rather than one value at a time?`,
        `Which results in my ${def.name} matter most for someone like me?`,
      ],
    },
    {
      group: "what_to_do_next",
      questions: [
        `Based on my ${def.name}, is there anything you would suggest I do or change?`,
      ],
    },
    {
      group: "about_retesting",
      questions: [`Should any part of my ${def.name} be repeated, and if so, when?`],
    },
    {
      group: "about_the_bigger_picture",
      questions: [
        `Does my ${def.name} connect to any condition I already have, or to how I have been feeling?`,
      ],
    },
  ];
}

const PANEL_BY_SLUG = new Map(PANELS.map((p) => [p.slug, p]));

export function getPanelPillar(slug: string): PanelPillar | null {
  const def = PANEL_BY_SLUG.get(slug);
  if (!def) return null;
  const members = publishedParametersByPanel(def.key);
  const names = members.map((m) => m.canonical);
  const faqs: Faq[] = [
    { q: `What is included in the ${def.name}?`, a: `${def.whatItMeasures} It typically reports ${names.length} results: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ", and more" : ""}.` },
    { q: `Why is the ${def.name} ordered?`, a: def.whyOrdered },
    { q: `How should the ${def.name} be read as a whole?`, a: `No single value tells the full story — the results are read together, and each value is compared against the reference range printed on your own report, which can vary by lab, method and equipment.` },
    { q: `Do the reference ranges in the ${def.name} vary between labs?`, a: `Yes. Ranges depend on the laboratory's equipment and method, so the range printed on your own report is the one that applies to your result. Each test page names the standards body behind its range.` },
  ];
  const sourceBodies = Array.from(
    new Set(members.flatMap((m) => m.sources.map((s) => s.body))),
  ).slice(0, 8);

  return {
    def,
    members,
    faqs,
    metaDescription: clampMeta(
      `${def.name}: ${def.blurb} See what each test measures, normal ranges, and what high or low values may mean.`,
    ),
    lastReviewed: LAST_REVIEWED,
    reviewed: members.length > 0 && members.every((m) => m.reviewed),
    sourceBodies,
    questionGroups: buildPanelQuestionGroups(def),
    primaryKeyword: def.name,
    secondaryKeywords: [
      def.layTitle,
      `${def.name} test`,
      `${def.name} normal range`,
      `${def.name} report`,
    ],
  };
}

export const ALL_PANEL_SLUGS: string[] = PANELS.map((p) => p.slug);
