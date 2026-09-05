/**
 * scripts/assemble-hindi.ts — GROWTH Tasks 6-7. Read the reviewed Gemini output
 * (/tmp/hindi-pages.json) and emit the committed, static content/hi/parameters.ts.
 * Ranges + citations are the FIXED, already-cited facts from the seed (never model
 * numbers). Idempotent — re-runnable from the same JSON.
 */
import { readFileSync, writeFileSync } from "node:fs";

interface Faq { q: string; a: string }
interface GenContent {
  metaDescription: string;
  intro: string;
  whatItMeasures: string;
  lowMeans: string;
  highMeans: string;
  foodsNote?: string;
  faqs: Faq[];
}
interface Seed {
  slug: string; testName: string; h1: string; rangeFact: string; citation: string;
}

// enSlug = the English parameter route (hreflang + link); foodHubSlug for the
// iron-foods section on haemoglobin.
const EN_SLUG: Record<string, string> = {
  hemoglobin: "hemoglobin",
  "vitamin-d": "vitamin-d-25-oh",
  hba1c: "hba1c",
  tsh: "tsh",
  "lipid-profile": "total-cholesterol",
};
const FOOD_HUB: Record<string, string> = { hemoglobin: "iron-rich-foods" };
const LAST_REVIEWED = "2026-09-06";

const raw = JSON.parse(readFileSync("/tmp/hindi-pages.json", "utf8")) as Record<
  string,
  { seed: Seed; content: GenContent }
>;

const q = (s: string) => JSON.stringify(s);

const only = process.argv.slice(2);
const selected = only.length ? Object.entries(raw).filter(([slug]) => only.includes(slug)) : Object.entries(raw);
const entries = selected.map(([slug, { seed, content }]) => {
  const foodsLine = content.foodsNote ? `    foodsNote: ${q(content.foodsNote)},\n` : "";
  const hubLine = FOOD_HUB[slug] ? `    foodHubSlug: ${q(FOOD_HUB[slug])},\n` : "";
  const faqs = content.faqs
    .map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`)
    .join("\n");
  return `  {
    slug: ${q(slug)},
    enSlug: ${q(EN_SLUG[slug])},
    testName: ${q(seed.testName)},
    h1: ${q(seed.h1)},
    metaDescription: ${q(content.metaDescription)},
    intro: ${q(content.intro)},
    whatItMeasures: ${q(content.whatItMeasures)},
    rangeFact: ${q(seed.rangeFact)},
    citation: ${q(seed.citation)},
    lowMeans: ${q(content.lowMeans)},
    highMeans: ${q(content.highMeans)},
${foodsLine}${hubLine}    faqs: [
${faqs}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
  },`;
});

const file = `/**
 * content/hi/parameters.ts — Hindi (Devanagari) parameter pages (GROWTH Tasks 6-7).
 * AUTO-ASSEMBLED by scripts/assemble-hindi.ts from reviewed Gemini output. Simple,
 * conversational Hindi; English test names kept as users search them; every numeric
 * range is the fixed, already-cited fact from the English page (never model output).
 * No health claim, no diagnosis language, no medicine/dose — enforced by
 * tests/growth-hindi.test.ts.
 */
import type { HindiParameterPage } from "@/content/hi/types";

export const HINDI_PARAMETERS: HindiParameterPage[] = [
${entries.join("\n")}
];

export function getHindiParameter(slug: string): HindiParameterPage | null {
  return HINDI_PARAMETERS.find((p) => p.slug === slug) ?? null;
}
`;

writeFileSync("content/hi/parameters.ts", file);
process.stderr.write(`wrote content/hi/parameters.ts (${entries.length} pages)\n`);
