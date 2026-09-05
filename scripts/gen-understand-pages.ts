/**
 * scripts/gen-understand-pages.ts — GROWTH Tasks 8-16. Generate the results-focused
 * PROSE (intro + FAQs) for the /understand landing + condition pages via Gemini.
 * IMPORTANT: no numeric medical claim is generated here — every range/threshold on
 * the built page is DERIVED from the already-cited parameter data. Gemini only
 * writes the "I just got this result, what does it mean?" framing, so there is
 * nothing to hallucinate a citation for. Output → /tmp/understand-pages.json.
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { writeFileSync } from "node:fs";
import { callGemini } from "@/lib/ai/providers/gemini";
import { getParameterPage } from "@/content/parameters/data";

interface LandingSeed {
  slug: string;
  paramSlug: string;
  query: string;
}
interface ConditionSeed {
  slug: string;
  title: string;
  query: string;
  covers: string[];
}

const LANDINGS: LandingSeed[] = [
  // CBC
  { slug: "hemoglobin", paramSlug: "hemoglobin", query: "hemoglobin test results explained" },
  { slug: "wbc", paramSlug: "wbc", query: "white blood cell count results" },
  { slug: "platelets", paramSlug: "platelet-count", query: "platelet count results explained" },
  { slug: "hematocrit", paramSlug: "hematocrit-pcv", query: "hematocrit test results" },
  { slug: "rbc", paramSlug: "rbc", query: "RBC count normal range India" },
  // Diabetes
  { slug: "hba1c", paramSlug: "hba1c", query: "HbA1c test results explained India" },
  { slug: "fasting-glucose", paramSlug: "fasting-glucose", query: "fasting blood sugar results" },
  { slug: "insulin", paramSlug: "fasting-insulin", query: "fasting insulin test results" },
  { slug: "c-peptide", paramSlug: "c-peptide", query: "c-peptide test explained" },
  // Thyroid
  { slug: "tsh", paramSlug: "tsh", query: "TSH test results explained" },
  { slug: "t3", paramSlug: "total-t3", query: "T3 test results normal range" },
  { slug: "t4", paramSlug: "total-t4", query: "T4 free T4 test results" },
  { slug: "anti-tpo", paramSlug: "anti-tpo-antibody", query: "thyroid antibody test results" },
  // Liver
  { slug: "alt", paramSlug: "alt-sgpt", query: "ALT SGPT test results explained" },
  { slug: "ast", paramSlug: "ast-sgot", query: "AST SGOT test results" },
  { slug: "bilirubin", paramSlug: "total-bilirubin", query: "bilirubin test results explained" },
  { slug: "albumin", paramSlug: "albumin", query: "albumin test results" },
  // Kidney
  { slug: "creatinine", paramSlug: "creatinine", query: "creatinine test results explained" },
  { slug: "urea", paramSlug: "urea", query: "blood urea normal range India" },
  { slug: "uric-acid", paramSlug: "uric-acid", query: "uric acid test results explained" },
  { slug: "egfr", paramSlug: "egfr", query: "eGFR test results explained" },
  // Lipid
  { slug: "total-cholesterol", paramSlug: "total-cholesterol", query: "cholesterol test results India" },
  { slug: "ldl", paramSlug: "ldl-cholesterol", query: "LDL cholesterol results explained" },
  { slug: "hdl", paramSlug: "hdl-cholesterol", query: "HDL cholesterol results explained" },
  { slug: "triglycerides", paramSlug: "triglycerides", query: "triglyceride test results" },
  // Vitamins
  { slug: "vitamin-d", paramSlug: "vitamin-d-25-oh", query: "vitamin D test results explained" },
  { slug: "vitamin-b12", paramSlug: "vitamin-b12", query: "vitamin B12 test results India" },
  { slug: "ferritin", paramSlug: "ferritin", query: "ferritin test results explained" },
];

const CONDITIONS: ConditionSeed[] = [
  { slug: "diabetes-tests", title: "diabetes blood tests", query: "diabetes blood test results explained", covers: ["HbA1c", "fasting glucose", "fasting insulin", "C-peptide"] },
  { slug: "thyroid-tests", title: "thyroid blood tests", query: "thyroid test results explained India", covers: ["TSH", "T3", "T4", "Anti-TPO antibody"] },
  { slug: "liver-tests", title: "liver function tests", query: "liver function test results India", covers: ["ALT (SGPT)", "AST (SGOT)", "bilirubin", "albumin"] },
  { slug: "kidney-tests", title: "kidney function tests", query: "kidney function test results", covers: ["creatinine", "urea", "uric acid", "eGFR"] },
  { slug: "heart-health-tests", title: "heart-health blood tests", query: "cholesterol lipid panel results explained", covers: ["total cholesterol", "LDL", "HDL", "triglycerides"] },
  { slug: "anaemia-tests", title: "anaemia blood tests", query: "anaemia blood test results India", covers: ["haemoglobin", "ferritin", "serum iron", "TIBC", "vitamin B12", "folate"] },
  { slug: "vitamin-deficiency-tests", title: "vitamin deficiency blood tests", query: "vitamin deficiency blood test results", covers: ["vitamin B12", "vitamin D", "folate", "iron / ferritin"] },
  { slug: "pregnancy-tests", title: "pregnancy blood tests", query: "pregnancy blood tests explained", covers: ["haemoglobin", "ferritin", "folate", "calcium", "TSH"] },
  { slug: "annual-health-checkup", title: "full body checkup blood tests", query: "full body checkup blood test results explained India", covers: ["CBC", "blood sugar (HbA1c, fasting glucose)", "lipid profile", "liver function", "kidney function", "thyroid (TSH)", "vitamin D", "vitamin B12"] },
];

function landingPrompt(s: LandingSeed): string {
  const p = getParameterPage(s.paramSlug)!;
  return `You write patient-education content for an Indian lab-report explainer, ReadMyReport.
This is a "test results explained" landing page for: ${p.canonical} (${p.layTerm}).
Target search query: "${s.query}".

STRICT RULES:
- NO numbers, ranges or thresholds in your text (those are shown separately, already cited). Do not invent any figure.
- NO diagnosis language, NO "you have", NO health claims, NO "widely considered".
- NO medicine names or doses.
- Frame high/low as "what your doctor will consider", never a diagnosis of the reader.
- Plain, calm, everyday English. Short sentences.

Return STRICT JSON (no markdown fence):
{
  "intro": "2 sentences: what this test measures, in plain words. No numbers.",
  "affects": "1 sentence: what can affect this result (diet, time of day, illness) — factual, not prescriptive. No numbers.",
  "faqs": [ {"q":"question a person Googles after getting this result","a":"1-2 sentence answer, no numbers, no diagnosis"} ]  // exactly 3
}`;
}

function conditionPrompt(s: ConditionSeed): string {
  return `You write patient-education content for an Indian lab-report explainer, ReadMyReport.
This is a CONDITION overview page: "Understanding your ${s.title}". It groups these tests: ${s.covers.join(", ")}.
Target search query: "${s.query}".

STRICT RULES:
- NO numbers, ranges or thresholds. Do not invent any figure.
- NO diagnosis language, NO "you have", NO health claims, NO "widely considered".
- NO medicine names or doses.
- Explain what these tests measure TOGETHER and why a doctor orders them as a group. Never diagnose.
- Plain, calm, everyday English. Short sentences.

Return STRICT JSON (no markdown fence):
{
  "intro": "2-3 sentences: what this group of tests looks at together. No numbers.",
  "faqs": [ {"q":"question a person Googles","a":"1-2 sentence answer, no numbers, no diagnosis"} ]  // exactly 4
}`;
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  return JSON.parse(cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1));
}

async function gen(label: string, prompt: string): Promise<unknown> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return extractJson(await callGemini(prompt, "flash"));
    } catch (e) {
      process.stderr.write(`  ${label} attempt ${attempt + 1} failed: ${(e as Error).message}\n`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  return null;
}

async function main() {
  const out: { landings: Record<string, unknown>; conditions: Record<string, unknown> } = { landings: {}, conditions: {} };
  for (const s of LANDINGS) {
    process.stderr.write(`landing ${s.slug}...\n`);
    out.landings[s.slug] = await gen(s.slug, landingPrompt(s));
    await new Promise((r) => setTimeout(r, 2000));
  }
  for (const s of CONDITIONS) {
    process.stderr.write(`condition ${s.slug}...\n`);
    out.conditions[s.slug] = await gen(s.slug, conditionPrompt(s));
    await new Promise((r) => setTimeout(r, 2000));
  }
  writeFileSync("/tmp/understand-pages.json", JSON.stringify(out, null, 2));
  process.stderr.write("wrote /tmp/understand-pages.json\n");
}

main();
