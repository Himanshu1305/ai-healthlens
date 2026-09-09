/**
 * scripts/add-panel-lang-params.ts — PANELS session. Natively WRITE (not translate)
 * the CBC/LFT/KFT/Lipid panel parameter pages across all 9 languages with Gemini
 * (gemini-flash-latest). Reference ranges are FIXED, already-cited facts from
 * prompts/PANELS.md — the model never invents a figure. Content is cached to
 * content/understand/_pipeline/lang-panels.json (resume-safe), then appended to
 * each language file: content/i18n/<code>.ts for te/kn/ml/ta/es/pt/bn/ar, and
 * content/hi/parameters.ts for Hindi (its own HindiParameterPage type).
 *
 * Modeled on scripts/add-extra-lang-params.ts (same generate→validate→cache→append
 * shape), extended for 9 languages, the panel field, derived/percentage params and
 * per-language native-numeral + banned-phrase validation.
 *
 *   npx tsx scripts/add-panel-lang-params.ts --panel cbc              # generate + append
 *   npx tsx scripts/add-panel-lang-params.ts --panel cbc --generate   # cache only
 *   npx tsx scripts/add-panel-lang-params.ts --panel cbc --append     # append from cache
 */
import { loadDevVars, REPO_ROOT } from "./_env";
loadDevVars();
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { callGemini } from "@/lib/ai/providers/gemini";

interface LangCfg { code: string; language: string; script: string; banned: string[] }
// Language order per PANELS.md: hi, te, kn, ml, ta, es, pt, bn, ar.
const LANGS: LangCfg[] = [
  { code: "hi", language: "Hindi", script: "Devanagari", banned: ["ठीक करता है", "इलाज", "दवाई", "निदान"] },
  { code: "te", language: "Telugu", script: "Telugu", banned: ["రోగాన్ని నయం చేస్తుంది", "మందు", "రోగ నిర్ధారణ"] },
  { code: "kn", language: "Kannada", script: "Kannada", banned: ["ರೋಗ ಗುಣಪಡಿಸುತ್ತದೆ", "ಔಷಧ", "ರೋಗ ನಿರ್ಣಯ"] },
  { code: "ml", language: "Malayalam", script: "Malayalam", banned: ["രോഗം ഭേദമാക്കും", "മരുന്ന്", "രോഗനിർണ്ണയം"] },
  { code: "ta", language: "Tamil", script: "Tamil", banned: ["நோயை குணப்படுத்தும்", "மருந்து", "நோய் கண்டறிதல்"] },
  { code: "es", language: "Spanish", script: "Latin script", banned: ["cura", "trata", "medicamento", "diagnosticar"] },
  { code: "pt", language: "Portuguese", script: "Latin script", banned: ["cura", "trata", "medicamento", "diagnosticar"] },
  { code: "bn", language: "Bengali", script: "Bengali", banned: ["নিরাময় করে", "ওষুধ", "রোগ নির্ণয়"] },
  { code: "ar", language: "Arabic", script: "Arabic", banned: ["يشفي", "علاج", "دواء", "تشخيص"] },
];
const LANG_BY_CODE = Object.fromEntries(LANGS.map((l) => [l.code, l]));

interface Seed {
  slug: string; enSlug: string; testName: string; panel: string; panelToken: string;
  rangeFact: string; citation: string; extra?: string;
}
// Every range copied VERBATIM from prompts/PANELS.md. Never invent a figure.
const SEEDS: Record<string, Seed[]> = {
  cbc: [
    { slug: "rbc", enSlug: "rbc", testName: "RBC", panel: "CBC", panelToken: "CBC", rangeFact: "Men 4.5–5.5 M/µL, Women 4.0–5.0 M/µL [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "RBC (red blood cell count) is part of the CBC (Complete Blood Count) panel." },
    { slug: "wbc", enSlug: "wbc", testName: "WBC", panel: "CBC", panelToken: "CBC", rangeFact: "4,000–11,000 /µL [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "WBC (white blood cell count) is part of the CBC panel." },
    { slug: "hematocrit-pcv", enSlug: "hematocrit-pcv", testName: "Hematocrit (PCV)", panel: "CBC", panelToken: "CBC", rangeFact: "Men 40–52%, Women 36–48% [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Hematocrit is also called PCV (Packed Cell Volume); mention both. It is part of the CBC panel and this is a PERCENTAGE of blood volume, not a concentration." },
    { slug: "mcv", enSlug: "mcv", testName: "MCV", panel: "CBC", panelToken: "CBC", rangeFact: "80–100 fL [WHO, 2011]", citation: "[WHO, 2011]", extra: "MCV is a red cell index in the CBC panel, reported alongside MCH and MCHC — mention MCH and MCHC in an FAQ." },
    { slug: "mch", enSlug: "mch", testName: "MCH", panel: "CBC", panelToken: "CBC", rangeFact: "27–33 pg [WHO, 2011]", citation: "[WHO, 2011]", extra: "MCH is a red cell index in the CBC panel, reported alongside MCV and MCHC — mention MCV and MCHC in an FAQ." },
    { slug: "mchc", enSlug: "mchc", testName: "MCHC", panel: "CBC", panelToken: "CBC", rangeFact: "32–36 g/dL [WHO, 2011]", citation: "[WHO, 2011]", extra: "MCHC is a red cell index in the CBC panel, reported alongside MCV and MCH — mention MCV and MCH in an FAQ." },
    { slug: "neutrophils", enSlug: "neutrophils", testName: "Neutrophils", panel: "CBC", panelToken: "CBC", rangeFact: "40–70% of WBC [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Neutrophils are part of the WBC differential within the CBC panel — a PERCENTAGE of white cells, not a standalone concentration test." },
    { slug: "lymphocytes", enSlug: "lymphocytes", testName: "Lymphocytes", panel: "CBC", panelToken: "CBC", rangeFact: "20–40% of WBC [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Lymphocytes are part of the WBC differential within the CBC panel — a PERCENTAGE of white cells, not a standalone test." },
    { slug: "monocytes", enSlug: "monocytes", testName: "Monocytes", panel: "CBC", panelToken: "CBC", rangeFact: "2–10% of WBC [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Monocytes are part of the WBC differential within the CBC panel — a PERCENTAGE of white cells, not a standalone test." },
    { slug: "eosinophils", enSlug: "eosinophils", testName: "Eosinophils", panel: "CBC", panelToken: "CBC", rangeFact: "1–6% of WBC [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Eosinophils are part of the WBC differential within the CBC panel — a PERCENTAGE of white cells, not a standalone test." },
    { slug: "basophils", enSlug: "basophils", testName: "Basophils", panel: "CBC", panelToken: "CBC", rangeFact: "0–1% of WBC [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Basophils are part of the WBC differential within the CBC panel — a PERCENTAGE of white cells, not a standalone test." },
  ],
  lft: [
    { slug: "sgot-ast", enSlug: "ast-sgot", testName: "AST (SGOT)", panel: "LFT", panelToken: "LFT", rangeFact: "10–40 U/L [AASLD, 2023]", citation: "[AASLD, 2023]", extra: "This test is called both SGOT and AST — mention both names. It is part of the LFT (Liver Function Test) panel." },
    { slug: "alkaline-phosphatase", enSlug: "alkaline-phosphatase-alp", testName: "Alkaline Phosphatase (ALP)", panel: "LFT", panelToken: "LFT", rangeFact: "44–147 U/L [AASLD, 2023]", citation: "[AASLD, 2023]", extra: "Keep the abbreviation ALP in English. It is part of the LFT panel." },
    { slug: "ggt", enSlug: "ggt", testName: "GGT", panel: "LFT", panelToken: "LFT", rangeFact: "Men <55 U/L, Women <38 U/L [AASLD, 2023]", citation: "[AASLD, 2023]", extra: "GGT is part of the LFT panel." },
    { slug: "bilirubin", enSlug: "total-bilirubin", testName: "Total Bilirubin", panel: "LFT", panelToken: "LFT", rangeFact: "0.2–1.2 mg/dL [AASLD, 2023]", citation: "[AASLD, 2023]", extra: "Labs often report Total, Direct and Indirect Bilirubin — this page covers Total Bilirubin; mention it is part of the LFT panel." },
    { slug: "albumin", enSlug: "albumin", testName: "Albumin", panel: "LFT", panelToken: "LFT", rangeFact: "3.5–5.0 g/dL [AASLD, 2023]", citation: "[AASLD, 2023]", extra: "Albumin is part of the LFT panel." },
    { slug: "total-protein", enSlug: "total-protein", testName: "Total Protein", panel: "LFT", panelToken: "LFT", rangeFact: "6.0–8.3 g/dL [AASLD, 2023]", citation: "[AASLD, 2023]", extra: "Total Protein is part of the LFT panel." },
    { slug: "globulin", enSlug: "globulin", testName: "Globulin", panel: "LFT", panelToken: "LFT", rangeFact: "2.0–3.5 g/dL (derived: Total Protein − Albumin) [AASLD, 2023]", citation: "[AASLD, 2023]", extra: "Globulin is NOT measured directly — it is CALCULATED as Total Protein minus Albumin. Say this clearly. Part of the LFT panel." },
  ],
  kft: [
    { slug: "egfr", enSlug: "egfr", testName: "eGFR", panel: "KFT", panelToken: "KFT", rangeFact: "≥60 mL/min/1.73m² [KDIGO, 2024]", citation: "[KDIGO, 2024]", extra: "eGFR is NOT measured directly — it is CALCULATED from creatinine, age and sex. Say this clearly (mention creatinine). Part of the KFT (Kidney Function Test) panel. KDIGO staging is context, never a diagnosis." },
    { slug: "sodium", enSlug: "sodium", testName: "Sodium", panel: "KFT", panelToken: "KFT", rangeFact: "136–145 mEq/L [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Sodium is an electrolyte, often ordered together as an electrolyte panel within the KFT." },
    { slug: "potassium", enSlug: "potassium", testName: "Potassium", panel: "KFT", panelToken: "KFT", rangeFact: "3.5–5.0 mEq/L [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Potassium is an electrolyte, often ordered together as an electrolyte panel within the KFT." },
    { slug: "chloride", enSlug: "chloride", testName: "Chloride", panel: "KFT", panelToken: "KFT", rangeFact: "98–107 mEq/L [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Chloride is an electrolyte, often ordered together as an electrolyte panel within the KFT." },
    { slug: "phosphorus", enSlug: "phosphorus", testName: "Phosphorus", panel: "KFT", panelToken: "KFT", rangeFact: "2.5–4.5 mg/dL [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Phosphorus is also called phosphate on some reports — mention both. Part of the KFT panel." },
    { slug: "bicarbonate", enSlug: "bicarbonate", testName: "Bicarbonate", panel: "KFT", panelToken: "KFT", rangeFact: "22–29 mEq/L [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", extra: "Bicarbonate is an electrolyte, often ordered together as an electrolyte panel within the KFT." },
  ],
  lipid: [
    { slug: "ldl-cholesterol", enSlug: "ldl-cholesterol", testName: "LDL Cholesterol", panel: "Lipid Profile", panelToken: "Lipid", rangeFact: "<100 mg/dL optimal [NCEP ATP III / RSSDI 2022]", citation: "[NCEP ATP III / RSSDI 2022]", extra: "Part of the Lipid Profile panel. Mention the RSSDI 2022 Indian targets: <100 mg/dL for the general population and <70 mg/dL for high-risk people." },
    { slug: "hdl-cholesterol", enSlug: "hdl-cholesterol", testName: "HDL Cholesterol", panel: "Lipid Profile", panelToken: "Lipid", rangeFact: "Men >40 mg/dL, Women >50 mg/dL [NCEP ATP III]", citation: "[NCEP ATP III]", extra: "Part of the Lipid Profile panel. For HDL, HIGHER is better — make this very clear, it is counterintuitive. A HIGH HDL is good, a LOW HDL is what a doctor watches." },
    { slug: "triglycerides", enSlug: "triglycerides", testName: "Triglycerides", panel: "Lipid Profile", panelToken: "Lipid", rangeFact: "<150 mg/dL [NCEP ATP III / RSSDI 2022]", citation: "[NCEP ATP III / RSSDI 2022]", extra: "Part of the Lipid Profile panel." },
    { slug: "vldl", enSlug: "vldl-cholesterol", testName: "VLDL Cholesterol", panel: "Lipid Profile", panelToken: "Lipid", rangeFact: "2–30 mg/dL [NCEP ATP III]", citation: "[NCEP ATP III]", extra: "VLDL is NOT measured directly — it is CALCULATED (usually Triglycerides ÷ 5). Say this clearly; the range is approximate. Part of the Lipid Profile panel." },
    { slug: "non-hdl-cholesterol", enSlug: "non-hdl-cholesterol", testName: "Non-HDL Cholesterol", panel: "Lipid Profile", panelToken: "Lipid", rangeFact: "<130 mg/dL [NCEP ATP III]", citation: "[NCEP ATP III]", extra: "Non-HDL Cholesterol is DERIVED (Total Cholesterol minus HDL) and represents all atherogenic lipoproteins. Say it is calculated. Part of the Lipid Profile panel." },
  ],
};

// The verbatim PANELS.md native-writing system prompt.
function system(cfg: LangCfg, panel: string): string {
  const extraAvoid = cfg.code === "es" || cfg.code === "pt"
    ? `\n- IMPORTANT: never use the letter sequences ${cfg.banned.map((b) => `"${b}"`).join(", ")} anywhere, even inside a longer word (avoid e.g. "se trata de", "procura", "tratamiento") — rephrase.`
    : `\n- NEVER use these phrases or their meaning: ${cfg.banned.join(" / ")}.`;
  return `You are writing a health reference page in ${cfg.language} for readers
who have just received a blood test report showing a ${panel} result.

You are NOT translating. Write fresh content for someone who
searches and thinks in ${cfg.language}.

You will be given: the parameter name, what it measures, its
reference ranges (ICMR-NIN / WHO / ADA / RSSDI / NCEP / KDIGO),
and the cited sources. Use these facts exactly. Do not invent numbers.

RULES:
- Write in natural, conversational ${cfg.language} in ${cfg.script}.
- Keep medical test names in English (RBC, WBC, MCH, eGFR, GGT, ALP, LDL, HDL, VLDL). People search these in English.
- Numbers and units stay in Latin digits (13.5, mg/dL, fL). For Arabic: do NOT convert to Arabic-Indic numerals.
- Write FAQ questions the way a person actually types them into Google in ${cfg.language}.
- Every factual claim carries its citation.
- NO health claims. NO diagnosis. NO medication or dose.
- Minimum 5 FAQs per page.
- The page must mention which panel this parameter belongs to: CBC, LFT, KFT or Lipid Profile.${extraAvoid}`;
}

function pagePrompt(seed: Seed): string {
  return `Write the page for the test "${seed.testName}" (part of the ${seed.panel} panel).
Facts you MUST use (do not invent any number):
- Reference range (include this string VERBATIM in "whatItMeasures", keep the bracket citation exactly): "${seed.rangeFact}"
- Cite the source: ${seed.citation}
- Mention the panel "${seed.panelToken}" somewhere in the body.
${seed.extra ? "- " + seed.extra : ""}
Return STRICT JSON only (no markdown fence). All string values written natively in this language's script, EXCEPT English test names, Latin digits and units:
{
  "h1": "the page heading — a natural question or phrase a person would search",
  "metaDescription": "120-150 characters, for search",
  "intro": "2-3 sentence opening: what this test measures and why it matters",
  "whatItMeasures": "1 short paragraph; include the reference range string verbatim with its citation, and mention the ${seed.panelToken} panel",
  "lowMeans": "1 short paragraph — what a LOW result may mean, framed as what a DOCTOR will consider, never a diagnosis",
  "highMeans": "1 short paragraph — what a HIGH result may mean, doctor-will-consider framing",
  "faqs": [ {"q":"a real search-style question","a":"1-3 sentence answer"} ]
}
The "faqs" array must contain EXACTLY 5 items.`;
}

interface Content {
  h1: string; metaDescription: string; intro: string; whatItMeasures: string;
  lowMeans: string; highMeans: string; faqs: { q: string; a: string }[];
}

function extractJson(text: string): Content {
  const c = text.replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  return JSON.parse(c.slice(c.indexOf("{"), c.lastIndexOf("}") + 1)) as Content;
}

const ARABIC_INDIC = /[٠-٩۰-۹]/; // Arabic-Indic + Extended
const BENGALI_DIGIT = /[০-৯]/;

function validate(cfg: LangCfg, seed: Seed, c: Content): string[] {
  const errs: string[] = [];
  const req: (keyof Content)[] = ["h1", "metaDescription", "intro", "whatItMeasures", "lowMeans", "highMeans"];
  for (const k of req) if (!c[k] || !String(c[k]).trim()) errs.push(`missing ${k}`);
  if (!Array.isArray(c.faqs) || c.faqs.length < 5) errs.push(`faqs must be >=5 (got ${c.faqs?.length ?? 0})`);
  else for (const f of c.faqs) if (!f.q?.trim() || !f.a?.trim()) errs.push("an faq has empty q/a");
  const all = [c.h1, c.metaDescription, c.intro, c.whatItMeasures, c.lowMeans, c.highMeans, ...(c.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" ");
  // No invented numbers: the exact cited range appears verbatim in whatItMeasures.
  if (!(c.whatItMeasures ?? "").includes(seed.rangeFact)) errs.push(`rangeFact not verbatim in whatItMeasures`);
  if (!all.includes(seed.citation)) errs.push(`citation ${seed.citation} absent`);
  // Panel name mentioned.
  if (!all.includes(seed.panelToken)) errs.push(`panel "${seed.panelToken}" not mentioned`);
  // Banned phrases (substring, matching the 5.2 grep).
  const low = all.toLowerCase();
  for (const b of cfg.banned) if (low.includes(b.toLowerCase())) errs.push(`banned phrase "${b}"`);
  // Native numerals forbidden (Western digits only).
  if (cfg.code === "ar" && ARABIC_INDIC.test(all)) errs.push("Arabic-Indic numerals present");
  if (cfg.code === "bn" && BENGALI_DIGIT.test(all)) errs.push("Bengali numerals present");
  return errs;
}

async function genOne(cfg: LangCfg, seed: Seed): Promise<Content | null> {
  for (let a = 0; a < 5; a++) {
    try {
      const c = extractJson(await callGemini(`${system(cfg, seed.panel)}\n\n${pagePrompt(seed)}`, "flash"));
      const errs = validate(cfg, seed, c);
      if (errs.length === 0) return c;
      process.stderr.write(`    ${cfg.code}/${seed.slug} attempt ${a + 1} invalid: ${errs.join("; ")}\n`);
    } catch (e) {
      process.stderr.write(`    ${cfg.code}/${seed.slug} attempt ${a + 1} error: ${(e as Error).message}\n`);
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return null;
}

const CACHE = join(REPO_ROOT, "content/understand/_pipeline/lang-panels.json");
type Cache = Record<string, Record<string, Content>>; // code -> slug -> content
function loadCache(): Cache { return existsSync(CACHE) ? (JSON.parse(readFileSync(CACHE, "utf8")) as Cache) : {}; }
function saveCache(c: Cache) { mkdirSync(dirname(CACHE), { recursive: true }); writeFileSync(CACHE, JSON.stringify(c, null, 2)); }

async function generate(panel: string) {
  const seeds = SEEDS[panel];
  const cache = loadCache();
  for (const cfg of LANGS) {
    cache[cfg.code] ??= {};
    for (const seed of seeds) {
      if (cache[cfg.code][seed.slug]) continue; // resume
      process.stderr.write(`  ${cfg.language} ${seed.slug}...\n`);
      const c = await genOne(cfg, seed);
      if (!c) { process.stderr.write(`  !! FAILED ${cfg.code}/${seed.slug}\n`); continue; }
      cache[cfg.code][seed.slug] = c;
      saveCache(cache);
      await new Promise((r) => setTimeout(r, 800));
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

/** Literal for an i18n LangParameterPage (te/kn/ml/ta/es/pt/bn/ar) — has lang + publishEnv. */
function i18nLiteral(code: string, seed: Seed, c: Content): string {
  const faqBlock = c.faqs.map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`).join("\n");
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
    faqs: [
${faqBlock}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
    publishEnv: "production",
  },`;
}

/** Literal for a Hindi HindiParameterPage — no lang, no publishEnv. */
function hiLiteral(seed: Seed, c: Content): string {
  const faqBlock = c.faqs.map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`).join("\n");
  return `  {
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
    faqs: [
${faqBlock}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
  },`;
}

function append(panel: string) {
  const seeds = SEEDS[panel];
  const cache = loadCache();
  for (const cfg of LANGS) {
    const path = cfg.code === "hi"
      ? join(REPO_ROOT, "content/hi/parameters.ts")
      : join(REPO_ROOT, `content/i18n/${cfg.code}.ts`);
    let src = readFileSync(path, "utf8");
    const rows: string[] = [];
    for (const seed of seeds) {
      const c = cache[cfg.code]?.[seed.slug];
      if (!c) { process.stderr.write(`  skip ${cfg.code}/${seed.slug}: no cached content\n`); continue; }
      if (new RegExp(`slug:\\s*${JSON.stringify(seed.slug)}(?![\\w-])`).test(src)) {
        process.stderr.write(`  skip ${cfg.code}/${seed.slug}: already present\n`);
        continue;
      }
      rows.push(cfg.code === "hi" ? hiLiteral(seed, c) : i18nLiteral(cfg.code, seed, c));
      process.stderr.write(`[${panel}] wrote ${cfg.code}/${seed.slug}\n`);
    }
    if (rows.length === 0) { process.stderr.write(`  ${cfg.code}: nothing to append\n`); continue; }
    // Insert before the FIRST "\n];" — the close of the PAGES/HINDI_PARAMETERS array.
    const idx = src.indexOf("\n];");
    if (idx === -1) throw new Error(`${cfg.code}: could not find closing "];"`);
    src = src.slice(0, idx) + "\n" + rows.join("\n") + src.slice(idx);
    writeFileSync(path, src);
    process.stderr.write(`  ${cfg.code}: appended ${rows.length} page(s)\n`);
  }
}

async function main() {
  const panelIdx = process.argv.indexOf("--panel");
  const panel = panelIdx >= 0 ? process.argv[panelIdx + 1] : "";
  if (!SEEDS[panel]) { console.error("usage: --panel <cbc|lft|kft|lipid> [--generate|--append]"); process.exit(1); }
  void LANG_BY_CODE;
  const mode = process.argv.includes("--generate") ? "generate" : process.argv.includes("--append") ? "append" : "both";
  if (mode !== "append") await generate(panel);
  if (mode !== "generate") append(panel);
}
main();
