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
  | "hormones";

export interface Source {
  body: string;
  detail: string;
  year?: string;
}

/** A citation reference is a named body (+ detail/year). Alias for clarity. */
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
  sampleType: "blood" | "urine";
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
  primarySource: Source;
  extraSources?: Source[];
  highMeans: string;
  lowMeans: string;
  factors: string[];
  indiaContext?: string;
  /** Day 7: authored, grouped, uncapped doctor questions (optional override). */
  questionGroups?: QuestionGroup[];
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
  /** Phase 3 — the governing body named in the title/H1/meta, e.g. "ADA". */
  sourceInTitle?: { bodies: string[] };
  /**
   * Batch 2, Phase 2 — founder review state. Defaults to true in the generator
   * (all current parameters are reviewed); a future fact may set false to ship
   * as a draft (banner shows in staging, still suppressed in production).
   */
  reviewed?: boolean;
}

export interface Faq {
  q: string;
  a: string;
}

/** Fully-expanded page content consumed by the route + tests. */
export interface ParameterPageContent {
  canonical: string;
  slug: string;
  group: string; // display group (from panel)
  panel: PanelKey;
  panels: PanelKey[]; // primary + extra
  sampleType: "blood" | "urine";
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
  whatItIs: string;
  whyItMatters: string;
  whyTested: string;
  direction: Direction;
  directionExplanation: string;
  directionSource?: Source;
  normalRange: { india: string; global: string; note: string };
  /** Optional cited context shown beneath the range (see RangeContext). */
  rangeContext?: RangeContext;
  hasIndiaRange: boolean;
  highMeans: string;
  lowMeans: string;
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
];

export const PANEL_BY_KEY: Record<PanelKey, PanelDef> = PANELS.reduce(
  (acc, p) => {
    acc[p.key] = p;
    return acc;
  },
  {} as Record<PanelKey, PanelDef>,
);
