/**
 * scripts/extraction2-multilab.ts — EXTRACTION2 Phase 7. Synthetic fixtures in the
 * HOUSE STYLES of the major Indian labs (structural patterns only, from
 * EXTRACTION_REPORT.md — headers, footers, method lines, unit + range conventions).
 * NO patient data. Runs each through the new path and records the hit rate.
 *
 *   npx tsx scripts/extraction2-multilab.ts
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { structuredExtract } from "@/lib/pipeline/structured-extract";
import { validateEvidence } from "@/lib/pipeline/evidence-validator";

interface LabSample {
  lab: string;
  printedParams: number; // real measured tests a human counts in the text
  text: string;
}

const SAMPLES: LabSample[] = [
  {
    lab: "MedPlus (vertical, split units, method lines)",
    printedParams: 6,
    text: `MedPlus Diagnostics Centre
NABL Accredited Laboratory
Page 1 of 4
COMPLETE BLOOD COUNT
Haemoglobin
Method: Photometric
13.4 g/dL
13.0 - 17.0
RBC Count
Method: HD focussed DC Detection
4.31 Millions/
cumm
3.8 - 4.8
Platelet Count
Method: HD focussed DC Detection
1.85 Lakhs/
cumm
1.5-4.0
Total Leukocyte Count
9800 /cumm
4000-11000
Glucose - Fasting
Method: Hexokinase
122 mg/dL 70-100
Hemoglobin A1c
Method: HPLC
6.6 % 0-5.7`,
  },
  {
    lab: "TATA 1mg (name value unit, banded vitamin D, lab-name header)",
    printedParams: 4,
    text: `TATA 1mg Labs
Accredited by NABL & CAP
Transferrin Saturation 28.4 % 20 - 50
Serum Ferritin 45.2 ng/mL 30 - 400
Vitamin D (25-OH) 31.9 ng/mL Deficiency:< 20, Insufficiency:20-29, Sufficiency:30 - 100, Toxicity possible:> 100
Vitamin B12 512 pg/mL 211 - 911
www.1mg.com | care@1mg.com`,
  },
  {
    lab: "SRL Diagnostics (tabular, footer noise)",
    printedParams: 5,
    text: `SRL Diagnostics Pvt Ltd
Test Name        Result   Unit    Bio. Ref. Interval
Total Cholesterol  164    mg/dL   < 200
Triglycerides      130    mg/dL   < 150
HDL Cholesterol    38     mg/dL   >= 40
LDL Cholesterol    118    mg/dL   < 100
VLDL Cholesterol   26     mg/dL   < 30
Page 2 of 6  |  Phone: 022-3988-5050  |  This is a computer generated report`,
  },
  {
    lab: "Dr Lal PathLabs (method column, en-dash ranges)",
    printedParams: 5,
    text: `Dr Lal PathLabs
LIVER FUNCTION TEST
Bilirubin Total      0.8   mg/dL   0.3–1.2
SGOT (AST)           28    U/L     15–40
SGPT (ALT)           32    U/L     10–49
Alkaline Phosphatase 96    U/L     40–129
Total Protein        7.2   g/dL    6.4–8.3
NABL MC-2079`,
  },
  {
    lab: "Thyrocare (thyroid panel, detection limit, interpretation note)",
    printedParams: 4,
    text: `THYROCARE
THYROID PROFILE - TOTAL
Triiodothyronine (T3)   1.15  ng/mL   0.6 - 1.81
Thyroxine (T4)          8.9   µg/dL   4.5 - 12.6
TSH - Ultrasensitive    <0.005 µIU/mL  0.35 - 5.50
Anti TPO                12.4  IU/mL   < 34
Interpretation of Results
TSH is the most sensitive marker for primary thyroid dysfunction.`,
  },
  {
    lab: "Apollo (mixed numeric + qualitative + urine panel)",
    printedParams: 6,
    text: `Apollo Diagnostics
Blood Group & Rh Typing   B Positive
HIV I & II Antibody   Method: CLIA   Non-Reactive
HBsAg   Non-Reactive
URINE ROUTINE
Colour   Pale Yellow
Albumin   Nil
Pus Cells   2-3 /hpf`,
  },
];

async function main() {
  let totalPrinted = 0;
  let totalExtracted = 0;
  for (const s of SAMPLES) {
    const rows = await structuredExtract(s.text);
    const { valid, rejected } = validateEvidence(rows ?? [], s.text);
    totalPrinted += s.printedParams;
    totalExtracted += valid.length;
    console.log(`\n### ${s.lab}`);
    console.log(`  printed=${s.printedParams} extracted(valid)=${valid.length} rejected=${rejected.length}`);
    for (const r of valid) console.log(`   ✓ ${r.name} = ${r.value ?? r.valueText} ${r.unit ?? ""} [${r.refLow}, ${r.refHigh}]`);
    for (const rj of rejected) console.log(`   ✗ ${rj.row.name} — ${rj.reason}`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  console.log(`\n================\nhit rate: ${totalExtracted}/${totalPrinted} printed parameters extracted`);
}

main();
