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
import { DIRECTION_OVERRIDES, balanceExplanation } from "@/content/parameters/directions";

import cbc from "./facts/cbc.json";
import lipidIron from "./facts/lipid-iron.json";
import liverKidney from "./facts/liver-kidney.json";
import thyroidDiabetes from "./facts/thyroid-diabetes.json";
import vitaminsMinerals from "./facts/vitamins-minerals.json";
import cardiacInflammation from "./facts/cardiac-inflammation.json";
import hormones from "./facts/hormones.json";
import urine from "./facts/urine.json";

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
];

/** Article cluster links keyed by canonical (falls back to the how-to-read guide). */
const ARTICLE_LINKS: Record<string, string[]> = {
  "LDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  "HDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  "Total Cholesterol": ["what-does-ldl-cholesterol-mean"],
  Triglycerides: ["what-does-ldl-cholesterol-mean"],
  "VLDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  "Non-HDL Cholesterol": ["what-does-ldl-cholesterol-mean"],
  TSH: ["understanding-your-thyroid-test-tsh"],
  "Total T3": ["understanding-your-thyroid-test-tsh"],
  "Total T4": ["understanding-your-thyroid-test-tsh"],
  "Free T3 (FT3)": ["understanding-your-thyroid-test-tsh"],
  "Free T4 (FT4)": ["understanding-your-thyroid-test-tsh"],
  "Vitamin D (25-OH)": ["why-is-vitamin-d-low-in-indians"],
  Calcium: ["why-is-vitamin-d-low-in-indians"],
};

const DEFAULT_ARTICLE = "how-to-read-your-blood-test-report";

function sampleWord(sampleType: "blood" | "urine"): string {
  return sampleType === "urine" ? "Urine" : "Blood";
}

function clampMeta(s: string): string {
  let out = s.replace(/\s+/g, " ").trim();
  if (out.length > 155) {
    out = out.slice(0, 154).replace(/[\s,;:]+\S*$/, "").trim();
    if (!/[.!?]$/.test(out)) out += "…";
  }
  return out;
}

function buildMeta(f: ParameterFact): string {
  const base = `${f.canonical}: ${f.whatItIs} Normal ranges, what high and low may mean, and questions for your doctor.`;
  return clampMeta(base);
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
  const rangeText = f.hasIndiaRange
    ? `In India a typical adult range is ${f.rangeIndia}. Internationally it is around ${f.rangeGlobal}. ${RANGE_NOTE}`
    : `A typical adult range is around ${f.rangeGlobal}. ${NO_INDIA_RANGE} ${RANGE_NOTE}`;
  return [
    { q: `What is ${f.canonical}?`, a: `${f.whatItIs} ${f.whyTested}` },
    { q: `What is a normal ${f.layTerm} range?`, a: rangeText },
    { q: `What does a high ${f.canonical} result mean?`, a: f.highMeans },
    { q: `What does a low ${f.canonical} result mean?`, a: f.lowMeans },
    {
      q: `What can affect your ${f.canonical} result?`,
      a: `Several everyday factors can influence it, including ${f.factors
        .slice(0, 5)
        .join(", ")}.`,
    },
  ];
}

/**
 * Day 7: grouped, uncapped doctor questions. If a fact authors its own
 * questionGroups, they win (used for the richer, parameter-specific sets from
 * Phase 3). Otherwise a deterministic default is built from the fact — grouped
 * and ordered, never fewer than the pre-Day-7 three questions.
 */
function buildQuestionGroups(f: ParameterFact): QuestionGroup[] {
  if (f.questionGroups && f.questionGroups.length) {
    return f.questionGroups.filter((g) => g.questions.length > 0);
  }
  const lay = f.layTerm.replace(/\s*(test|blood test|count).*$/i, "").trim() || f.canonical;
  const groups: QuestionGroup[] = [
    {
      group: "about_this_result",
      questions: [
        `What does my ${f.canonical} result mean for me specifically, given my age and health?`,
      ],
    },
    {
      group: "what_to_do_next",
      questions: [
        `Could anything I eat, do, or take have affected my ${lay} result?`,
      ],
    },
    {
      group: "about_retesting",
      questions: [
        `Does my ${f.canonical} need to be repeated, and if so, when?`,
      ],
    },
  ];
  return groups.filter((g) => g.questions.length > 0);
}

function normYear(y?: string | number): string | undefined {
  if (y === undefined || y === null) return undefined;
  return String(y);
}

function normSource(s: Source): Source {
  return { body: s.body, detail: s.detail, year: normYear(s.year) };
}

function generate(f: ParameterFact, all: ParameterFact[]): ParameterPageContent {
  const panels: PanelKey[] = [f.panel, ...(f.extraPanels ?? [])];
  const sources = [f.primarySource, ...(f.extraSources ?? [])].map(normSource);
  const primary = sources[0];
  const citation = `[${primary.body}${primary.year ? `, ${primary.year}` : ""}]`;

  const layArticles = ARTICLE_LINKS[f.canonical] ?? [];
  const relatedArticleSlugs = Array.from(
    new Set([...layArticles, DEFAULT_ARTICLE]),
  );

  return {
    canonical: f.canonical,
    slug: slugifyParameter(f.canonical),
    group: PANEL_BY_KEY[f.panel].name,
    panel: f.panel,
    panels,
    sampleType: f.sampleType,
    unit: f.unit,
    layTerm: f.layTerm,
    title: `${f.canonical} — What It Means in Your ${sampleWord(f.sampleType)} Test`,
    metaDescription: buildMeta(f),
    keywords: [
      `${f.layTerm}`,
      `${f.canonical} normal range`,
      `high ${f.canonical} meaning`,
      `${f.canonical} test India`,
    ],
    alsoKnownAs: f.aka ?? [],
    inPlainWords: f.inPlainWords ?? "",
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
    hasIndiaRange: f.hasIndiaRange,
    highMeans: f.highMeans,
    lowMeans: f.lowMeans,
    factorsAffecting: f.factors ?? [],
    indiaContext: f.indiaContext && f.indiaContext.trim() ? f.indiaContext : undefined,
    questionGroups: buildQuestionGroups(f),
    faqs: buildFaqs(f),
    relatedArticleSlugs,
    relatedParameterCanonicals: relatedInPanel(f, all),
    sources,
    citation,
    lastReviewed: LAST_REVIEWED,
    reviewed: false,
  };
}

export const PARAMETER_PAGES: ParameterPageContent[] = FACTS.map((f) =>
  generate(f, FACTS),
);

const BY_SLUG = new Map(PARAMETER_PAGES.map((p) => [p.slug, p]));
const BY_CANONICAL = new Map(PARAMETER_PAGES.map((p) => [p.canonical, p]));

export function getParameterPage(slug: string): ParameterPageContent | null {
  return BY_SLUG.get(slug) ?? null;
}

export function getParameterPageByCanonical(
  canonical: string,
): ParameterPageContent | null {
  return BY_CANONICAL.get(canonical) ?? null;
}

/** Parameters belonging to a panel (includes multi-panel members like ESR). */
export function getParametersByPanel(panel: PanelKey): ParameterPageContent[] {
  return PARAMETER_PAGES.filter((p) => p.panels.includes(panel));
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
  /** Distinct named standards bodies behind the member ranges (citations). */
  sourceBodies: string[];
}

const PANEL_BY_SLUG = new Map(PANELS.map((p) => [p.slug, p]));

export function getPanelPillar(slug: string): PanelPillar | null {
  const def = PANEL_BY_SLUG.get(slug);
  if (!def) return null;
  const members = getParametersByPanel(def.key);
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
    sourceBodies,
  };
}

export const ALL_PANEL_SLUGS: string[] = PANELS.map((p) => p.slug);
