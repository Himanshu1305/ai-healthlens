/**
 * content/pregnancy/data.ts — antenatal (pregnancy) test content.
 *
 * Pregnancy is in-domain but treated MORE conservatively than any other content:
 * every page carries a prominent obstetrician-first line (enforced in the page
 * template), reassurance phrasing that could delay care is banned (asserted in
 * tests + verify-content), and trimester-specific ranges are shown ONLY where
 * genuinely published, each with its named source.
 *
 * Raw facts are authored in ./facts.json and expanded deterministically here.
 */
import facts from "./facts.json";
import type { Source, Faq, FoodSources } from "@/content/parameters/types";
import type { QuestionGroup } from "@/lib/types";

export type Trimester = 1 | 2 | 3;

export interface TrimesterRange {
  trimester: Trimester;
  range: string;
  source: Source;
}

export interface PregnancyTest {
  canonical: string;
  slug: string;
  layTerm: string;
  title: string;
  metaDescription: string;
  keywords: string[];
  trimesters: Trimester[];
  /** Day 8 (Phase 0.6): SEO keyword targeting. */
  primaryKeyword: string;
  secondaryKeywords: string[];
  whenInSchedule: string;
  whatItIs: string;
  whyInPregnancy: string;
  trimesterRanges: TrimesterRange[];
  noRangeNote: string;
  discussWithObstetrician: string;
  faqs: Faq[];
  sources: Source[];
  relatedParameterSlug: string;
  /** Day 7: grouped, uncapped questions for the obstetrician. */
  questionGroups: QuestionGroup[];
  lastReviewed: string;
  reviewed: boolean;

  // --- Content V2 (Phase 6): the "so what?" layer, held to the SAME contract as
  //     the parameter pages but under the STRICTER pregnancy safety framing. ----
  /**
   * Why this test matters in pregnancy (the "so what?" answer). 2–4 sentences,
   * S1–S8, distinct from whatItIs/whyInPregnancy, with ≥1 inline [Body, year]
   * citation. Required on every pregnancy page — enforced by verify-content.
   */
  purpose: string;
  /** One simple, honest analogy. Omit where none is honest. */
  analogy?: string;
  /** Mechanism only, never prediction (T7). Omit where not citable/meaningful. */
  consequencesHigh?: string;
  consequencesLow?: string;
  /** Food sources, India (ICMR-NIN) + international (USDA). Foods only, no doses.
   *  Omitted where the section would need a supplement dose (T4). */
  foodSources?: FoodSources;
}

interface PregnancyFact {
  canonical: string;
  slug: string;
  layTerm: string;
  trimesters: number[];
  whenInSchedule: string;
  whatItIs: string;
  whyInPregnancy: string;
  trimesterRanges: {
    trimester: number;
    range: string;
    sourceBody: string;
    sourceDetail: string;
    sourceYear?: string | number;
  }[];
  noRangeNote: string;
  discussWithObstetrician: string;
  primarySource: Source;
  extraSources?: Source[];
  faqs: Faq[];
  relatedParameterSlug: string;
  // --- Content V2 (Phase 6) — optional on the raw fact. ----------------------
  purpose?: string;
  analogy?: string;
  consequencesHigh?: string;
  consequencesLow?: string;
  foodSources?: FoodSources;
}

const LAST_REVIEWED = "2026-08-16";

/** The obstetrician-first safety line shown at the top of every pregnancy page. */
export const OBSTETRICIAN_LINE =
  "Informational only. Antenatal results should always be discussed with your obstetrician, who interprets them for your specific pregnancy.";

export const PREGNANCY_PILLAR_INTRO =
  "Pregnancy comes with a fixed schedule of blood tests, and some values are read against different, trimester-specific ranges. Common findings like anaemia and gestational diabetes are exactly what this testing is designed to catch early — both are common and manageable, and your obstetrician will guide what happens next.";

function clampMeta(s: string): string {
  let out = s.replace(/\s+/g, " ").trim();
  if (out.length > 155) {
    out = out.slice(0, 154).replace(/[\s,;:]+\S*$/, "").trim();
    if (!/[.!?]$/.test(out)) out += "…";
  }
  return out;
}

function normYear(y?: string | number): string | undefined {
  return y === undefined || y === null ? undefined : String(y);
}

/** Obstetrician-directed grouped questions for one antenatal test. */
function buildPregnancyQuestionGroups(f: PregnancyFact): QuestionGroup[] {
  return [
    {
      group: "about_this_result",
      questions: [
        `What does my ${f.canonical} result mean for me and my baby at this stage of pregnancy?`,
        `Is my ${f.canonical} being read against a pregnancy-specific range?`,
      ],
    },
    {
      group: "what_to_do_next",
      questions: [
        `Based on my ${f.canonical}, is there anything you would suggest I do or change during this pregnancy?`,
      ],
    },
    {
      group: "about_retesting",
      questions: [
        `Will my ${f.canonical} be checked again later in the pregnancy, and if so, when?`,
      ],
    },
    {
      group: "about_the_bigger_picture",
      questions: [
        `How does my ${f.canonical} fit with the rest of my antenatal checks?`,
      ],
    },
  ];
}

function expand(f: PregnancyFact): PregnancyTest {
  const sources = [f.primarySource, ...(f.extraSources ?? [])].map((s) => ({
    body: s.body,
    detail: s.detail,
    year: normYear(s.year),
  }));
  return {
    canonical: f.canonical,
    slug: f.slug,
    layTerm: f.layTerm,
    title: `${f.canonical} in Pregnancy — What It Means`,
    metaDescription: clampMeta(
      `${f.canonical} in pregnancy: ${f.whatItIs} When it's done, ranges where published, and what to discuss with your obstetrician.`,
    ),
    keywords: [
      `${f.layTerm} pregnancy`,
      `${f.canonical} in pregnancy`,
      `${f.canonical} antenatal test`,
    ],
    primaryKeyword: `${f.canonical} in pregnancy`,
    secondaryKeywords: [
      `${f.layTerm} pregnancy`,
      `${f.canonical} antenatal test`,
      `${f.canonical} pregnancy normal range`,
    ],
    trimesters: (f.trimesters as Trimester[]).slice().sort(),
    whenInSchedule: f.whenInSchedule,
    whatItIs: f.whatItIs,
    whyInPregnancy: f.whyInPregnancy,
    trimesterRanges: f.trimesterRanges.map((r) => ({
      trimester: r.trimester as Trimester,
      range: r.range,
      source: {
        body: r.sourceBody,
        detail: r.sourceDetail,
        year: normYear(r.sourceYear),
      },
    })),
    noRangeNote: f.noRangeNote,
    discussWithObstetrician: f.discussWithObstetrician,
    faqs: f.faqs,
    sources,
    relatedParameterSlug: f.relatedParameterSlug,
    questionGroups: buildPregnancyQuestionGroups(f),
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
    // --- Content V2 (Phase 6) ------------------------------------------------
    purpose: (f.purpose ?? "").trim(),
    analogy: f.analogy && f.analogy.trim() ? f.analogy.trim() : undefined,
    consequencesHigh:
      f.consequencesHigh && f.consequencesHigh.trim()
        ? f.consequencesHigh.trim()
        : undefined,
    consequencesLow:
      f.consequencesLow && f.consequencesLow.trim()
        ? f.consequencesLow.trim()
        : undefined,
    foodSources: f.foodSources,
  };
}

export const PREGNANCY_TESTS: PregnancyTest[] = (
  facts as unknown as PregnancyFact[]
).map(expand);

const BY_SLUG = new Map(PREGNANCY_TESTS.map((t) => [t.slug, t]));

export function getPregnancyTest(slug: string): PregnancyTest | null {
  return BY_SLUG.get(slug) ?? null;
}

export function getTestsByTrimester(n: Trimester): PregnancyTest[] {
  return PREGNANCY_TESTS.filter((t) => t.trimesters.includes(n));
}

/** Sibling antenatal tests sharing at least one trimester (cluster links). */
export function getRelatedTests(slug: string, limit = 4): PregnancyTest[] {
  const self = BY_SLUG.get(slug);
  if (!self) return [];
  return PREGNANCY_TESTS.filter(
    (t) => t.slug !== slug && t.trimesters.some((n) => self.trimesters.includes(n)),
  ).slice(0, limit);
}

/** The primary named citation for a test (from its first source). */
export function pregnancyCitation(test: PregnancyTest): string {
  const s = test.sources[0];
  return s ? `[${s.body}${s.year ? `, ${s.year}` : ""}]` : "";
}

export const TRIMESTER_LABELS: Record<Trimester, string> = {
  1: "First trimester",
  2: "Second trimester",
  3: "Third trimester",
};

export const PREGNANCY_PILLAR_FAQS: Faq[] = [
  {
    q: "Which blood tests are done during pregnancy?",
    a: "Antenatal care includes a fixed schedule of tests such as hemoglobin, blood group and Rh, thyroid (TSH), glucose/OGTT for gestational diabetes, iron studies, urine routine, and routine infection screening — the exact set and timing are decided by your obstetrician [WHO, 2016].",
  },
  {
    q: "Do pregnancy blood tests use different reference ranges?",
    a: "Some do. Values such as TSH and thyroid hormones are read against trimester-specific ranges, and glucose thresholds in pregnancy differ from those outside pregnancy [ATA, 2017]. Each test page shows the named source where trimester-specific data exists.",
  },
  {
    q: "Are anaemia and gestational diabetes in pregnancy serious?",
    a: "They are common and manageable, and catching them early is exactly what antenatal testing is designed to do. Your obstetrician will guide what happens next — that is why these results are always discussed with them rather than acted on alone.",
  },
  {
    q: "When in pregnancy are these tests done?",
    a: "Testing follows the antenatal schedule, from a first-trimester booking panel through second-trimester glucose testing to third-trimester checks. Use the trimester views to see what typically happens when.",
  },
];

export function buildTrimesterFaqs(n: Trimester): Faq[] {
  const label = TRIMESTER_LABELS[n].toLowerCase();
  const tests = getTestsByTrimester(n);
  return [
    {
      q: `Which blood tests happen in the ${label}?`,
      a: `In the ${label}, antenatal care commonly includes ${tests
        .slice(0, 6)
        .map((x) => x.canonical)
        .join(", ")}${tests.length > 6 ? ", among others" : ""}. The exact tests and timing are decided by your obstetrician [WHO, 2016].`,
    },
    {
      q: `Are the reference ranges different in the ${label}?`,
      a: `For some tests, yes — thyroid and glucose in particular are read against pregnancy- or trimester-specific ranges [ATA, 2017]. Each test page names its source where trimester-specific data exists.`,
    },
    {
      q: `What should I do with a result in the ${label}?`,
      a: `Bring the full report to your obstetrician, who interprets each value for your specific pregnancy. Antenatal results are always discussed with them rather than acted on alone.`,
    },
    {
      q: `Why are anaemia and gestational diabetes checked in pregnancy?`,
      a: `They are common and manageable, and antenatal testing is designed to catch them early so your obstetrician can guide next steps.`,
    },
  ];
}

/** Pillar + trimester meta descriptions (kept in the 120–155 char SEO window). */
export const PREGNANCY_PILLAR_META =
  "Which pregnancy blood tests happen in each trimester, what they check, the ranges where published, and what to discuss with your obstetrician.";

export function trimesterMetaDescription(n: Trimester): string {
  const label = TRIMESTER_LABELS[n].toLowerCase();
  return `The blood tests typically done in the ${label} of pregnancy, what each one checks, and what to discuss with your obstetrician early.`;
}
