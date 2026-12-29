/**
 * scripts/build-search-index.ts — generates public/search-index.json at build
 * time (prebuild hook) so the client-side site search is entirely static and
 * zero-cost at runtime.
 *
 * Sources: parameter pages, panel pillar pages, learn articles, and static
 * pages. Synonyms are pulled from BOTH the parameter `aka` lists AND the frozen
 * PARAM_ALLOWLIST tokens in lib/pipeline/pii-strip.ts (read as source text — the
 * file is never imported/edited) so lab abbreviations like "Hb", "HGB", "SGPT",
 * "FBS" all resolve to the right page.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import { publishedParameterPages, PANELS } from "@/content/parameters/data";
import { getAllArticles } from "@/content/learn/articles";
import type { SearchEntry } from "@/lib/search/filter";

/** Extract canonical→tokens from the frozen PARAM_ALLOWLIST source text. */
function allowlistTokens(): Map<string, string[]> {
  const src = readFileSync(
    join(REPO_ROOT, "lib/pipeline/pii-strip.ts"),
    "utf8",
  );
  const map = new Map<string, string[]>();
  const re =
    /\{\s*canonical:\s*"([^"]+)",\s*tokens:\s*\[([^\]]*)\]\s*\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    const canonical = m[1];
    const tokens = Array.from(m[2].matchAll(/"([^"]+)"/g)).map((t) => t[1]);
    map.set(canonical, tokens);
  }
  return map;
}

function build(): SearchEntry[] {
  const tokens = allowlistTokens();
  const entries: SearchEntry[] = [];

  for (const p of publishedParameterPages()) {
    const syn = new Set<string>([
      ...(p.alsoKnownAs ?? []),
      ...(tokens.get(p.canonical) ?? []),
      // Day 8: the exact band values ARE the search queries ("6.9" → HbA1c).
      ...(p.valueBandSets ?? []).flatMap((s) =>
        s.bands.flatMap((b) => b.commonValues),
      ),
    ]);
    // Content V2: surface the new sections as long-tail search keywords so
    // "what does vitamin D do in the body" / "foods rich in vitamin D" resolve.
    const contentV2Keywords = [
      p.purpose ? `what does ${p.canonical} do in your body` : "",
      p.foodSources ? `foods rich in ${p.canonical}` : "",
      p.foodSources ? `${p.canonical} rich foods in India` : "",
      p.consequencesLow ? `what happens when ${p.canonical} is low` : "",
      p.consequencesHigh ? `what happens when ${p.canonical} is high` : "",
    ].filter(Boolean);
    entries.push({
      title: p.canonical,
      slug: `/parameters/${p.slug}`,
      type: "parameter",
      keywords: [...p.keywords, ...contentV2Keywords],
      synonyms: Array.from(syn),
      excerpt: p.whatItIs,
    });
  }

  for (const panel of PANELS) {
    entries.push({
      title: panel.name,
      slug: `/parameters/panels/${panel.slug}`,
      type: "panel",
      keywords: [panel.layTitle, `${panel.name} test`],
      synonyms: [panel.key, panel.slug],
      excerpt: panel.blurb,
    });
  }

  for (const a of getAllArticles()) {
    entries.push({
      title: a.title,
      slug: `/learn/${a.category}/${a.slug}`,
      type: "article",
      keywords: a.keywords,
      synonyms: [],
      excerpt: a.description,
    });
  }

  const staticPages: SearchEntry[] = [
    {
      title: "Analyse a lab report online (free)",
      slug: "/analyze",
      type: "page",
      keywords: ["blood test report analyzer", "check lab report online", "analyse lab report", "thyroid report check online"],
      synonyms: ["report analyzer", "report analyser", "lab report checker"],
      excerpt: "Upload a blood test report and get a plain-language explanation of every value, free.",
    },
    {
      title: "Enter your blood test results by hand (free)",
      slug: "/enter-results",
      type: "page",
      keywords: ["enter blood test results online free", "type lab results", "enter lab values"],
      synonyms: ["manual entry", "enter results"],
      excerpt: "No PDF? Type the values from your lab report and get a plain-language explanation.",
    },
    {
      title: "How it works",
      slug: "/how-it-works",
      type: "page",
      keywords: ["how it works", "lab report analysis steps"],
      synonyms: [],
      excerpt: "How your lab report is read, de-identified, and explained.",
    },
    {
      title: "Privacy, and why not just use ChatGPT",
      slug: "/privacy-first",
      type: "page",
      keywords: ["privacy", "chatgpt lab report", "is it safe"],
      synonyms: ["privacy first"],
      excerpt:
        "Exactly what happens to your lab report when you upload it, and how this differs from pasting it into a chatbot.",
    },
    {
      title: "Pregnancy tests",
      slug: "/pregnancy",
      type: "page",
      keywords: ["pregnancy blood tests", "antenatal tests", "trimester tests"],
      synonyms: ["antenatal", "prenatal"],
      excerpt:
        "Which blood tests happen during pregnancy, when in the schedule, and what they check.",
    },
    {
      title: "All lab parameters",
      slug: "/parameters",
      type: "page",
      keywords: ["lab parameters", "blood test values"],
      synonyms: [],
      excerpt: "Plain-language explanations for common lab values.",
    },
    {
      title: "Learn",
      slug: "/learn",
      type: "page",
      keywords: ["learn", "health guides"],
      synonyms: [],
      excerpt: "Guides to understanding your lab results.",
    },
    {
      title: "Pricing",
      slug: "/pricing",
      type: "page",
      keywords: ["pricing", "plans"],
      synonyms: [],
      excerpt: "Plans and pricing.",
    },
    {
      title: "Security",
      slug: "/security",
      type: "page",
      keywords: ["security", "data protection"],
      synonyms: [],
      excerpt: "How your data is protected.",
    },
  ];
  entries.push(...staticPages);

  return entries;
}

function main() {
  const entries = build();
  const out = join(REPO_ROOT, "public", "search-index.json");
  writeFileSync(out, JSON.stringify(entries));
  console.log(`search index: ${entries.length} entries → public/search-index.json`);
}

main();
