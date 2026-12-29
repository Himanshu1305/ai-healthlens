/**
 * content/parameters/types.ts — parameter content model (Day 5).
 *
 * The raw medical FACTS are authored as JSON (content/parameters/facts/*.json),
 * one object per parameter. data.ts expands each fact into a full page via a
 * DETERMINISTIC generator so SEO/AEO/GEO + truth invariants hold uniformly:
 *   - answer-first, unique meta description clamped to 120–155 chars
 *   - ≥4 FAQ entries, question-form headings, ≥1 named source, a citation
 *   - honest "no India-specific interval published" line when none exists
 *   - lastReviewed date + reviewed:false (draft banner until founder review)
 */

import type { Direction, QuestionGroup } from "@/lib/types";

export type PanelKey =
  | "cbc"
  | "lipid"
  | "liver"
  | "kidney"
  | "thyroid"
  | "diabetes"
  | "vitamins"
  | "minerals"
  | "electrolytes"
  | "iron"
  | "cardiac"
  | "inflammation"
  | "urine"
  | "hormones"
  // FIXES5 Part B — tumour markers get their OWN pillar, not "hormones": these
  // tests share a category standard (C1–C6) and must not sit under an unrelated
  // panel where their calm, cited framing would be lost.
  | "tumour"
  // NIGHT23 Task 13 — coagulation panel (PT, INR, aPTT, D-dimer).
  | "coagulation";

export interface Source {
  body: string;
  detail: string;
  year?: string;
  /**
   * Content V2 (Phase 5): the full document title. Historically `detail` already
   * carried the document title/description, so `document` is optional here for
   * backward compatibility with the ~200 existing Source objects; the renderer
   * prefers `document` when present and falls back to `detail`. For the NEW
   * content-V2 citation fields (foodSources / groupRanges / comparedWith / the
   * purpose sources) a non-empty `document` is REQUIRED and enforced by
   * verify-content.ts — see the CitationRef note below.
   */
  document?: string;
  /**
   * Content V2 (Phase 5): a VERIFIED absolute https URL. Present ONLY when the
   * link has been fetched and confirmed to resolve to the cited document. A
   * fabricated URL is worse than none — verify-content.ts asserts any url here is
   * a well-formed absolute https URL, and the citation phase fetches a sample.
   */
  url?: string;
}

/**
 * A citation reference for Content-V2 authored fields. Structurally it is a
 * `Source`, but by contract (enforced in verify-content.ts) every CitationRef
 * used on a foodSources / groupRanges / comparedWith / purpose citation MUST
 * carry a non-empty `document` (the full document title) and, where a `url` is
 * given, it MUST be a verified absolute https URL.
 *
 * Kept as an alias of `Source` (rather than a stricter standalone interface) so
 * the existing CitationRef consumers — content/parameters/value-bands.ts and
 * lib/units.ts, which author `{ body, detail, year }` band/unit sources — keep
 * compiling unchanged. The document-required guarantee is a verifier contract on
 * the new fields, not a compile-time constraint on every legacy band source.
 */
export type CitationRef = Source;

/**
 * A calm, cited note shown beneath the reference range on the results card AND
 * the parameter page, for parameters where the printed range means DIFFERENT
 * things for different people (e.g. HbA1c: the printed interval is the
 * non-diabetic reference, but a person already living with diabetes has an
 * individual target the doctor sets). It states factual context ONLY — never a
 * diagnosis, never the reader's target. Rendered as muted text with an info
 * icon; never red.
 */
export interface RangeContext {
  /** Plain-language, S1–S8, ≤4 sentences. May carry inline [Body, year] markers. */
  note: string;
  /** The bodies behind the note (≥1). */
  sources: Source[];
}

/**
 * Day 8 — one exact-value band for a parameter (e.g. "Prediabetes range").
 * Bands are authored ONLY where a real, citable banding exists; parameters
 * without an authoritative banding render an honest fallback instead. Every
 * band MUST name the body that defines it (T3 — every number is cited).
 */
export interface ValueBand {
  label: string; // "Prediabetes range", "Mild low", "At target"
  low: number | null; // null = open-ended below
  high: number | null; // null = open-ended above
  unit: string;
  /** The exact numbers users search, all inside [low, high]. */
  commonValues: string[];
  /** Informational only — no diagnosis, no drug names, no dosages. */
  whatItMeans: string;
  /** Uncapped, ordered-by-importance questions (Day-7 rule). */
  discussWithDoctor: string[];
  /** REQUIRED — the body defining this band. */
  source: CitationRef;
  sex?: "male" | "female" | "any";
  ageBand?: string;
  /** True only for a genuine critical/panic band (allows red styling). */
  critical?: boolean;
}

/** A named set of bands (sex/age-scoped) rendered as one table. */
export interface ValueBandSet {
  /** Optional heading, e.g. "Women", "Men", "Adults". */
  scopeLabel?: string;
  sex?: "male" | "female" | "any";
  ageBand?: string;
  bands: ValueBand[];
}

/** Raw authored fact for one parameter (shape of the facts/*.json objects). */
export interface ParameterFact {
  canonical: string;
  panel: PanelKey;
  extraPanels?: PanelKey[];
  unit: string;
  sampleType: "blood" | "urine" | "stool";
  aka: string[];
  layTerm: string;
  /**
   * Day 7 (S2): one plain sentence, no numbers, no parentheses, ≤20 words,
   * stating what this thing does in the body. Opens every parameter page.
   */
  inPlainWords: string;
  /**
   * Review Batch 1 (Phase 2): an optional warm, one-or-two-sentence
   * acknowledgment shown before the first H2 — it names why the reader is here
   * ("That column of numbers can look confusing…") without gushing. Held to the
   * S1–S8 plain-language standard like every other prose field.
   */
  openingNote?: string;
  whatItIs: string;
  whyTested: string;
  /**
   * Duplication fix: an answer-first opening rendered as the page lede. It MUST
   * be distinct from inPlainWords, whatItIs AND whyTested (≤3 shared consecutive
   * words each) so the lede never repeats the "What is…"/"Why is… tested?"
   * sections below it. Authored centrally in content/parameters/answer-ledes.ts
   * (keyed by canonical); optional on the raw fact for a per-fact override.
   */
  answerLede?: string;
  /** Day 7: direction is derived centrally from content/parameters/directions.ts
   *  (DEFAULT "balance"), so these are optional on the raw fact. */
  direction?: Direction;
  directionExplanation?: string;
  directionSource?: Source;
  hasIndiaRange: boolean;
  rangeIndia: string;
  rangeGlobal: string;
  /**
   * For tests with no single numeric adult range (qualitative results, calculated
   * indices, lab- or method-specific cut-offs): the sentence shown in the answer
   * block and range FAQ instead of "a typical adult range is …".
   */
  rangeNote?: string;
  primarySource: Source;
  extraSources?: Source[];
  highMeans: string;
  lowMeans: string;
  /** Dec 2026 — "get help now" signs for acute markers (heart, sepsis, early
   *  pregnancy), shown in its own box. Based on NHS emergency guidance. */
  urgentHelp?: string;
  /** 29 Dec 2026 — "cutoff" when the range fact is a positive/negative or
   *  decision cut-off (Widal, ASO, FIB-4…), not a normal range: the page then
   *  says "cut-off" instead of "normal range". */
  rangeKind?: "cutoff";
  factors: string[];
  indiaContext?: string;
  /** Day 7: authored, grouped, uncapped doctor questions (optional override). */
  questionGroups?: QuestionGroup[];
  /**
   * Extra authored FAQ pairs appended after the derived ones (OVERNIGHT2 Task 5 —
   * the "Is X a cancer marker?" pair on the tumour markers). Rendered and emitted
   * in FAQPage JSON-LD like any other FAQ.
   */
  extraFaqs?: Faq[];
  /**
   * Optional cited note for parameters whose reference range means different
   * things for different people (see RangeContext). Authored centrally in
   * content/parameters/range-context.ts; optional per-fact override here.
   */
  rangeContext?: RangeContext;
  relatedParameterCanonicals?: string[];
  relatedArticleSlugs?: string[];
  // --- Day 8 additions (all optional on the raw fact) ----------------------
  /** Publish gating; default 'production'. 'staging' hides from prod build. */
  publishEnv?: "staging" | "production";
  /** Exact-value bands (Phase 1) — authored only where a citable banding exists. */
  valueBandSets?: ValueBandSet[];
  /** SEO keyword targeting (Phase 0.6). Defaults derived from canonical. */
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  /**
   * GSC-targeted meta title override. When present, replaces the generated
   * title for the page <title> and OG title. Must be ≤60 characters and
   * follow the plain-language standard. Does NOT affect the H1.
   */
  metaTitle?: string;
  /**
   * GSC-targeted title override. Unlike metaTitle, this replaces the generated
   * title everywhere it is used (page <title>, OG title and the H1).
   */
  titleOverride?: string;
  /** Bypass buildMeta() entirely. Use only when the generated description misses the target keyword. 120–160 chars. */
  metaOverride?: string;
  /** Phase 3 — the governing body named in the title/H1/meta, e.g. "ADA". */
  sourceInTitle?: { bodies: string[] };
  /**
   * Batch 2, Phase 2 — founder review state. Defaults to true in the generator
   * (all current parameters are reviewed); a future fact may set false to ship
   * as a draft (banner shows in staging, still suppressed in production).
   */
  reviewed?: boolean;
  /** NIGHT23 Group D — when true, the generated page is noindex + out of the
   *  sitemap (Task 5 machinery). Set on tumour-marker facts. */
  reviewPending?: boolean;

  // --- Content V2 (Phase 2–6): the "so what?" layer -------------------------
  /**
   * Phase 2 — why this matters to the reader (the "so what?" answer). 2–4
   * sentences: what it DOES in the body, WHY a doctor orders it, and what it
   * connects to that a person cares about. MUST be distinct from inPlainWords,
   * answerLede, whatItIs and whyTested (≤3 shared consecutive words each) and
   * carry ≥1 inline [Body, year] citation. Required — enforced by verify-content.
   */
  purpose?: string;
  /** Phase 2 — one simple, literal analogy. Omit if none is honest. */
  analogy?: string;
  /** Phase 3 — mechanism only, never prediction. Omit if not citable. */
  consequencesHigh?: string;
  consequencesLow?: string;
  /** Phase 4 — food sources, India and international. Omit where not meaningful. */
  foodSources?: FoodSources;
  /** Phase 6 — age/sex-specific ranges. Omit unless citable. */
  groupRanges?: GroupRange[];
  /** Phase 2 — confusable counterpart, e.g. hs-CRP for CRP. */
  comparedWith?: ComparedWith;

  // --- Tumour markers (FIXES2 Part B) --------------------------------------
  /** Marks a tumour marker — enables the category rules (C1–C6) + the banner. */
  isTumourMarker?: boolean;
  /**
   * C1 — what the marker CANNOT tell you. The FIRST substantive thing on the
   * page, before purpose/mechanism: the most reassuring and most honest thing.
   * Required on a tumour marker; held to S1–S8 and carries ≥1 [citation].
   */
  cannotTellYou?: string;
  /** C2 — benign causes FIRST, each cited. Non-empty on a tumour marker. */
  benignCauses?: Array<{ cause: string; source: CitationRef }>;
  /** C2 — serious causes, each cited, understand/explain framing (never diagnostic). */
  seriousCauses?: Array<{ cause: string; source: CitationRef }>;
  /** C3 — a single reading without context is incomplete; trends matter more. */
  trendNote?: string;
  /**
   * Session 3 Task 6 — an evidence-backed lifestyle note (1–2 sentences) with a
   * named source. Only where strong evidence exists from a named body; never
   * prescriptive; never set for parameters where lifestyle evidence is weak or
   * complex (thyroid, kidney, most CBC). Usually supplied centrally.
   */
  lifestyleNote?: string;
  lifestyleSource?: CitationRef;
  /** Session 4 Tasks 4/5 — per-fact overrides (usually supplied centrally). */
  medicationNote?: string;
  medicationSource?: CitationRef;
  timeContext?: string;
  timeContextSource?: CitationRef;
  familyContext?: string;
  familyContextSource?: CitationRef;
  /**
   * SEO Sprint Task 6 — multi-section deep content targeting high-volume query
   * clusters (e.g. the 86-query A1C cluster at positions 25–79). Each section
   * renders as an H2 + paragraph between the timeContext and FAQ blocks.
   * Authored only where a large, coherent query cluster exists and the existing
   * fields don't cover the intent.
   */
  deepContent?: Array<{ heading: string; body: string }>;
}

export interface Faq {
  q: string;
  a: string;
}

// --- Content V2 authored structures (Phase 2–6) -----------------------------

/** Food sources for a nutrient — India and international, each cited (Phase 4). */
export interface FoodSources {
  /** Indian foods a reader here recognises, cited to ICMR-NIN IFCT. Foods only. */
  indian?: { foods: string; source: CitationRef };
  /** International foods, cited to USDA FoodData Central / EFSA. Foods only. */
  international?: { foods: string; source: CitationRef };
}

/** One age/sex/life-stage-specific reference range, cited (Phase 6). */
export interface GroupRange {
  group: string; // "Children 1–18", "Pregnancy", "Adults 65+", "Men", "Women"
  range: string;
  source: CitationRef;
}

/** A confusable counterpart page + the plain-language difference, cited (Phase 2). */
export interface ComparedWith {
  slug: string; // slug of the counterpart parameter (e.g. "hs-crp" for "CRP")
  difference: string;
  source: CitationRef;
}

/** Fully-expanded page content consumed by the route + tests. */
export interface ParameterPageContent {
  canonical: string;
  slug: string;
  /**
   * NIGHT1 Task 5 — when true, the page (and all 9 language variants) is served
   * with robots noindex and excluded from the sitemap, while REMAINING in the
   * taxonomy (llms.txt) and fully navigable/followed. A per-page review switch for
   * freshly-added content before its human review pass. Ships unset (indexed) on
   * every page; default/absent = indexed.
   */
  reviewPending?: boolean;
  /** NIGHT1B task-9 — body-system taxonomy (many-to-many). Exactly one primary
   *  (breadcrumb + canonical grouping); zero or more secondaries (cross-listing).
   *  Attached in generate() from content/systems/taxonomy.ts. */
  primarySystem: string;
  secondarySystems: string[];
  group: string; // display group (from panel)
  panel: PanelKey;
  panels: PanelKey[]; // primary + extra
  sampleType: "blood" | "urine" | "stool";
  unit: string;
  layTerm: string;
  title: string;
  metaDescription: string;
  keywords: string[];
  alsoKnownAs: string[];
  inPlainWords: string;
  /** Phase 2 — optional warm acknowledgment rendered before the first H2. */
  openingNote?: string;
  /** Answer-first page lede — distinct from inPlainWords/whatItIs/whyTested. */
  answerLede: string;
  /**
   * Session 2 Task 1 — the 60–90-word answer-first block rendered at the very top
   * of the page (before the H1 context). Assembled DETERMINISTICALLY from already
   * cited data (name, aliases, range, citation, direction) — no model, no invented
   * figure. Answers the most common question immediately and carries the range's
   * source inline, so it is the most extractable/citable text on the page. Stays on
   * the factual side of the T2 line: never a diagnosis, never a condition inferred.
   */
  answerBlock: string;
  whatItIs: string;
  whyItMatters: string;
  whyTested: string;
  direction: Direction;
  directionExplanation: string;
  directionSource?: Source;
  normalRange: { india: string; global: string; note: string };
  /** See ParameterFact.rangeKind. */
  rangeKind?: "cutoff";
  /** Optional cited context shown beneath the range (see RangeContext). */
  rangeContext?: RangeContext;
  hasIndiaRange: boolean;
  highMeans: string;
  lowMeans: string;
  urgentHelp?: string;
  factorsAffecting: string[];
  indiaContext?: string;
  /** Day 7: grouped, uncapped doctor questions (replaces questionsForDoctor). */
  questionGroups: QuestionGroup[];
  faqs: Faq[];
  relatedArticleSlugs: string[];
  relatedParameterCanonicals: string[];
  sources: Source[];
  citation: string;
  lastReviewed: string;
  reviewed: boolean;
  // --- Day 8 -----------------------------------------------------------------
  publishEnv?: "staging" | "production";
  /** Exact-value bands (Phase 1). Undefined = render the honest fallback. */
  valueBandSets?: ValueBandSet[];
  primaryKeyword: string;
  secondaryKeywords: string[];
  /** Phase 3 — bodies named in the title when one genuinely governs thresholds. */
  sourceInTitle?: { bodies: string[] };
  // --- Content V2 (Phase 2–6) ------------------------------------------------
  /** Phase 2 — the "so what?" answer. Always present on a generated page. */
  purpose: string;
  analogy?: string;
  consequencesHigh?: string;
  consequencesLow?: string;
  foodSources?: FoodSources;
  groupRanges?: GroupRange[];
  comparedWith?: ComparedWith;
  // --- Tumour markers (FIXES2 Part B) — see TumourMarkerContent below. -------
  isTumourMarker?: boolean;
  cannotTellYou?: string;
  benignCauses?: Array<{ cause: string; source: CitationRef }>;
  seriousCauses?: Array<{ cause: string; source: CitationRef }>;
  trendNote?: string;
  /** Session 3 Task 6 — evidence-backed lifestyle note + its named source. */
  lifestyleNote?: string;
  lifestyleSource?: CitationRef;
  /** Session 4 Task 4 — factors (medications/supplements/timing) that can affect
   * this test. Educational and non-prescriptive; names the interfering agent so a
   * reader can mention it to their doctor. Cited. */
  medicationNote?: string;
  medicationSource?: CitationRef;
  /** Session 4 Task 5 — how quickly this typically changes, + a family-context
   * note. Both cited, both never a prognosis or a genetic diagnosis. */
  timeContext?: string;
  timeContextSource?: CitationRef;
  familyContext?: string;
  familyContextSource?: CitationRef;
  /** SEO Sprint Task 6 — deep content sections (H2 + paragraph) targeting high-volume
   * query clusters, rendered between timeContext and the FAQ block. */
  deepContent?: Array<{ heading: string; body: string }>;
}

/**
 * The exact category banner (C4) — more conservative than the standard
 * disclaimer. Shared by the banner component and the verifier so the string can
 * never drift. Rendered with an information icon, never the critical-red token.
 */
export const TUMOUR_MARKER_BANNER =
  "Tumour marker results are complex. This page explains what the test measures — your doctor or specialist interprets your result in full clinical context, alongside your history and other tests.";

/**
 * The honest no-band fallback for a tumour marker with no citable numeric band.
 * Most of the 21 markers have no clean uncaveated band; where true, we say so and
 * point to the reader's own printed range rather than invent a threshold.
 */
export const TUMOUR_MARKER_NO_BAND =
  "There is no single normal value for this marker that applies to everyone. Read your result against the reference range printed on your own report, and discuss it with your doctor.";

/**
 * A tumour marker page — the standard page PLUS the category fields (C1–C3). The
 * generator sets isTumourMarker:true and populates cannotTellYou/benignCauses/
 * seriousCauses/trendNote from the fact. verify-content enforces the C1–C6 rules.
 */
export interface TumourMarkerContent extends ParameterPageContent {
  isTumourMarker: true;
  cannotTellYou: string;
  benignCauses: Array<{ cause: string; source: CitationRef }>;
  seriousCauses: Array<{ cause: string; source: CitationRef }>;
  trendNote: string;
}

/** Narrow a page to a tumour marker (both at compile time and at runtime). */
export function isTumourMarkerPage(
  p: ParameterPageContent,
): p is TumourMarkerContent {
  return p.isTumourMarker === true;
}

export interface PanelDef {
  key: PanelKey;
  slug: string; // /parameters/panels/<slug>
  name: string; // display / group name
  layTitle: string; // H1 layman phrasing
  blurb: string; // 1–2 sentence description
  whatItMeasures: string;
  whyOrdered: string;
}

/** Panel display order + pillar metadata. */
export const PANELS: PanelDef[] = [
  {
    key: "cbc",
    slug: "cbc",
    name: "Complete Blood Count (CBC)",
    layTitle: "Complete Blood Count (CBC) blood test",
    blurb:
      "The CBC counts the cells in your blood — red cells, white cells and platelets — and is one of the most commonly ordered blood tests.",
    whatItMeasures:
      "A CBC measures the number, size and make-up of red blood cells, white blood cells and platelets, along with indices like MCV, MCH and RDW that describe your red cells in more detail.",
    whyOrdered:
      "It is ordered as a general health check, to look into tiredness, infection, bruising or bleeding, and to follow many long-term conditions over time.",
  },
  {
    key: "lipid",
    slug: "lipid",
    name: "Lipid Profile",
    layTitle: "Lipid profile (cholesterol) blood test",
    blurb:
      "The lipid profile measures the fats in your blood — total, LDL and HDL cholesterol, triglycerides and related markers — used to understand cardiovascular risk.",
    whatItMeasures:
      "A lipid profile measures total cholesterol, LDL, HDL, VLDL and triglycerides, and often ratios and advanced markers such as non-HDL cholesterol, ApoB and Lipoprotein(a).",
    whyOrdered:
      "It is ordered to understand long-term heart and blood-vessel risk, which is especially relevant for South Asians who tend to develop cardiovascular disease earlier.",
  },
  {
    key: "liver",
    slug: "liver",
    name: "Liver Function",
    layTitle: "Liver function test (LFT) blood test",
    blurb:
      "Liver function tests measure enzymes and proteins that reflect how the liver is working and whether liver cells are stressed.",
    whatItMeasures:
      "An LFT measures enzymes (ALT, AST, ALP, GGT), bilirubin, and proteins (total protein, albumin, globulin) that together describe liver health.",
    whyOrdered:
      "It is ordered to look into fatty liver, the effect of alcohol or medication, jaundice, and to monitor known liver conditions.",
  },
  {
    key: "kidney",
    slug: "kidney",
    name: "Kidney Function",
    layTitle: "Kidney function test (KFT/RFT) blood test",
    blurb:
      "Kidney function tests measure waste products and filtration markers that reflect how well your kidneys are clearing the blood.",
    whatItMeasures:
      "A KFT measures creatinine, urea, uric acid and the calculated eGFR, sometimes with cystatin C, to estimate kidney filtration.",
    whyOrdered:
      "It is ordered to check kidney health, follow diabetes or high blood pressure, and review hydration and medication effects.",
  },
  {
    key: "thyroid",
    slug: "thyroid",
    name: "Thyroid",
    layTitle: "Thyroid function test blood test",
    blurb:
      "Thyroid tests measure the hormones and signals that control your metabolism, starting with TSH.",
    whatItMeasures:
      "A thyroid profile measures TSH, T3 and T4 (total and free), and sometimes thyroid antibodies such as Anti-TPO.",
    whyOrdered:
      "It is ordered to look into tiredness, weight change, and other symptoms, and to follow an underactive or overactive thyroid.",
  },
  {
    key: "diabetes",
    slug: "diabetes",
    name: "Diabetes",
    layTitle: "Sugar (diabetes) blood test",
    blurb:
      "Diabetes tests measure blood sugar now and on average, to understand how your body handles glucose.",
    whatItMeasures:
      "This group measures fasting, post-meal and random glucose, HbA1c (average sugar), and markers of insulin such as fasting insulin, HOMA-IR and C-peptide.",
    whyOrdered:
      "It is ordered to check blood-sugar control and to follow prediabetes or diabetes over time.",
  },
  {
    key: "vitamins",
    slug: "vitamins",
    name: "Vitamins",
    layTitle: "Vitamin blood tests",
    blurb:
      "Vitamin tests measure levels of key vitamins — vitamin D and B12 are among the most commonly checked in India.",
    whatItMeasures:
      "These tests measure vitamins such as D (25-OH), B12, folate and others that support bones, nerves and blood cells.",
    whyOrdered:
      "They are ordered to look into tiredness, bone symptoms or nerve symptoms, and because deficiencies are common in Indian diets.",
  },
  {
    key: "minerals",
    slug: "minerals",
    name: "Minerals",
    layTitle: "Mineral blood tests",
    blurb:
      "Mineral tests measure calcium, magnesium, phosphorus and trace minerals that support bones, nerves and many body processes.",
    whatItMeasures:
      "These tests measure calcium (total and ionised), magnesium, phosphorus and trace minerals such as zinc and copper.",
    whyOrdered:
      "They are ordered alongside bone, kidney and nutrition assessments and to review certain symptoms.",
  },
  {
    key: "electrolytes",
    slug: "electrolytes",
    name: "Electrolytes",
    layTitle: "Electrolyte blood test",
    blurb:
      "Electrolyte tests measure the salts — sodium, potassium, chloride and bicarbonate — that keep fluid balance, nerves and the heart working.",
    whatItMeasures:
      "An electrolyte panel measures sodium, potassium, chloride and bicarbonate, and can include the anion gap and osmolality.",
    whyOrdered:
      "It is ordered to check hydration, kidney function, and the effect of medications on the body's salt balance.",
  },
  {
    key: "iron",
    slug: "iron",
    name: "Iron Studies",
    layTitle: "Iron studies blood test",
    blurb:
      "Iron studies measure the iron in your blood and your body's iron stores, used to understand iron-deficiency and overload.",
    whatItMeasures:
      "Iron studies measure serum iron, ferritin (stores), TIBC/UIBC and transferrin saturation.",
    whyOrdered:
      "They are ordered to look into anaemia, tiredness and hair loss, and are especially relevant given how common iron deficiency is in India.",
  },
  {
    key: "cardiac",
    slug: "cardiac",
    name: "Cardiac Markers",
    layTitle: "Heart (cardiac) marker blood tests",
    blurb:
      "Cardiac markers are blood tests that reflect heart-muscle stress, strain or long-term cardiovascular risk.",
    whatItMeasures:
      "This group measures markers such as troponin, CK-MB, NT-proBNP, hs-CRP and homocysteine.",
    whyOrdered:
      "They are ordered in urgent heart assessments and to understand longer-term cardiovascular risk.",
  },
  {
    key: "inflammation",
    slug: "inflammation",
    name: "Inflammation",
    layTitle: "Inflammation blood tests",
    blurb:
      "Inflammation markers rise when the body is responding to infection, injury or an autoimmune process.",
    whatItMeasures:
      "These tests measure markers such as CRP, ESR and procalcitonin that increase with inflammation.",
    whyOrdered:
      "They are ordered to gauge whether inflammation is present and to follow its course over time.",
  },
  {
    key: "urine",
    slug: "urine",
    name: "Urine (Urinalysis)",
    layTitle: "Urine test (urine routine / urinalysis)",
    blurb:
      "A urine routine examines the physical, chemical and microscopic make-up of urine to reflect kidney, urinary-tract and metabolic health.",
    whatItMeasures:
      "Urinalysis measures pH, specific gravity, protein, glucose, ketones, blood, leukocyte esterase, nitrite and microscopic cells and casts.",
    whyOrdered:
      "It is ordered to look into urinary symptoms, check the kidneys, and follow conditions such as diabetes.",
  },
  {
    key: "hormones",
    slug: "hormones",
    name: "Hormones",
    layTitle: "Hormone blood tests",
    blurb:
      "Hormone tests measure the chemical messengers that regulate reproduction, stress, growth and metabolism.",
    whatItMeasures:
      "This group measures reproductive hormones (testosterone, estradiol, LH, FSH), and others such as prolactin, cortisol and PTH.",
    whyOrdered:
      "They are ordered to look into fertility, menstrual changes, and other hormone-related symptoms.",
  },
  {
    key: "tumour",
    slug: "tumour-markers",
    name: "Tumour Markers",
    layTitle: "Tumour marker blood tests",
    blurb:
      "Tumour markers are substances a lab can measure in blood. A raised marker usually has an ordinary, non-cancer cause, and no marker on its own can confirm or rule out cancer — a doctor reads it in full clinical context.",
    whatItMeasures:
      "This group measures proteins and other substances — such as CEA, CA 19-9, AFP, CA 15-3 and CA-125 — that can rise with certain conditions. Many everyday things raise them, so a single value is only part of the picture.",
    whyOrdered:
      "They are most often ordered to follow a known condition over time, or to help a specialist alongside an examination, imaging and other tests — rarely to screen a person with no symptoms. The trend across several readings matters more than one result.",
  },
  {
    key: "coagulation",
    slug: "coagulation",
    name: "Coagulation Panel",
    layTitle: "Coagulation (clotting) blood tests",
    blurb:
      "The coagulation panel measures how your blood forms clots — tests like PT, INR, aPTT and D-dimer that describe different parts of the clotting process.",
    whatItMeasures:
      "It measures the time blood takes to clot along different pathways (PT and aPTT), the standardised INR derived from PT, and D-dimer, a fragment left after a clot breaks down.",
    whyOrdered:
      "It is ordered before some procedures, to look into unusual bleeding or bruising, to monitor certain medicines, or when a clot is being considered — always read alongside the clinical picture.",
  },
];

export const PANEL_BY_KEY: Record<PanelKey, PanelDef> = PANELS.reduce(
  (acc, p) => {
    acc[p.key] = p;
    return acc;
  },
  {} as Record<PanelKey, PanelDef>,
);
