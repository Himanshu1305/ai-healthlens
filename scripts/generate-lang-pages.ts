/**
 * scripts/generate-lang-pages.ts — LANG_EXPAND. Natively WRITE (never translate)
 * the 15 parameter pages for a new language with Gemini (gemini-flash-latest).
 * Reference ranges are FIXED, already-cited facts (ICMR-NIN / WHO / ADA / RSSDI /
 * NCEP / KDIGO / ATA / …) so the model can never invent a figure. Results are
 * cached to content/understand/_pipeline/lang-<code>.json (resume-safe), then the
 * whole content/i18n/<code>.ts file is assembled (labels + 15 pages, production).
 *
 *   npx tsx scripts/generate-lang-pages.ts es            # generate + assemble
 *   npx tsx scripts/generate-lang-pages.ts es --generate # only generate (cache)
 *   npx tsx scripts/generate-lang-pages.ts es --assemble # only assemble from cache
 */
import { loadDevVars, REPO_ROOT } from "./_env";
loadDevVars();
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { callGemini } from "@/lib/ai/providers/gemini";

interface LangCfg {
  code: string;
  language: string;
  script: string;
  /** Native-digit unicode ranges that must NOT appear (Western digits only). */
  nativeDigits?: RegExp;
  banned: string[];
  labels: Record<string, string>;
}

const LABELS: Record<string, Record<string, string>> = {
  es: {
    normalRange: "Rango normal",
    whatItMeasures: "Qué mide esta prueba",
    lowMeans: "Qué significa un resultado bajo",
    highMeans: "Qué significa un resultado alto",
    foods: "Alimentos relacionados",
    faq: "Preguntas frecuentes",
    source: "Fuente",
    labsVary: "Los rangos normales pueden variar entre laboratorios — usa siempre el rango indicado en tu informe de laboratorio.",
    readInEnglish: "Leer en inglés",
    fullInfoEnglish: "Información completa en inglés",
  },
  pt: {
    normalRange: "Faixa normal",
    whatItMeasures: "O que este exame mede",
    lowMeans: "O que significa um resultado baixo",
    highMeans: "O que significa um resultado alto",
    foods: "Alimentos relacionados",
    faq: "Perguntas frequentes",
    source: "Fonte",
    labsVary: "Os valores de referência podem variar entre laboratórios — use sempre o intervalo indicado no seu laudo.",
    readInEnglish: "Ler em inglês",
    fullInfoEnglish: "Informações completas em inglês",
  },
  bn: {
    normalRange: "স্বাভাবিক পরিসীমা",
    whatItMeasures: "এই পরীক্ষা কী পরিমাপ করে",
    lowMeans: "কম হলে কী বোঝায়",
    highMeans: "বেশি হলে কী বোঝায়",
    foods: "সংশ্লিষ্ট খাবার",
    faq: "সাধারণ প্রশ্নোত্তর",
    source: "সূত্র",
    labsVary: "বিভিন্ন ল্যাবে স্বাভাবিক পরিসীমা কিছুটা আলাদা হতে পারে — আপনার ল্যাব রিপোর্টে উল্লিখিত পরিসীমাকে সঠিক হিসেবে ধরুন।",
    readInEnglish: "ইংরেজিতে পড়ুন",
    fullInfoEnglish: "ইংরেজিতে সম্পূর্ণ তথ্য",
  },
  ar: {
    normalRange: "النطاق الطبيعي",
    whatItMeasures: "ما الذي يقيسه هذا الاختبار",
    lowMeans: "ماذا يعني انخفاض النتيجة",
    highMeans: "ماذا يعني ارتفاع النتيجة",
    foods: "الأطعمة ذات الصلة",
    faq: "الأسئلة الشائعة",
    source: "المصدر",
    labsVary: "قد تختلف النطاقات الطبيعية من مختبر لآخر — اعتمد على النطاق المذكور في تقرير مختبرك.",
    readInEnglish: "اقرأ بالإنجليزية",
    fullInfoEnglish: "المعلومات الكاملة بالإنجليزية",
  },
};

const LANGS: Record<string, LangCfg> = {
  es: { code: "es", language: "Spanish", script: "Latin script", banned: ["cura", "trata", "medicamento", "diagnosticar", "sanará"], labels: LABELS.es },
  pt: { code: "pt", language: "Brazilian Portuguese", script: "Latin script", banned: ["cura", "trata", "medicamento", "diagnosticar", "vai curar"], labels: LABELS.pt },
  bn: { code: "bn", language: "Bengali", script: "Bengali script (বাংলা)", nativeDigits: /[০-৯]/, banned: ["নিরাময় করে", "ওষুধ", "রোগ নির্ণয়", "সুস্থ করবে"], labels: LABELS.bn },
  ar: { code: "ar", language: "Arabic", script: "Arabic script", nativeDigits: /[٠-٩۰-۹]/, banned: ["يشفي", "علاج", "دواء", "تشخيص", "سيشفيك"], labels: LABELS.ar },
};

interface Seed {
  slug: string; enSlug: string; testName: string; rangeFact: string; citation: string;
  foodHubSlug?: string; extra?: string;
}
// All 15 slugs — ranges/citations copied VERBATIM from the reviewed English/Hindi
// pages (content/i18n/te.ts + content/hi/parameters.ts). Never invent a figure.
const SEEDS: Seed[] = [
  { slug: "hemoglobin", enSlug: "hemoglobin", testName: "Haemoglobin", rangeFact: "Men: 13.0–17.0 g/dL; Women: 12.0–15.0 g/dL [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", foodHubSlug: "iron-rich-foods", extra: "Mention iron-rich foods (leafy greens, lentils, jaggery) as a cited nutrition fact — no instruction to eat." },
  { slug: "vitamin-d", enSlug: "vitamin-d-25-oh", testName: "Vitamin D (25-OH)", rangeFact: "Deficiency <12 ng/mL, Insufficiency 12–20 ng/mL, Sufficiency >20 ng/mL [ICMR, 2020]", citation: "[ICMR, 2020]", foodHubSlug: "vitamin-d-rich-foods", extra: "Mention sunlight and vitamin-D foods (fatty fish, egg yolk, fortified foods) as a cited nutrition fact." },
  { slug: "hba1c", enSlug: "hba1c", testName: "HbA1c", rangeFact: "<5.7% (normal); 5.7–6.4% (prediabetes); ≥6.5% (consistent with a diabetes diagnosis) [ADA, 2024]", citation: "[ADA, 2024]" },
  { slug: "tsh", enSlug: "tsh", testName: "TSH", rangeFact: "0.4–4.0 mIU/L (adults) [ATA, 2014]", citation: "[ATA, 2014]" },
  { slug: "lipid-profile", enSlug: "total-cholesterol", testName: "Total Cholesterol", rangeFact: "Desirable: <200 mg/dL; Borderline High: 200–239 mg/dL; High: ≥240 mg/dL [NCEP ATP III, 2002]", citation: "[NCEP ATP III, 2002]", foodHubSlug: "fibre-rich-foods", extra: "Mention soluble fibre (whole grains, fruit) and saturated/trans fat as nutrition facts — no claim it lowers cholesterol." },
  { slug: "uric-acid", enSlug: "uric-acid", testName: "Uric Acid", rangeFact: "Men: 3.5–7.2 mg/dL; Women: 2.6–6.0 mg/dL [American College of Rheumatology, 2020]", citation: "[American College of Rheumatology, 2020]" },
  { slug: "creatinine", enSlug: "creatinine", testName: "Creatinine", rangeFact: "Men: 0.7–1.3 mg/dL; Women: 0.6–1.1 mg/dL [KDIGO, 2024]", citation: "[KDIGO, 2024]" },
  { slug: "vitamin-b12", enSlug: "vitamin-b12", testName: "Vitamin B12", rangeFact: "Normal: 200–900 pg/mL; Deficiency: <200 pg/mL [WHO, 2015]", citation: "[WHO, 2015]", foodHubSlug: "vitamin-b12-rich-foods", extra: "Mention B12-rich foods (dairy, eggs, fish, meat; fortified cereals) as a cited nutrition fact." },
  { slug: "calcium", enSlug: "calcium", testName: "Calcium", rangeFact: "8.5–10.5 mg/dL [Endocrine Society, 2015]", citation: "[Endocrine Society, 2015]", foodHubSlug: "calcium-rich-foods", extra: "Mention calcium-rich foods (milk, curd, paneer, sesame, ragi, leafy greens) as a cited nutrition fact." },
  { slug: "platelet-count", enSlug: "platelet-count", testName: "Platelet Count", rangeFact: "1,50,000–4,00,000 /µL [CLSI, 2010]", citation: "[CLSI, 2010]" },
  { slug: "esr", enSlug: "esr", testName: "ESR", rangeFact: "Men: 0–15 mm/hr; Women: 0–20 mm/hr (Westergren method) [ICSH, 2017]", citation: "[ICSH, 2017]" },
  { slug: "crp", enSlug: "crp", testName: "CRP", rangeFact: "<10 mg/L for conventional CRP assays [WHO, 2014]", citation: "[WHO, 2014]" },
  { slug: "sgpt-alt", enSlug: "alt-sgpt", testName: "SGPT (ALT)", rangeFact: "Men: 7–56 U/L; Women: 7–45 U/L [AASLD, 2023]", citation: "[AASLD, 2023]" },
  { slug: "urea", enSlug: "urea", testName: "Urea", rangeFact: "15–40 mg/dL [KDIGO, 2024]", citation: "[KDIGO, 2024]" },
  { slug: "thyroid-profile", enSlug: "tsh", testName: "Thyroid Profile", rangeFact: "TSH 0.4–4.0 mIU/L; Total T3 80–200 ng/dL; Total T4 5.0–12.0 µg/dL [ATA, 2014]", citation: "[ATA, 2014]", foodHubSlug: "selenium-rich-foods", extra: "Mention iodine and selenium as nutrients for normal thyroid hormones (iodised salt, whole grains, dairy) as a cited nutrition fact." },
];

// The native-writing system prompt — VERBATIM from prompts/LANG_EXPAND.md.
function system(cfg: LangCfg): string {
  const bannedLine = cfg.banned.map((b) => `"${b}"`).join(", ");
  return `You are writing a health reference page in ${cfg.language} for readers
who have just received a blood test report.

You are NOT translating an English page. You are writing a fresh
page for someone who searches and thinks in ${cfg.language}.

You will be given: the parameter name, what it measures, its
reference ranges (ICMR-NIN / WHO / ADA / RSSDI / NCEP), and the
cited sources. Use these facts exactly. Do not invent numbers.

RULES:
- Write in natural, conversational ${cfg.language} in ${cfg.script}.
  A reader must not be able to tell this was written by a machine.
- Keep medical test names in English (HbA1c, TSH, ESR, SGPT) —
  people search these in English even when the rest of the query
  is in ${cfg.language}.
- Numbers and units stay in Latin digits (13.5, mg/dL).
  For Arabic: do NOT convert to Arabic-Indic numerals (٣.٥).
  Always use Western digits (3.5).
- Write FAQ questions the way a person would actually type them
  into Google in ${cfg.language} — not translations of English FAQs.
- Every factual claim carries its citation.
- NO health claims. NO diagnosis. NO medication or dose.
- Never write the equivalent of "cures", "treats",
  "medicine for", "will fix", or "diagnose".
- Minimum 5 FAQs per page.

HARD CONSTRAINT: the following letter sequences must NOT appear
anywhere in your output — not even inside a longer word. Rephrase to
avoid them entirely: ${bannedLine}.`;
}

function pagePrompt(seed: Seed): string {
  return `Write the page for the test "${seed.testName}".
Facts you MUST use (do not invent any number):
- Reference range (include this string VERBATIM in "whatItMeasures", keep the bracket citation exactly): "${seed.rangeFact}"
- Cite the source: ${seed.citation}
${seed.extra ? "- " + seed.extra : ""}
Return STRICT JSON only (no markdown fence). All string values written natively in this language's script, EXCEPT English test names, Latin digits and units:
{
  "h1": "the page heading — a natural question or phrase a person would search",
  "metaDescription": "120-150 characters, for search",
  "intro": "2-3 sentence opening: what this test measures and why it matters",
  "whatItMeasures": "1 short paragraph; include the reference range string VERBATIM with its citation",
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

function allText(c: Content): string {
  return [c.h1, c.metaDescription, c.intro, c.whatItMeasures, c.lowMeans, c.highMeans, c.foodsNote ?? "", ...(c.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" ");
}

function validate(cfg: LangCfg, seed: Seed, c: Content): string[] {
  const errs: string[] = [];
  const req: (keyof Content)[] = ["h1", "metaDescription", "intro", "whatItMeasures", "lowMeans", "highMeans"];
  for (const k of req) if (!c[k] || !String(c[k]).trim()) errs.push(`missing ${k}`);
  if (!Array.isArray(c.faqs) || c.faqs.length < 5) errs.push(`faqs must be >=5 (got ${c.faqs?.length ?? 0})`);
  else for (const f of c.faqs) if (!f.q?.trim() || !f.a?.trim()) errs.push("an faq has empty q/a");
  if (seed.foodHubSlug && (!c.foodsNote || !c.foodsNote.trim())) errs.push("missing foodsNote");
  // No invented numbers: the exact cited range must be present verbatim.
  if (!(c.whatItMeasures ?? "").includes(seed.rangeFact)) errs.push(`rangeFact not verbatim in whatItMeasures`);
  const blob = [c.whatItMeasures, c.lowMeans, c.highMeans, c.foodsNote ?? "", ...(c.faqs ?? []).map((f) => f.a)].join(" ");
  if (!blob.includes(seed.citation)) errs.push(`citation ${seed.citation} absent from body`);
  // Banned phrases (substring, case-insensitive — matches the 7.3 grep exactly).
  const low = allText(c).toLowerCase();
  for (const b of cfg.banned) if (low.includes(b.toLowerCase())) errs.push(`banned phrase "${b}"`);
  // Western digits only (no native-script numerals).
  if (cfg.nativeDigits && cfg.nativeDigits.test(allText(c))) errs.push(`native-script numerals present (must use Western digits)`);
  return errs;
}

async function genOne(cfg: LangCfg, seed: Seed): Promise<Content | null> {
  for (let a = 0; a < 5; a++) {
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

function cachePath(code: string): string {
  return join(REPO_ROOT, `content/understand/_pipeline/lang-${code}.json`);
}
type Cache = Record<string, Content>; // slug -> content
function loadCache(code: string): Cache {
  const p = cachePath(code);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Cache) : {};
}
function saveCache(code: string, c: Cache) {
  mkdirSync(dirname(cachePath(code)), { recursive: true });
  writeFileSync(cachePath(code), JSON.stringify(c, null, 2));
}

async function generate(cfg: LangCfg) {
  const cache = loadCache(cfg.code);
  for (const seed of SEEDS) {
    if (cache[seed.slug]) continue; // resume
    process.stderr.write(`  ${cfg.language} ${seed.slug}...\n`);
    const c = await genOne(cfg, seed);
    if (!c) { process.stderr.write(`  !! FAILED ${cfg.code}/${seed.slug}\n`); continue; }
    cache[seed.slug] = c;
    saveCache(cfg.code, cache);
    await new Promise((r) => setTimeout(r, 1200));
  }
}

const q = (s: string) => JSON.stringify(s ?? "");
function clampMeta(m: string): string {
  const s = (m ?? "").trim();
  if (s.length <= 154) return s;
  return s.slice(0, 153).replace(/\s+\S*$/, "") + "…";
}
const LAST_REVIEWED = "2026-09-09";

function literal(cfg: LangCfg, seed: Seed, c: Content): string {
  const faqBlock = c.faqs.map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`).join("\n");
  const foods = seed.foodHubSlug && c.foodsNote ? `    foodsNote: ${q(c.foodsNote)},\n` : "";
  const hub = seed.foodHubSlug ? `    foodHubSlug: ${q(seed.foodHubSlug)},\n` : "";
  return `  {
    lang: ${q(cfg.code)},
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

function assemble(cfg: LangCfg) {
  const cache = loadCache(cfg.code);
  const missing = SEEDS.filter((s) => !cache[s.slug]).map((s) => s.slug);
  if (missing.length) throw new Error(`${cfg.code}: cache missing ${missing.length} pages: ${missing.join(", ")}`);
  const UP = cfg.code.toUpperCase();
  const L = cfg.labels;
  const labelBlock = Object.entries(L).map(([k, v]) => `  ${k}: ${q(v)},`).join("\n");
  const rows = SEEDS.map((seed) => literal(cfg, seed, cache[seed.slug])).join("\n");
  const out = `/** content/i18n/${cfg.code}.ts — AUTO-GENERATED by scripts/generate-lang-pages.ts (${cfg.code}, native ${cfg.language}, production). */
import type { LangParameterPage, LangLabels } from "@/content/i18n/types";
export const ${UP}_LABELS: LangLabels = {
${labelBlock}
};
export const ${UP}_PAGES: LangParameterPage[] = [
${rows}
];
`;
  writeFileSync(join(REPO_ROOT, `content/i18n/${cfg.code}.ts`), out);
  process.stderr.write(`  wrote content/i18n/${cfg.code}.ts (${SEEDS.length} pages)\n`);
}

async function main() {
  const code = process.argv[2];
  const mode = process.argv[3];
  const cfg = LANGS[code];
  if (!cfg) { console.error(`usage: generate-lang-pages.ts <es|pt|bn|ar> [--generate|--assemble]`); process.exit(1); }
  if (mode === "--assemble") { assemble(cfg); return; }
  await generate(cfg);
  if (mode !== "--generate") assemble(cfg);
}
main();
