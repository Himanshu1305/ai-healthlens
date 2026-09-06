/**
 * scripts/extraction2-cost.ts — EXTRACTION2 Phase 6. Measure tokens, cost and
 * wall-clock for a realistic ~13-page multi-panel report through the structured
 * path (real Gemini). No patient data — structural patterns + generic values only.
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { structuredExtract } from "@/lib/pipeline/structured-extract";
import { validateEvidence } from "@/lib/pipeline/evidence-validator";
import { estimateCost } from "@/lib/ai/index";
import { GoogleGenerativeAI } from "@google/generative-ai";

// A dense, multi-panel report in a typical Indian house style (headers, method
// lines, split units, banded ranges) — ~60 parameters across CBC/LFT/KFT/lipid/
// thyroid/diabetes/vitamins, repeated to approximate a 13-page document.
const PANEL = `MedPlus Diagnostics — NABL Accredited
Page {P} of 13
Haemoglobin  13.2 g/dL  13.0 - 17.0
RBC Count  Method: HD focussed DC Detection  4.31 Millions/\ncumm  3.8 - 4.8
Total WBC Count  7200 /cumm  4000 - 11000
Platelet Count  4.73 Lakhs/\ncumm  1.5-4.0
Hematocrit  40.1 %  40 - 50
MCV  87.8 fL  83 - 101
Glucose - Fasting  Method: Hexokinase  122 mg/dL  70-100
Hemoglobin A1c  Method: HPLC  6.6 %  0-5.7
Total Cholesterol  164 mg/dL  Low (desirable): < 200
Triglycerides  83 mg/dL  Normal: <150
HDL Cholesterol  26 mg/dL  Low risk >= 40
LDL Cholesterol  110 mg/dL  Optimal: < 100
Urea  24 mg/dL  15 - 40
Creatinine  0.9 mg/dL  0.6 - 1.3
Uric Acid  Uricase  4.4 mg/dL  3.5 - 8.5
SGPT (ALT)  32 U/L  0 - 45
SGOT (AST)  28 U/L  0 - 40
Total Bilirubin  0.8 mg/dL  0.2 - 1.2
TSH  Method: CLIA  <0.005 µIU/mL  0.35 - 5.50
Vitamin D (25-OH)  31.9 ng/mL  Deficiency:< 20, Insufficiency:20-29, Sufficiency:30 - 100
Vitamin B12  420 pg/mL  211 - 911
HIV I & II Antibody  Method: CLIA  Non-Reactive`;

function buildDoc(pages: number): string {
  const out: string[] = [];
  for (let p = 1; p <= pages; p++) out.push(PANEL.replace("{P}", String(p)));
  return out.join("\n\n");
}

async function main() {
  const doc = buildDoc(13);
  console.log(`document chars=${doc.length} (~13 pages, ~${21 * 13} printed parameters)`);

  // Direct token count via the SDK (no schema) for the input size.
  const key = process.env.GEMINI_API_KEY!;
  const genAI = new GoogleGenerativeAI(key);
  try {
    const m = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
    const ct = await m.countTokens(doc);
    console.log(`countTokens(document only) = ${ct.totalTokens}`);
  } catch (e) {
    console.log(`countTokens skipped: ${(e as Error).message}`);
  }

  const t0 = Date.now();
  const rows = await structuredExtract(doc);
  const elapsed = Date.now() - t0;
  const { valid, rejected } = validateEvidence(rows ?? [], doc);
  console.log(`\nstructuredExtract: ${rows?.length ?? 0} rows, ${valid.length} valid, ${rejected.length} rejected`);
  console.log(`wall-clock: ${elapsed} ms`);
  // The [extract2] log line above prints tokensIn/tokensOut; recompute cost here
  // from the response usage is not returned by structuredExtract, so estimate from
  // a representative split (logged separately). Report the observed [extract2] line.
}

main();
