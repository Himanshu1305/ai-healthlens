/**
 * scripts/gen-lang-pages.ts — CONTENT_NIGHT Task 2. NATIVE-LANGUAGE health pages
 * (WRITE, do not translate). One language per run (argv: hi|te|kn|ml). Uses the
 * verbatim native-writing system prompt. Numeric ranges are FIXED facts (already
 * cited to the same sources as English) so the model never invents a figure.
 * Output → content/understand/_pipeline/lang-<code>.json (version-controlled).
 *
 *   npx tsx scripts/gen-lang-pages.ts hi
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import { callGemini } from "@/lib/ai/providers/gemini";

interface LangConfig { code: string; language: string; script: string }
const LANGS: Record<string, LangConfig> = {
  hi: { code: "hi", language: "Hindi", script: "Devanagari" },
  te: { code: "te", language: "Telugu", script: "Telugu" },
  kn: { code: "kn", language: "Kannada", script: "Kannada" },
  ml: { code: "ml", language: "Malayalam", script: "Malayalam" },
};

interface Seed {
  slug: string; enSlug: string; testName: string; rangeFact: string; citation: string;
  foodHubSlug?: string; extra?: string;
}
const ALL_SEEDS: Record<string, Seed> = {
  hemoglobin: { slug: "hemoglobin", enSlug: "hemoglobin", testName: "Haemoglobin", rangeFact: "Men: 13.0–17.0 g/dL; Women: 12.0–15.0 g/dL [ICMR-NIN, 2020]", citation: "[ICMR-NIN, 2020]", foodHubSlug: "iron-rich-foods", extra: "Mention iron-rich foods (green leafy vegetables, lentils, jaggery) provide iron the body needs to make haemoglobin — a nutrition fact, never an instruction to eat or a promise it will raise haemoglobin." },
  "vitamin-d": { slug: "vitamin-d", enSlug: "vitamin-d-25-oh", testName: "Vitamin D (25-OH)", rangeFact: "Deficiency <12 ng/mL, Insufficiency 12–20 ng/mL, Sufficiency >20 ng/mL [ICMR, 2020]", citation: "[ICMR, 2020]", foodHubSlug: "vitamin-d-rich-foods" },
  hba1c: { slug: "hba1c", enSlug: "hba1c", testName: "HbA1c", rangeFact: "<5.7% (normal); 5.7–6.4% (prediabetes); ≥6.5% (consistent with a diabetes diagnosis) [ADA, 2024]", citation: "[ADA, 2024]" },
  tsh: { slug: "tsh", enSlug: "tsh", testName: "TSH", rangeFact: "0.4–4.0 mIU/L (adults) [ATA, 2014]", citation: "[ATA, 2014]" },
  "lipid-profile": { slug: "lipid-profile", enSlug: "total-cholesterol", testName: "Total Cholesterol", rangeFact: "Desirable: <200 mg/dL; Borderline High: 200–239 mg/dL; High: ≥240 mg/dL [NCEP ATP III, 2002]", citation: "[NCEP ATP III, 2002]", foodHubSlug: "fibre-rich-foods" },
  "uric-acid": { slug: "uric-acid", enSlug: "uric-acid", testName: "Uric Acid", rangeFact: "Men: 3.5–7.2 mg/dL; Women: 2.6–6.0 mg/dL [American College of Rheumatology, 2020]", citation: "[American College of Rheumatology, 2020]" },
  creatinine: { slug: "creatinine", enSlug: "creatinine", testName: "Creatinine", rangeFact: "Men: 0.7–1.3 mg/dL; Women: 0.6–1.1 mg/dL [KDIGO, 2024]", citation: "[KDIGO, 2024]" },
  "vitamin-b12": { slug: "vitamin-b12", enSlug: "vitamin-b12", testName: "Vitamin B12", rangeFact: "Normal: 200–900 pg/mL; Deficiency: <200 pg/mL [WHO, 2015]", citation: "[WHO, 2015]", foodHubSlug: "vitamin-b12-rich-foods" },
  calcium: { slug: "calcium", enSlug: "calcium", testName: "Calcium", rangeFact: "8.5–10.5 mg/dL [Endocrine Society, 2015]", citation: "[Endocrine Society, 2015]", foodHubSlug: "calcium-rich-foods" },
  "platelet-count": { slug: "platelet-count", enSlug: "platelet-count", testName: "Platelet Count", rangeFact: "1,50,000–4,00,000 /µL [CLSI, 2010]", citation: "[CLSI, 2010]" },
  esr: { slug: "esr", enSlug: "esr", testName: "ESR", rangeFact: "Men: 0–15 mm/hr; Women: 0–20 mm/hr (Westergren method) [ICSH, 2017]", citation: "[ICSH, 2017]" },
  crp: { slug: "crp", enSlug: "crp", testName: "CRP", rangeFact: "<10 mg/L for conventional CRP assays [WHO, 2014]", citation: "[WHO, 2014]" },
  "sgpt-alt": { slug: "sgpt-alt", enSlug: "alt-sgpt", testName: "SGPT (ALT)", rangeFact: "Men: 7–56 U/L; Women: 7–45 U/L [AASLD, 2023]", citation: "[AASLD, 2023]" },
  urea: { slug: "urea", enSlug: "urea", testName: "Urea", rangeFact: "15–40 mg/dL [KDIGO, 2024]", citation: "[KDIGO, 2024]" },
  "thyroid-profile": { slug: "thyroid-profile", enSlug: "tsh", testName: "Thyroid Profile", rangeFact: "TSH 0.4–4.0 mIU/L; Total T3 80–200 ng/dL; Total T4 5.0–12.0 µg/dL [ATA, 2014]", citation: "[ATA, 2014]", foodHubSlug: "selenium-rich-foods" },
};

const SLUGS: Record<string, string[]> = {
  hi: ["hemoglobin","vitamin-d","hba1c","tsh","lipid-profile","uric-acid","creatinine","vitamin-b12","calcium","platelet-count","esr","crp","sgpt-alt","urea","thyroid-profile"],
  te: ["hemoglobin","vitamin-d","hba1c","tsh","uric-acid"],
  kn: ["hemoglobin","vitamin-d","hba1c","tsh","uric-acid"],
  ml: ["hemoglobin","vitamin-d","hba1c","tsh","uric-acid"],
};

function system(cfg: LangConfig): string {
  return `You are writing a health reference page in ${cfg.language} for readers in India who have just received a lab report.

You are NOT translating an English page. You are writing a fresh page for someone who searches and thinks in ${cfg.language}.

You will be given: the parameter name, what it measures, its reference ranges, and the cited sources. Use these facts. Write the page yourself.

RULES:
- Write in natural, conversational ${cfg.language} in ${cfg.script}. A reader must not be able to tell this was written by a machine.
- Keep medical test names in English (HbA1c, TSH, ESR) — people search these in English even when the rest of the query is in ${cfg.language}.
- Numbers and units stay in Latin digits (13.5, mg/dL), never converted to ${cfg.script} numerals.
- Write FAQ questions the way a person would actually type them into Google in ${cfg.language} — not translations of English FAQs.
- Every factual claim carries its citation, exactly as the English content does.
- NO health claims, NO diagnosis, NO medication or dose. These rules apply in every language.
- Never write the equivalent of "cures", "treats", "medicine for" or "will fix".`;
}

function pagePrompt(seed: Seed): string {
  return `Write the page for the test "${seed.testName}".
Facts you must use (do not invent any number):
- Reference range (use EXACTLY this, keep the bracket citation): "${seed.rangeFact}"
- Cite the source: ${seed.citation}
${seed.extra ? "- " + seed.extra : ""}
Return STRICT JSON (no markdown fence), all string values written natively in this language's script (except English test names, Latin digits and units):
{
  "h1": "the page heading — a natural question or phrase a person would search",
  "metaDescription": "under 150 characters, for search",
  "intro": "2-3 sentence opening: what this test measures",
  "whatItMeasures": "1 short paragraph",
  "lowMeans": "1 short paragraph — what a LOW result may mean, framed as what a DOCTOR will consider, never a diagnosis",
  "highMeans": "1 short paragraph — what a HIGH result may mean, doctor-will-consider framing",
  ${seed.foodHubSlug ? '"foodsNote": "1 short paragraph on relevant foods as a cited nutrition fact, no instruction to eat,",' : ""}
  "faqs": [ {"q":"a real search-style question","a":"1-3 sentence answer"} ]  // exactly 5
}`;
}

function labelsPrompt(cfg: LangConfig): string {
  return `Return STRICT JSON with these UI labels written naturally in ${cfg.language} (${cfg.script}). Keep them short:
{
  "normalRange": "Normal range",
  "whatItMeasures": "What this test measures",
  "lowMeans": "What a low result means",
  "highMeans": "What a high result means",
  "foods": "Related foods",
  "faq": "Frequently asked questions",
  "source": "Source",
  "labsVary": "Every lab's range differs slightly — the range printed on your own report is the one that applies to you.",
  "readInEnglish": "Read this in English",
  "fullInfoEnglish": "Full information in English"
}`;
}

function extractJson(text: string): unknown {
  const c = text.replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  return JSON.parse(c.slice(c.indexOf("{"), c.lastIndexOf("}") + 1));
}
async function gen(label: string, prompt: string, sys: string): Promise<unknown> {
  for (let a = 0; a < 3; a++) {
    try { return extractJson(await callGemini(`${sys}\n\n${prompt}`, "flash")); }
    catch (e) { process.stderr.write(`  ${label} attempt ${a + 1}: ${(e as Error).message}\n`); await new Promise((r) => setTimeout(r, 2000)); }
  }
  return null;
}

async function main() {
  const code = process.argv[2];
  const cfg = LANGS[code];
  if (!cfg) { console.error("usage: gen-lang-pages.ts <hi|te|kn|ml>"); process.exit(1); }
  const out: Record<string, unknown> = { lang: cfg, labels: null, pages: {} as Record<string, unknown> };
  process.stderr.write(`generating labels for ${cfg.language}...\n`);
  out.labels = await gen("labels", labelsPrompt(cfg), system(cfg));
  await new Promise((r) => setTimeout(r, 2000));
  for (const slug of SLUGS[code]) {
    const seed = ALL_SEEDS[slug];
    process.stderr.write(`  ${cfg.language} ${slug}...\n`);
    (out.pages as Record<string, unknown>)[slug] = { seed, content: await gen(slug, pagePrompt(seed), system(cfg)) };
    await new Promise((r) => setTimeout(r, 2000));
  }
  const path = join(REPO_ROOT, `content/understand/_pipeline/lang-${code}.json`);
  writeFileSync(path, JSON.stringify(out, null, 2));
  process.stderr.write(`wrote ${path}\n`);
}
main();
