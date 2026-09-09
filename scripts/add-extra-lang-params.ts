/**
 * scripts/add-extra-lang-params.ts — level up te/kn/ml/ta to Hindi's 15 params by
 * NATIVELY WRITING (not translating) the 10 missing parameter pages per language
 * with Gemini (gemini-flash-latest). Reference ranges are FIXED, already-cited
 * facts (same sources as the English / Hindi pages) so the model never invents a
 * figure. Generated content is cached to content/understand/_pipeline/lang-extra.json
 * (resume-safe), then the 10 new LangParameterPage literals are APPENDED to each
 * existing content/i18n/<code>.ts (idempotent — a slug already present is skipped).
 *
 *   npx tsx scripts/add-extra-lang-params.ts            # generate + append all
 *   npx tsx scripts/add-extra-lang-params.ts --generate # only generate (cache)
 *   npx tsx scripts/add-extra-lang-params.ts --append   # only append from cache
 */
import { loadDevVars, REPO_ROOT } from "./_env";
loadDevVars();
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { callGemini } from "@/lib/ai/providers/gemini";

interface LangCfg { code: string; language: string; script: string; banned: string[] }
const LANGS: LangCfg[] = [
  { code: "te", language: "Telugu", script: "Telugu", banned: ["రోగాన్ని నయం చేస్తుంది", "మందు", "రోగ నిర్ధారణ"] },
  { code: "kn", language: "Kannada", script: "Kannada", banned: ["ರೋಗ ಗುಣಪಡಿಸುತ್ತದೆ", "ಔಷಧ", "ರೋಗ ನಿರ್ಣಯ"] },
  { code: "ml", language: "Malayalam", script: "Malayalam", banned: ["രോഗം ഭേദമാക്കും", "മരുന്ന്", "രോഗനിർണ്ണയം"] },
  { code: "ta", language: "Tamil", script: "Tamil", banned: ["நோயை குணப்படுத்தும்", "மருந்து", "நோய் கண்டறிதல்"] },
];

interface Seed {
  slug: string; enSlug: string; testName: string; rangeFact: string; citation: string;
  foodHubSlug?: string; extra?: string;
}
// The 10 missing slugs, with ranges/citations copied VERBATIM from the reviewed
// English/Hindi source pages (content/hi/parameters.ts). Never invent a figure.
const SEEDS: Seed[] = [
  { slug: "creatinine", enSlug: "creatinine", testName: "Creatinine", rangeFact: "Men: 0.7–1.3 mg/dL; Women: 0.6–1.1 mg/dL [KDIGO, 2024]", citation: "[KDIGO, 2024]" },
  { slug: "vitamin-b12", enSlug: "vitamin-b12", testName: "Vitamin B12", rangeFact: "Normal: 200–900 pg/mL; Deficiency: <200 pg/mL [WHO, 2015]", citation: "[WHO, 2015]", foodHubSlug: "vitamin-b12-rich-foods", extra: "Mention B12-rich foods (dairy, eggs, fish, meat; fortified cereals) as a cited nutrition fact — never an instruction to eat or a promise it will raise B12." },
  { slug: "calcium", enSlug: "calcium", testName: "Calcium", rangeFact: "8.5–10.5 mg/dL [Endocrine Society, 2015]", citation: "[Endocrine Society, 2015]", foodHubSlug: "calcium-rich-foods", extra: "Mention calcium-rich foods (milk, curd, paneer, sesame, ragi, leafy greens) as a cited nutrition fact — no instruction to eat." },
  { slug: "platelet-count", enSlug: "platelet-count", testName: "Platelet Count", rangeFact: "1,50,000–4,00,000 /µL [CLSI, 2010]", citation: "[CLSI, 2010]" },
  { slug: "esr", enSlug: "esr", testName: "ESR", rangeFact: "Men: 0–15 mm/hr; Women: 0–20 mm/hr (Westergren method) [ICSH, 2017]", citation: "[ICSH, 2017]" },
  { slug: "crp", enSlug: "crp", testName: "CRP", rangeFact: "<10 mg/L for conventional CRP assays [WHO, 2014]", citation: "[WHO, 2014]" },
  { slug: "sgpt-alt", enSlug: "alt-sgpt", testName: "SGPT (ALT)", rangeFact: "Men: 7–56 U/L; Women: 7–45 U/L [AASLD, 2023]", citation: "[AASLD, 2023]" },
  { slug: "urea", enSlug: "urea", testName: "Urea", rangeFact: "15–40 mg/dL [KDIGO, 2024]", citation: "[KDIGO, 2024]" },
  { slug: "thyroid-profile", enSlug: "tsh", testName: "Thyroid Profile", rangeFact: "TSH 0.4–4.0 mIU/L; Total T3 80–200 ng/dL; Total T4 5.0–12.0 µg/dL [ATA, 2014]", citation: "[ATA, 2014]", foodHubSlug: "selenium-rich-foods", extra: "Mention iodine and selenium as nutrients the body needs for normal thyroid hormones (iodised salt, whole grains, dairy) as a cited nutrition fact — no instruction to eat." },
  { slug: "lipid-profile", enSlug: "total-cholesterol", testName: "Total Cholesterol", rangeFact: "Desirable: <200 mg/dL; Borderline High: 200–239 mg/dL; High: ≥240 mg/dL [NCEP ATP III, 2002]", citation: "[NCEP ATP III, 2002]", foodHubSlug: "fibre-rich-foods", extra: "Mention soluble fibre (whole grains, fruit) and saturated/trans fat as nutrition facts relevant to cholesterol — no instruction to eat, no claim it lowers cholesterol." },
];

function system(cfg: LangCfg): string {
  return `You are writing a health reference page in ${cfg.language} in ${cfg.script} for someone who just received a blood test report. Write natively — not a translation of English. Keep medical test names in English (HbA1c, TSH, ESR). Numbers in Latin digits. Every fact cited to ICMR-NIN, USDA, WHO, ADA or RSSDI. No health claims. No diagnosis. No medication or dose.

Additional rules for this project:
- Write natural, conversational ${cfg.language}. A reader must not be able to tell a machine wrote it.
- Keep the provided reference range EXACTLY as given, including its bracketed [Source, year] citation — do not alter the numbers, units or source, and do not convert digits to ${cfg.script} numerals.
- Frame low/high results as "what a doctor will consider", never as a diagnosis of the reader.
- Write FAQ questions the way a person actually types them into Google in ${cfg.language} (test names still in English).
- NEVER use these phrases or their meaning: ${cfg.banned.join(" / ")}.`;
}

function pagePrompt(seed: Seed): string {
  return `Write the page for the test "${seed.testName}".
Facts you MUST use (do not invent any number):
- Reference range (use EXACTLY this string, keep the bracket citation verbatim): "${seed.rangeFact}"
- Cite the source: ${seed.citation}
${seed.extra ? "- " + seed.extra : ""}
Return STRICT JSON only (no markdown fence). All string values written natively in this language's script, EXCEPT English test names, Latin digits and units:
{
  "h1": "the page heading — a natural question or phrase a person would search",
  "metaDescription": "120-150 characters, for search",
  "intro": "2-3 sentence opening: what this test measures and why it matters",
  "whatItMeasures": "1 short paragraph; include the reference range string verbatim with its citation",
  "lowMeans": "1 short paragraph — what a LOW result may mean, framed as what a DOCTOR will consider, never a diagnosis",
  "highMeans": "1 short paragraph — what a HIGH result may mean, doctor-will-consider framing",
  ${seed.foodHubSlug ? '"foodsNote": "1 short paragraph on relevant foods as a cited nutrition fact, no instruction to eat, carry the citation,",' : ""}
  "faqs": [ {"q":"a real search-style question","a":"1-3 sentence answer"} ]
}
The "faqs" array must contain EXACTLY 5 items.`;
}

interface Content {
  h1: string; metaDescription: string; intro: string; whatItMeasures: string;
  lowMeans: string; highMeans: string; foodsNote?: string; faqs: { q: string; a: string }[];
}

function extractJson(text: string): Content {
  const c = text.replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  return JSON.parse(c.slice(c.indexOf("{"), c.lastIndexOf("}") + 1)) as Content;
}

function validate(cfg: LangCfg, seed: Seed, c: Content): string[] {
  const errs: string[] = [];
  const req: (keyof Content)[] = ["h1", "metaDescription", "intro", "whatItMeasures", "lowMeans", "highMeans"];
  for (const k of req) if (!c[k] || !String(c[k]).trim()) errs.push(`missing ${k}`);
  if (!Array.isArray(c.faqs) || c.faqs.length !== 5) errs.push(`faqs must be exactly 5 (got ${c.faqs?.length ?? 0})`);
  else for (const f of c.faqs) if (!f.q?.trim() || !f.a?.trim()) errs.push("an faq has empty q/a");
  if (seed.foodHubSlug && (!c.foodsNote || !c.foodsNote.trim())) errs.push("missing foodsNote");
  // The whole page must carry the citation somewhere (range lives in whatItMeasures).
  const blob = [c.whatItMeasures, c.lowMeans, c.highMeans, c.foodsNote ?? "", ...(c.faqs ?? []).map((f) => f.a)].join(" ");
  if (!blob.includes(seed.citation)) errs.push(`citation ${seed.citation} absent from body`);
  // Banned-phrase check (native).
  const all = [c.h1, c.metaDescription, c.intro, c.whatItMeasures, c.lowMeans, c.highMeans, c.foodsNote ?? "", ...(c.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" ");
  for (const b of cfg.banned) if (all.includes(b)) errs.push(`banned phrase "${b}"`);
  return errs;
}

async function genOne(cfg: LangCfg, seed: Seed): Promise<Content | null> {
  for (let a = 0; a < 4; a++) {
    try {
      const c = extractJson(await callGemini(`${system(cfg)}\n\n${pagePrompt(seed)}`, "flash"));
      const errs = validate(cfg, seed, c);
      if (errs.length === 0) return c;
      process.stderr.write(`    ${cfg.code}/${seed.slug} attempt ${a + 1} invalid: ${errs.join("; ")}\n`);
    } catch (e) {
      process.stderr.write(`    ${cfg.code}/${seed.slug} attempt ${a + 1} error: ${(e as Error).message}\n`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return null;
}

const CACHE = join(REPO_ROOT, "content/understand/_pipeline/lang-extra.json");
type Cache = Record<string, Record<string, Content>>; // code -> slug -> content

function loadCache(): Cache {
  if (existsSync(CACHE)) return JSON.parse(readFileSync(CACHE, "utf8")) as Cache;
  return {};
}
function saveCache(c: Cache) {
  mkdirSync(dirname(CACHE), { recursive: true });
  writeFileSync(CACHE, JSON.stringify(c, null, 2));
}

async function generate() {
  const cache = loadCache();
  for (const cfg of LANGS) {
    cache[cfg.code] ??= {};
    for (const seed of SEEDS) {
      if (cache[cfg.code][seed.slug]) continue; // resume
      process.stderr.write(`  ${cfg.language} ${seed.slug}...\n`);
      const c = await genOne(cfg, seed);
      if (!c) { process.stderr.write(`  !! FAILED ${cfg.code}/${seed.slug}\n`); continue; }
      cache[cfg.code][seed.slug] = c;
      saveCache(cache);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

const q = (s: string) => JSON.stringify(s ?? "");
function clampMeta(m: string): string {
  const s = (m ?? "").trim();
  if (s.length <= 154) return s;
  return s.slice(0, 153).replace(/\s+\S*$/, "") + "…";
}
const LAST_REVIEWED = "2026-09-09";

function literal(code: string, seed: Seed, c: Content): string {
  const faqBlock = c.faqs.map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`).join("\n");
  const foods = seed.foodHubSlug && c.foodsNote ? `    foodsNote: ${q(c.foodsNote)},\n` : "";
  const hub = seed.foodHubSlug ? `    foodHubSlug: ${q(seed.foodHubSlug)},\n` : "";
  return `  {
    lang: ${q(code)},
    slug: ${q(seed.slug)},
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
${faqBlock}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
    publishEnv: "production",
  },`;
}

function append() {
  const cache = loadCache();
  for (const cfg of LANGS) {
    const path = join(REPO_ROOT, `content/i18n/${cfg.code}.ts`);
    let src = readFileSync(path, "utf8");
    const rows: string[] = [];
    for (const seed of SEEDS) {
      const c = cache[cfg.code]?.[seed.slug];
      if (!c) { process.stderr.write(`  skip ${cfg.code}/${seed.slug}: no cached content\n`); continue; }
      if (new RegExp(`slug:\\s*${JSON.stringify(seed.slug)}`).test(src)) {
        process.stderr.write(`  skip ${cfg.code}/${seed.slug}: already present\n`);
        continue;
      }
      rows.push(literal(cfg.code, seed, c));
    }
    if (rows.length === 0) { process.stderr.write(`  ${cfg.code}: nothing to append\n`); continue; }
    // Insert before the final "];" (the close of the PAGES array — last statement).
    const idx = src.lastIndexOf("\n];");
    if (idx === -1) throw new Error(`${cfg.code}.ts: could not find closing "];"`);
    src = src.slice(0, idx) + "\n" + rows.join("\n") + src.slice(idx);
    writeFileSync(path, src);
    process.stderr.write(`  ${cfg.code}: appended ${rows.length} page(s)\n`);
  }
}

async function main() {
  const mode = process.argv[2];
  if (mode === "--append") { append(); return; }
  await generate();
  if (mode !== "--generate") append();
}
main();
