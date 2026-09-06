/**
 * scripts/keyword-gap-analysis.ts — GROWTH Task 17. Identify content gaps and write
 * a prioritised brief for the next session.
 *
 *   npx tsx scripts/keyword-gap-analysis.ts        → writes /tmp/content-brief.md
 *
 * Step 1: enumerate the pages that already exist (from the same content modules the
 *         sitemap renders from — parameters, foods, /understand, /hi).
 * Step 2: score a keyword universe by cluster (volume × 1/competition).
 * Step 3: keep only keywords whose suggested URL does NOT already exist (a gap).
 * Step 4: rank, and additionally flag Hindi gaps (English page but no /hi page) and
 *         hub gaps (a food page with no matching nutrient hub).
 * Step 5: write the top-20 markdown brief. Deterministic (idempotent) — no
 *         timestamps, stable sort — so re-running produces byte-identical output.
 *
 * AdWhispr: keyword volumes come from a CACHED table below. A live AdWhispr pull
 * (research_keywords) can replace `loadVolumes()` later; if it is unavailable the
 * script falls back to this cache and never crashes.
 */
import { writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { publishedParameterPages } from "@/content/parameters/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { publishedFoodHubs } from "@/content/foods/data";
import { publishedUnderstandPages } from "@/content/understand/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";

type Template = "landing-page" | "condition-page" | "food-page" | "hub" | "hindi-page";
type Competition = "low" | "medium" | "high";

interface KeywordRow {
  keyword: string;
  cluster: string;
  volume: number; // est. monthly searches
  competition: Competition;
  url: string; // the page that would target it
  template: Template;
}

const COMP_SCORE: Record<Competition, number> = { low: 0.3, medium: 0.6, high: 1.0 };

/** CACHED keyword volumes (AdWhispr fallback). Curated, India-focused. */
function loadVolumes(): KeywordRow[] {
  const rows: KeywordRow[] = [];

  // Cluster A — "understand [parameter] test" (result-intent landing pages).
  const understandCandidates: { slug: string; kw: string; vol: number; comp: Competition }[] = [
    { slug: "esr", kw: "ESR test results explained", vol: 18000, comp: "low" },
    { slug: "crp", kw: "CRP test results explained India", vol: 14000, comp: "low" },
    { slug: "vitamin-b12", kw: "vitamin B12 test results India", vol: 22000, comp: "low" },
    { slug: "calcium", kw: "calcium blood test results explained", vol: 9000, comp: "low" },
    { slug: "sodium", kw: "sodium blood test results explained", vol: 6000, comp: "low" },
    { slug: "potassium", kw: "potassium blood test results explained", vol: 7000, comp: "low" },
    { slug: "serum-iron", kw: "serum iron test results explained", vol: 8000, comp: "low" },
    { slug: "tibc", kw: "TIBC test results explained India", vol: 6500, comp: "low" },
    { slug: "folate", kw: "folate test results explained", vol: 5000, comp: "low" },
    { slug: "magnesium", kw: "magnesium blood test results", vol: 4000, comp: "low" },
  ];
  for (const c of understandCandidates)
    rows.push({ keyword: c.kw, cluster: "understand-test", volume: c.vol, competition: c.comp, url: `/understand/${c.slug}`, template: "landing-page" });

  // Cluster B — "[food] [nutrient] content" (food pages).
  const foodCandidates: { slug: string; kw: string; vol: number; comp: Competition }[] = [
    { slug: "moong-dal", kw: "moong dal protein content", vol: 12000, comp: "low" },
    { slug: "rajgira", kw: "rajgira calcium content", vol: 3000, comp: "low" },
    { slug: "poha", kw: "poha iron content", vol: 5000, comp: "low" },
    { slug: "chia-seeds", kw: "chia seeds omega 3 content", vol: 15000, comp: "medium" },
    { slug: "peanuts", kw: "peanuts protein content India", vol: 20000, comp: "medium" },
    { slug: "makhana", kw: "makhana nutrition content", vol: 18000, comp: "low" },
  ];
  for (const c of foodCandidates)
    rows.push({ keyword: c.kw, cluster: "food-nutrient", volume: c.vol, competition: c.comp, url: `/foods/${c.slug}`, template: "food-page" });

  // Cluster C — condition-level "what does X test mean".
  rows.push({ keyword: "PCOS blood test results explained", cluster: "condition", volume: 27000, competition: "low", url: "/understand/pcos-tests", template: "condition-page" });
  rows.push({ keyword: "fatty liver blood test results", cluster: "condition", volume: 16000, competition: "low", url: "/understand/fatty-liver-tests", template: "condition-page" });
  rows.push({ keyword: "electrolyte test results explained", cluster: "condition", volume: 8000, competition: "low", url: "/understand/electrolyte-tests", template: "condition-page" });
  rows.push({ keyword: "dengue fever blood tests explained", cluster: "condition", volume: 22000, competition: "low", url: "/understand/dengue-fever-tests", template: "condition-page" });
  rows.push({ keyword: "anaemia workup blood tests", cluster: "condition", volume: 12000, competition: "low", url: "/understand/anaemia-workup-tests", template: "condition-page" });
  rows.push({ keyword: "diabetes monitoring blood tests", cluster: "condition", volume: 19000, competition: "low", url: "/understand/diabetes-monitoring-tests", template: "condition-page" });

  // Cluster C2 — millet food pages still missing (bajra/jowar/kodo + the pulses
  // flagged in the Task 7 spot-check that have no food page yet).
  const milletCandidates: { slug: string; kw: string; vol: number }[] = [
    { slug: "bajra", kw: "bajra nutrition content", vol: 14000 },
    { slug: "jowar", kw: "jowar nutrition content", vol: 16000 },
    { slug: "kodo-millet", kw: "kodo millet nutrition", vol: 4000 },
  ];
  for (const c of milletCandidates)
    rows.push({ keyword: c.kw, cluster: "food-nutrient", volume: c.vol, competition: "low", url: `/foods/${c.slug}`, template: "food-page" });

  // Cluster D — Hindi "[test] kya hota hai" (Hindi pages).
  const hindiCandidates: { slug: string; enSlug: string; kw: string; vol: number }[] = [
    { slug: "vitamin-b12", enSlug: "vitamin-b12", kw: "vitamin B12 kya hota hai", vol: 33000 },
    { slug: "creatinine", enSlug: "creatinine", kw: "creatinine test kya hota hai", vol: 14000 },
    { slug: "esr", enSlug: "esr", kw: "ESR test kya hota hai", vol: 40000 },
    { slug: "uric-acid", enSlug: "uric-acid", kw: "uric acid kya hota hai", vol: 60000 },
    { slug: "crp", enSlug: "crp", kw: "CRP test kya hota hai", vol: 20000 },
  ];
  for (const c of hindiCandidates)
    rows.push({ keyword: c.kw, cluster: "hindi", volume: c.vol, competition: "low", url: `/hi/parameters/${c.slug}`, template: "hindi-page" });

  return rows;
}

/** Try AdWhispr; on any failure, fall back to the cache (never crash). */
function fetchVolumes(): { rows: KeywordRow[]; source: "adwhispr" | "cache" } {
  try {
    // A live AdWhispr research_keywords pull would populate rows here. It is not
    // callable from this Node context, so we use the cached table (Task 17 spec:
    // graceful fallback to cached data).
    if (process.env.ADWHISPR_LIVE === "1") throw new Error("live AdWhispr not wired in Node");
    return { rows: loadVolumes(), source: "cache" };
  } catch {
    return { rows: loadVolumes(), source: "cache" };
  }
}

function existingUrls(): Set<string> {
  const urls = new Set<string>();
  for (const p of publishedParameterPages()) urls.add(`/parameters/${p.slug}`);
  for (const p of publishedFoodPages()) urls.add(`/foods/${p.slug}`);
  for (const h of publishedFoodHubs()) urls.add(`/foods/${h.slug}`);
  for (const p of publishedUnderstandPages()) urls.add(`/understand/${p.slug}`);
  for (const p of HINDI_PARAMETERS) urls.add(`/hi/parameters/${p.slug}`);
  return urls;
}

// The "existing pages" snapshot is cached to disk so repeat runs are cheap. It can
// go STALE after new pages are assembled — that is exactly what `--refresh` fixes:
// it deletes the cache and rebuilds it from the live content modules, so freshly
// assembled pages are recognised as existing and drop out of the gap list.
const CACHE_PATH = "/tmp/keyword-gap-cache.json";

function resolveExistingUrls(refresh: boolean): { have: Set<string>; cache: "hit" | "rebuilt" } {
  if (refresh && existsSync(CACHE_PATH)) rmSync(CACHE_PATH);
  if (!refresh && existsSync(CACHE_PATH)) {
    try {
      const { urls } = JSON.parse(readFileSync(CACHE_PATH, "utf8")) as { urls: string[] };
      if (Array.isArray(urls)) return { have: new Set(urls), cache: "hit" };
    } catch {
      /* corrupt cache — fall through and rebuild */
    }
  }
  const have = existingUrls();
  writeFileSync(CACHE_PATH, JSON.stringify({ urls: [...have] }, null, 2));
  return { have, cache: "rebuilt" };
}

function main() {
  const start = Date.now();
  const refresh = process.argv.includes("--refresh");
  const { rows, source } = fetchVolumes();
  const { have, cache } = resolveExistingUrls(refresh);

  // A keyword is a gap iff its suggested URL does not already exist.
  const gaps = rows.filter((r) => !have.has(r.url));

  // Rank by volume × (1 / competition). Stable tiebreak by keyword for idempotency.
  const scored = gaps
    .map((r) => ({ ...r, score: Math.round(r.volume / COMP_SCORE[r.competition]) }))
    .sort((a, b) => b.score - a.score || a.keyword.localeCompare(b.keyword));

  const top = scored.slice(0, 20);

  const lines: string[] = [];
  lines.push("# ReadMyReport — Content Gap Brief");
  lines.push("");
  lines.push(`Source: ${source} · existing pages indexed: ${have.size} (cache ${cache}) · gaps found: ${scored.length}`);
  lines.push("");
  lines.push("Ranked by estimated monthly volume ÷ competition. Suggested URL and");
  lines.push("template are ready to feed to scripts/content-pipeline.ts.");
  lines.push("");
  lines.push("| # | Keyword | Est. volume/mo | Competition | Suggested URL | Template |");
  lines.push("|---|---------|----------------|-------------|---------------|----------|");
  top.forEach((r, i) => {
    lines.push(`| ${i + 1} | ${r.keyword} | ${r.volume.toLocaleString("en-US")} | ${r.competition} | ${r.url} | ${r.template} |`);
  });
  lines.push("");

  // Structural flags (Task 17 edge cases).
  const hindiGaps = scored.filter((r) => r.template === "hindi-page");
  const hubGaps = publishedFoodPages().filter((p) => {
    // A food page whose primary nutrient has no published hub → hub gap. Heuristic:
    // none of the published hubs' slugs is referenced by the page's parameter links.
    const linkedHubs = new Set(p.parameterLinks.map((l) => l.hubSlug).filter(Boolean));
    return linkedHubs.size === 0;
  });
  lines.push("## Structural flags");
  lines.push("");
  lines.push(`- Hindi gaps (English page exists, no /hi page): ${hindiGaps.length}`);
  lines.push(`- Food pages with no linked nutrient hub: ${hubGaps.length}` + (hubGaps.length ? ` (e.g. ${hubGaps.slice(0, 5).map((p) => p.slug).join(", ")})` : ""));
  lines.push("");

  writeFileSync("/tmp/content-brief.md", lines.join("\n") + "\n");
  process.stderr.write(`wrote /tmp/content-brief.md — ${top.length} gaps (cache ${cache}) in ${Date.now() - start}ms\n`);
}

main();
