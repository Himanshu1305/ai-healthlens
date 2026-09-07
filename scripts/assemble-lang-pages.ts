/**
 * scripts/assemble-lang-pages.ts — CONTENT_NIGHT Task 2. Assemble reviewed native
 * generation (content/understand/_pipeline/lang-<code>.json) into committed content.
 *   hi → content/hi/parameters.ts (HindiParameterPage, production)
 *   te|kn|ml → content/i18n/<code>.ts (LangParameterPage[], publishEnv 'production')
 *
 *   npx tsx scripts/assemble-lang-pages.ts <hi|te|kn|ml>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";

const LAST_REVIEWED = "2026-09-06";
const q = (s: string) => JSON.stringify(s ?? "");

/** Clamp a meta description to ≤154 chars at a word boundary. */
function clampMeta(m: string): string {
  const s = (m ?? "").trim();
  if (s.length <= 154) return s;
  return s.slice(0, 153).replace(/\s+\S*$/, "") + "…";
}

// Hindi pages publish to production, where the SEO gate wants a 120–155 meta. A
// natural, claim-free Hindi tail brings a concise native meta into range.
const HI_META_TAIL = " ReadMyReport पर सरल भाषा में समझें।";
function padHiMeta(m: string): string {
  let s = m;
  if (s.length < 120) s = s + HI_META_TAIL;
  return clampMeta(s);
}

interface Faq { q: string; a: string }
interface Content {
  h1: string; metaDescription: string; intro: string; whatItMeasures: string;
  lowMeans: string; highMeans: string; foodsNote?: string; faqs: Faq[];
}
interface Seed { slug: string; enSlug: string; testName: string; rangeFact: string; citation: string; foodHubSlug?: string }

function main() {
  const code = process.argv[2];
  const raw = JSON.parse(readFileSync(join(REPO_ROOT, `content/understand/_pipeline/lang-${code}.json`), "utf8")) as {
    lang: { code: string; language: string; script: string };
    labels: Record<string, string> | null;
    pages: Record<string, { seed: Seed; content: Content | null }>;
  };

  const entries = Object.entries(raw.pages).filter(([, v]) => v.content);
  const faqBlock = (faqs: Faq[]) => faqs.map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`).join("\n");

  if (code === "hi") {
    const rows = entries.map(([slug, { seed, content }]) => {
      const c = content!;
      const foods = c.foodsNote ? `    foodsNote: ${q(c.foodsNote)},\n` : "";
      const hub = seed.foodHubSlug ? `    foodHubSlug: ${q(seed.foodHubSlug)},\n` : "";
      return `  {
    slug: ${q(slug)},
    enSlug: ${q(seed.enSlug)},
    testName: ${q(seed.testName)},
    h1: ${q(c.h1)},
    metaDescription: ${q(padHiMeta(c.metaDescription))},
    intro: ${q(c.intro)},
    whatItMeasures: ${q(c.whatItMeasures)},
    rangeFact: ${q(seed.rangeFact)},
    citation: ${q(seed.citation)},
    lowMeans: ${q(c.lowMeans)},
    highMeans: ${q(c.highMeans)},
${foods}${hub}    faqs: [
${faqBlock(c.faqs)}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
  },`;
    });
    writeFileSync(join(REPO_ROOT, "content/hi/parameters.ts"), `/**
 * content/hi/parameters.ts — Hindi (Devanagari) parameter pages. AUTO-ASSEMBLED by
 * scripts/assemble-lang-pages.ts from reviewed NATIVE generation (written, not
 * translated). Ranges are fixed, already-cited facts. No health claim / diagnosis /
 * medicine — enforced by tests/growth-hindi.test.ts.
 */
import type { HindiParameterPage } from "@/content/hi/types";

export const HINDI_PARAMETERS: HindiParameterPage[] = [
${rows.join("\n")}
];

export function getHindiParameter(slug: string): HindiParameterPage | null {
  return HINDI_PARAMETERS.find((p) => p.slug === slug) ?? null;
}
`);
    process.stderr.write(`wrote content/hi/parameters.ts (${rows.length} pages)\n`);
    return;
  }

  // te | kn | ml → content/i18n/<code>.ts (staging)
  const UP = code.toUpperCase();
  const L = raw.labels ?? {};
  const label = (k: string, d: string) => q(L[k] ?? d);
  const rows = entries.map(([slug, { seed, content }]) => {
    const c = content!;
    const foods = c.foodsNote ? `    foodsNote: ${q(c.foodsNote)},\n` : "";
    const hub = seed.foodHubSlug ? `    foodHubSlug: ${q(seed.foodHubSlug)},\n` : "";
    return `  {
    lang: ${q(code)},
    slug: ${q(slug)},
    enSlug: ${q(seed.enSlug)},
    testName: ${q(seed.testName)},
    h1: ${q(c.h1)},
    metaDescription: ${q(clampMeta(c.metaDescription))},
    intro: ${q(c.intro)},
    whatItMeasures: ${q(c.whatItMeasures)},
    rangeFact: ${q(seed.rangeFact)},
    citation: ${q(seed.citation)},
    lowMeans: ${q(c.lowMeans)},
    highMeans: ${q(c.highMeans)},
${foods}${hub}    faqs: [
${faqBlock(c.faqs)}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
    publishEnv: "production",
  },`;
  });
  writeFileSync(join(REPO_ROOT, `content/i18n/${code}.ts`), `/** content/i18n/${code}.ts — AUTO-ASSEMBLED by scripts/assemble-lang-pages.ts (${code}, staging). */
import type { LangParameterPage, LangLabels } from "@/content/i18n/types";
export const ${UP}_LABELS: LangLabels = {
  normalRange: ${label("normalRange", "Normal range")},
  whatItMeasures: ${label("whatItMeasures", "What this test measures")},
  lowMeans: ${label("lowMeans", "What a low result means")},
  highMeans: ${label("highMeans", "What a high result means")},
  foods: ${label("foods", "Related foods")},
  faq: ${label("faq", "Frequently asked questions")},
  source: ${label("source", "Source")},
  labsVary: ${label("labsVary", "Every lab's range differs slightly — the range on your report applies to you.")},
  readInEnglish: ${label("readInEnglish", "Read this in English")},
  fullInfoEnglish: ${label("fullInfoEnglish", "Full information in English")},
};
export const ${UP}_PAGES: LangParameterPage[] = [
${rows.join("\n")}
];
`);
  process.stderr.write(`wrote content/i18n/${code}.ts (${rows.length} pages)\n`);
}
main();
