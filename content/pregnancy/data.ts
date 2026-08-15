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
import type { Source, Faq } from "@/content/parameters/types";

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
  whenInSchedule: string;
  whatItIs: string;
  whyInPregnancy: string;
  trimesterRanges: TrimesterRange[];
  noRangeNote: string;
  discussWithObstetrician: string;
  faqs: Faq[];
  sources: Source[];
  relatedParameterSlug: string;
  lastReviewed: string;
  reviewed: boolean;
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
    lastReviewed: LAST_REVIEWED,
    reviewed: false,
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

export const TRIMESTER_LABELS: Record<Trimester, string> = {
  1: "First trimester",
  2: "Second trimester",
  3: "Third trimester",
};
