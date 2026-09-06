/**
 * scripts/content-pipeline.ts — GROWTH Task 18. The autonomous content pipeline:
 * take the Task-17 brief and generate the pages it names.
 *
 *   npx tsx scripts/content-pipeline.ts --brief content/understand/_pipeline/content-brief.md \
 *        --limit 10 --type landing-page [--dry-run]
 *
 * For each brief item (up to --limit, matching --type):
 *   1. skip if the page already exists;
 *   2. generate the number-free prose via Gemini (exponential backoff on failure);
 *   3. validate with validateContent() — a failed validation NEVER writes a file;
 *   4. write a reviewed staging artifact (content/understand/_pipeline/<slug>.json)
 *      that scripts/assemble-understand.ts can ingest — mirrors the proven
 *      gen → review → assemble flow, so a bad generation can never reach a route;
 *   5. log every outcome (SKIP / WROTE / REJECTED / ERROR).
 * --dry-run prints what it WOULD generate + write, and makes no Gemini call and no
 * write. An empty brief prints a clear message and exits 0.
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import { publishedParameterPages, getParameterPage } from "@/content/parameters/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { publishedFoodHubs } from "@/content/foods/data";
import { publishedUnderstandPages } from "@/content/understand/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";

export interface BriefItem {
  keyword: string;
  volume: string;
  competition: string;
  url: string;
  template: string;
}

/** Parse the markdown brief table into items. */
export function parseBrief(md: string): BriefItem[] {
  const out: BriefItem[] = [];
  for (const line of md.split("\n")) {
    if (!/^\|\s*\d+\s*\|/.test(line)) continue;
    const c = line.split("|").map((x) => x.trim());
    // | # | keyword | volume | competition | url | template |
    out.push({ keyword: c[2], volume: c[3], competition: c[4], url: c[5], template: c[6] });
  }
  return out;
}

export function existingUrls(): Set<string> {
  const urls = new Set<string>();
  for (const p of publishedParameterPages()) urls.add(`/parameters/${p.slug}`);
  for (const p of publishedFoodPages()) urls.add(`/foods/${p.slug}`);
  for (const h of publishedFoodHubs()) urls.add(`/foods/${h.slug}`);
  for (const p of publishedUnderstandPages()) urls.add(`/understand/${p.slug}`);
  for (const p of HINDI_PARAMETERS) urls.add(`/hi/parameters/${p.slug}`);
  return urls;
}

// A numeric medical threshold — must NOT appear in generated prose (figures are
// derived from cited parameter data downstream). Its presence = an uncited figure.
const THRESHOLD_RE = /\d+(?:\.\d+)?\s?(?:%|mg\/dL|mmol\/L|g\/dL|ng\/mL|pg\/mL|mIU\/L|IU\/L|U\/L)/i;
const BANNED = ["diagnose", "cure", "you have", "widely considered", "screen for", "detect disease"];

export interface GeneratedContent {
  intro: string;
  affects: string;
  faqs: { q: string; a: string }[];
}

/** Validate generated prose. Returns [] when clean, else a list of reasons. */
export function validateContent(g: GeneratedContent): string[] {
  const errs: string[] = [];
  if (!g.intro?.trim()) errs.push("empty intro");
  if (!g.affects?.trim()) errs.push("empty affects");
  if (!Array.isArray(g.faqs) || g.faqs.length < 3) errs.push("fewer than 3 FAQs");
  const blob = [g.intro, g.affects, ...(g.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" ");
  if (THRESHOLD_RE.test(blob)) errs.push("contains an uncited numeric threshold");
  const lower = blob.toLowerCase();
  for (const b of BANNED) if (lower.includes(b)) errs.push(`banned phrase "${b}"`);
  return errs;
}

export interface GeneratedCondition {
  title: string;
  intro: string;
  members: string[]; // /understand landing slugs
  extraParamLinks: { label: string; paramSlug: string }[];
  hubs: string[];
  faqs: { q: string; a: string }[];
}

/**
 * Validate + CLEAN a generated condition against the real page inventory. Members
 * are filtered to existing /understand landings, extraParamLinks to existing
 * parameter pages, hubs to existing nutrient hubs — so a condition can never link
 * to a page that does not exist. Requires ≥3 links, ≥4 FAQ, a short title, and no
 * uncited threshold / banned phrasing.
 */
export function validateCondition(
  g: GeneratedCondition,
  validLandings: Set<string>,
  validParams: Set<string>,
  validHubs: Set<string>,
): { errs: string[]; cleaned: GeneratedCondition } {
  const members = Array.from(new Set((g.members ?? []).filter((s) => validLandings.has(s))));
  const extraParamLinks = (g.extraParamLinks ?? []).filter((l) => l && validParams.has(l.paramSlug));
  const hubs = Array.from(new Set((g.hubs ?? []).filter((s) => validHubs.has(s))));
  const cleaned: GeneratedCondition = { title: (g.title ?? "").trim(), intro: g.intro, members, extraParamLinks, hubs, faqs: g.faqs };
  const errs: string[] = [];
  if (!cleaned.title) errs.push("empty title");
  else if (cleaned.title.length > 41) errs.push(`title too long (${cleaned.title.length} > 41, would overflow <title>)`);
  if (!g.intro?.trim()) errs.push("empty intro");
  if (!Array.isArray(g.faqs) || g.faqs.length < 4) errs.push("fewer than 4 FAQs");
  if (members.length + extraParamLinks.length < 3)
    errs.push(`fewer than 3 valid links (${members.length} members + ${extraParamLinks.length} params)`);
  const blob = [cleaned.title, g.intro, ...(g.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" ");
  if (THRESHOLD_RE.test(blob)) errs.push("contains an uncited numeric threshold");
  const lower = blob.toLowerCase();
  for (const b of BANNED) if (lower.includes(b)) errs.push(`banned phrase "${b}"`);
  return { errs, cleaned };
}

interface Args { brief: string; limit: number; type: string; dryRun: boolean }
function parseArgs(argv: string[]): Args {
  const a: Args = { brief: join(REPO_ROOT, "content/understand/_pipeline/content-brief.md"), limit: 10, type: "landing-page", dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--brief") a.brief = argv[++i];
    else if (argv[i] === "--limit") a.limit = parseInt(argv[++i], 10);
    else if (argv[i] === "--type") a.type = argv[++i];
    else if (argv[i] === "--dry-run") a.dryRun = true;
  }
  return a;
}

const slugFromUrl = (url: string) => url.split("/").filter(Boolean).pop() ?? url;

// The pipeline's source of truth, now VERSION-CONTROLLED (task-1) so it survives
// a reboot and never drifts. content-pipeline writes it; assemble-understand reads it.
const PIPELINE_DIR = join(REPO_ROOT, "content/understand/_pipeline");
const UNDERSTAND_JSON = join(PIPELINE_DIR, "index.json");

/**
 * Merge a generated landing into content/understand/_pipeline/index.json in the shape
 * assemble-understand.ts reads ({ landings: { slug: { intro, affects, faqs,
 * paramSlug, hub } } }), so the next assemble run picks it up immediately. The
 * embedded paramSlug/hub mean the assembler needs no hardcoded array entry.
 */
function mergeIntoUnderstandJson(slug: string, paramSlug: string, hub: string | undefined, gen: GeneratedContent) {
  let data: { landings: Record<string, unknown>; conditions: Record<string, unknown> } = { landings: {}, conditions: {} };
  if (existsSync(UNDERSTAND_JSON)) {
    try {
      const parsed = JSON.parse(readFileSync(UNDERSTAND_JSON, "utf8"));
      data = { landings: parsed.landings ?? {}, conditions: parsed.conditions ?? {} };
    } catch {
      /* corrupt/missing — start fresh */
    }
  }
  data.landings[slug] = { intro: gen.intro, affects: gen.affects, faqs: gen.faqs, paramSlug, ...(hub ? { hub } : {}) };
  mkdirSync(PIPELINE_DIR, { recursive: true });
  writeFileSync(UNDERSTAND_JSON, JSON.stringify(data, null, 2));
}

/**
 * Merge a generated condition into content/understand/_pipeline/index.json under `conditions`,
 * carrying BOTH the prose (intro, faqs) AND the metadata (title, members,
 * extraParamLinks, hubs) the assembler needs — so assemble-understand.ts builds it
 * with no hardcoded CONDITIONS entry.
 */
function mergeConditionIntoJson(slug: string, g: GeneratedCondition) {
  let data: { landings: Record<string, unknown>; conditions: Record<string, unknown> } = { landings: {}, conditions: {} };
  if (existsSync(UNDERSTAND_JSON)) {
    try {
      const parsed = JSON.parse(readFileSync(UNDERSTAND_JSON, "utf8"));
      data = { landings: parsed.landings ?? {}, conditions: parsed.conditions ?? {} };
    } catch {
      /* corrupt/missing — start fresh */
    }
  }
  data.conditions[slug] = {
    intro: g.intro,
    faqs: g.faqs,
    title: g.title,
    members: g.members,
    ...(g.extraParamLinks.length ? { extraParamLinks: g.extraParamLinks } : {}),
    hubs: g.hubs,
  };
  mkdirSync(PIPELINE_DIR, { recursive: true });
  writeFileSync(UNDERSTAND_JSON, JSON.stringify(data, null, 2));
}

/** Generate a condition page via Gemini, constrained to the real page inventory. */
async function generateCondition(keyword: string): Promise<GeneratedCondition | null> {
  const { callGemini } = await import("@/lib/ai/providers/gemini");
  const landings = publishedUnderstandPages()
    .filter((p) => p.kind === "landing")
    .map((p) => p.slug);
  const params = publishedParameterPages().map((p) => p.slug);
  const hubs = publishedFoodHubs().map((h) => h.slug);
  const prompt = `Build a CONDITION overview page for the query "${keyword}" on an Indian lab-report explainer.
It groups related tests. Pick the RELEVANT tests for this condition from these inventories ONLY.

/understand landing slugs (use as "members" where one exists):
${landings.join(", ")}

parameter slugs (use as "extraParamLinks" when no landing exists — give a short display label):
${params.join(", ")}

nutrient hub slugs (use as "hubs" where relevant):
${hubs.join(", ")}

STRICT: no numbers/ranges/thresholds, no diagnosis, no "you have", no health claims,
no medicine/dose, no "widely considered". Plain, calm English. Never invent a slug.
Ensure members + extraParamLinks total AT LEAST 3. Keep "title" short (<= 40 chars,
e.g. "PCOS blood tests").

Return STRICT JSON:
{"title":"short title","intro":"2-3 sentences, no numbers","members":["landing-slug",...],
 "extraParamLinks":[{"label":"Sodium","paramSlug":"sodium"}],"hubs":["hub-slug",...],
 "faqs":[{"q":"","a":""}] (exactly 4)}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const text = await callGemini(prompt, "flash");
      const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
      return JSON.parse(cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1)) as GeneratedCondition;
    } catch (e) {
      const delay = 500 * 2 ** attempt;
      process.stderr.write(`  gemini attempt ${attempt + 1} failed (${(e as Error).message}); backoff ${delay}ms\n`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  return null;
}

/** Gemini generation with exponential backoff. Returns null on repeated failure. */
async function generate(keyword: string, url: string): Promise<GeneratedContent | null> {
  const { callGemini } = await import("@/lib/ai/providers/gemini");
  const prompt = `Write patient-education prose for the page targeting "${keyword}" (${url}).
STRICT: no numbers/ranges/thresholds, no diagnosis, no "you have", no health claims,
no medicine/dose, no "widely considered". Plain, calm English.
Return STRICT JSON: {"intro":"2 sentences","affects":"1 sentence on what affects the result","faqs":[{"q":"","a":""}] (exactly 3)}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const text = await callGemini(prompt, "flash");
      const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
      return JSON.parse(cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1)) as GeneratedContent;
    } catch (e) {
      const delay = 500 * 2 ** attempt; // 0.5s, 1s, 2s, 4s
      process.stderr.write(`  gemini attempt ${attempt + 1} failed (${(e as Error).message}); backoff ${delay}ms\n`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  return null;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!existsSync(args.brief)) {
    console.log(`[pipeline] brief not found at ${args.brief} — run keyword-gap-analysis.ts first.`);
    return;
  }
  const items = parseBrief(readFileSync(args.brief, "utf8")).filter((i) => i.template === args.type);
  if (items.length === 0) {
    console.log(`[pipeline] the brief has no "${args.type}" items — nothing to generate.`);
    return;
  }
  const have = existingUrls();
  const outDir = join(REPO_ROOT, "content/understand/_pipeline");
  let wrote = 0, skipped = 0, rejected = 0, errored = 0;

  for (const item of items.slice(0, args.limit)) {
    const slug = slugFromUrl(item.url);
    if (have.has(item.url)) {
      console.log(`[SKIP]     ${item.url} — already exists`);
      skipped++;
      continue;
    }
    if (args.dryRun) {
      console.log(`[DRY-RUN]  would generate ${item.template} for "${item.keyword}" → ${item.url}`);
      continue;
    }
    // ---- Condition pages: grouped tests, so richer metadata (members/hubs/FAQs). ----
    if (item.template === "condition-page") {
      const cg = await generateCondition(item.keyword);
      if (!cg) {
        console.log(`[ERROR]    ${item.url} — generation failed after backoff`);
        errored++;
        continue;
      }
      const validLandings = new Set(publishedUnderstandPages().filter((p) => p.kind === "landing").map((p) => p.slug));
      const validParams = new Set(publishedParameterPages().map((p) => p.slug));
      const validHubs = new Set(publishedFoodHubs().map((h) => h.slug));
      const { errs, cleaned } = validateCondition(cg, validLandings, validParams, validHubs);
      if (errs.length) {
        console.log(`[REJECTED] ${item.url} — ${errs.join("; ")} (not written)`);
        rejected++;
        continue;
      }
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, `${slug}.json`), JSON.stringify({ slug, ...item, content: cleaned }, null, 2));
      mergeConditionIntoJson(slug, cleaned);
      console.log(`[WROTE]    content/understand/_pipeline/${slug}.json + content/understand/_pipeline/index.json (conditions.${slug})`);
      wrote++;
      await new Promise((r) => setTimeout(r, 2000));
      continue;
    }

    const gen = await generate(item.keyword, item.url);
    if (!gen) {
      console.log(`[ERROR]    ${item.url} — generation failed after backoff`);
      errored++;
      continue;
    }
    const problems = validateContent(gen);
    // A landing page derives its cited figures from a parameter page; without one
    // it cannot be built, so a missing parameter page is a validation failure.
    const paramSlug = slug;
    if (item.template === "landing-page" && !getParameterPage(paramSlug)) {
      problems.push(`no parameter page "/parameters/${paramSlug}" to derive cited facts`);
    }
    if (problems.length) {
      console.log(`[REJECTED] ${item.url} — ${problems.join("; ")} (not written)`);
      rejected++;
      continue;
    }
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `${slug}.json`), JSON.stringify({ slug, ...item, content: gen }, null, 2));
    // Also merge into content/understand/_pipeline/index.json so assemble-understand.ts picks it
    // up on the next run (landing pages only — conditions handled above, Hindi elsewhere).
    if (item.template === "landing-page") {
      mergeIntoUnderstandJson(slug, paramSlug, undefined, gen);
      console.log(`[WROTE]    content/understand/_pipeline/${slug}.json + content/understand/_pipeline/index.json (landings.${slug})`);
    } else {
      console.log(`[WROTE]    content/understand/_pipeline/${slug}.json`);
    }
    wrote++;
    await new Promise((r) => setTimeout(r, 2000)); // rate-limit between items
  }

  console.log(`\n[pipeline] wrote=${wrote} skipped=${skipped} rejected=${rejected} errored=${errored}`);
  if (!args.dryRun && wrote > 0) {
    console.log(`[pipeline] review content/understand/_pipeline/*.json, then run assemble-understand.ts + verify:content.`);
  }
}

// Only run when invoked directly (so tests can import the pure helpers).
const invokedDirectly = process.argv[1]?.endsWith("content-pipeline.ts");
if (invokedDirectly) main();
