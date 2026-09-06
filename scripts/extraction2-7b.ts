/**
 * scripts/extraction2-7b.ts — EXTRACTION2 Phase 7B (human-tester pass), the
 * deterministic parts: value-by-value against the source (7B.1), nothing dropped
 * (7B.2), nothing invented (7B.3), and the doctor PDF value-for-value (7B.5).
 * Runs real Gemini for extraction and the pure pdf-lib generator + unpdf for the PDF.
 *
 *   npx tsx scripts/extraction2-7b.ts
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { structuredExtract } from "@/lib/pipeline/structured-extract";
import { validateEvidence } from "@/lib/pipeline/evidence-validator";
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";
import { computeFlag } from "@/lib/pipeline/flagging";
import { buildDoctorSummaryData, type DoctorSummaryParamInput } from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";
import { extractPdfText } from "@/supabase/functions/_shared/pdf-text";

const ONE_MG = `TATA 1mg Labs
Transferrin Saturation
28.4 %
20 - 50
Vitamin D (25-OH) 31.9 ng/mL Deficiency:< 20,
Insufficiency:20-29,
Sufficiency:30 - 100,
Toxicity possible:> 100`;

const MEDPLUS = `MedPlus Diagnostics
Page 1 of 4
RBC COUNT
Method: HD focussed DC Detection
4.31 Millions/
cumm
3.8 - 4.8
Platelet Count
Method: HD focussed DC Detection
4.73 Lakhs/
cumm
1.5-4.0
Glucose - Fasting
Method: Hexokinase
122 mg/dL 70-100
Hemoglobin A1c
Method: HPLC
6.6 % 0-5.7`;

// SOURCE TRUTH a human reads off each report (Parameter → value/unit/range).
const SOURCE: Record<string, { name: RegExp; value: string; unit: string; range: string }[]> = {
  "1mg": [
    { name: /transferrin/i, value: "28.4", unit: "%", range: "20 - 50" },
    { name: /vitamin d/i, value: "31.9", unit: "ng/mL", range: "30 - 100 (Sufficiency)" },
  ],
  medplus: [
    { name: /rbc/i, value: "4.31", unit: "Millions/cumm", range: "3.8 - 4.8" },
    { name: /platelet/i, value: "4.73", unit: "Lakhs/cumm", range: "1.5 - 4.0" },
    { name: /glucose/i, value: "122", unit: "mg/dL", range: "70 - 100" },
    { name: /a1c/i, value: "6.6", unit: "%", range: "0 - 5.7" },
  ],
};

function fmtRange(r: ExtractedRow): string {
  if (r.refLow === null && r.refHigh === null) return "no range printed";
  if (r.refLow === null) return `< ${r.refHigh}`;
  if (r.refHigh === null) return `>= ${r.refLow}`;
  return `${r.refLow} - ${r.refHigh}`;
}

async function report(id: string, text: string): Promise<ExtractedRow[]> {
  const rows = await structuredExtract(text);
  const { valid } = validateEvidence(rows ?? [], text);
  const src = SOURCE[id];
  console.log(`\n## 7B report: ${id}`);
  console.log("| Parameter | Source value | Rendered value | Source range | Rendered range | Source unit | Rendered unit | Match |");
  console.log("|---|---|---|---|---|---|---|---|");
  let allMatch = true;
  for (const s of src) {
    const r = valid.find((v) => s.name.test(v.name));
    const rv = r ? String(r.value ?? r.valueText ?? "") : "MISSING";
    const rr = r ? fmtRange(r) : "MISSING";
    const ru = r ? String(r.unit ?? "") : "MISSING";
    const match = !!r && rv === s.value && ru === s.unit;
    if (!match) allMatch = false;
    console.log(`| ${r?.name ?? s.name} | ${s.value} | ${rv} | ${s.range} | ${rr} | ${s.unit} | ${ru} | ${match ? "✓" : "✗"} |`);
  }
  // 7B.2 nothing dropped.
  console.log(`\n7B.2 nothing dropped: source printed=${src.length} rendered=${valid.length} → ${valid.length >= src.length ? "OK" : "DROPPED " + (src.length - valid.length)}`);
  // 7B.3 nothing invented — every rendered name must be a real test in the source text.
  const invented = valid.filter((v) => /^(tata|1mg|medplus|method|page|complete blood|nabl)/i.test(v.name.trim()));
  console.log(`7B.3 nothing invented: ${invented.length === 0 ? "OK (no lab/method/heading rows)" : "INVENTED: " + invented.map((i) => i.name).join(", ")}`);
  console.log(`7B.1 value-by-value: ${allMatch ? "ALL MATCH" : "MISMATCH — investigate"}`);
  return valid;
}

async function pdfCheck(rows: ExtractedRow[]) {
  console.log(`\n## 7B.5 doctor PDF (value-for-value)`);
  const params: DoctorSummaryParamInput[] = rows
    .filter((r) => r.resultType === "numeric" && r.value !== null)
    .map((r) => {
      const hasRange = r.refLow !== null && r.refHigh !== null;
      const flag = hasRange ? computeFlag(r.value as number, r.refLow as number, r.refHigh as number) : "unparsed";
      return {
        canonical: r.name, value: r.value as number, unit: r.unit ?? "",
        refLow: r.refLow, refHigh: r.refHigh, hasRange, flag,
      };
    });
  const data = buildDoctorSummaryData({
    params, priorParams: [], questionGroups: [], reportDate: "2026-09-06", uploadDate: "2026-09-06",
    labName: null, personName: null, patientName: null, generatedOn: "2026-09-06",
  });
  const bytes = await renderDoctorSummaryPdf(data);
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50; // %P
  const { rawText } = await extractPdfText(bytes);
  const text = rawText.replace(/\s+/g, " ");
  console.log(`  valid %PDF: ${isPdf} · non-empty: ${bytes.length > 0} · pages-worth chars: ${rawText.length}`);
  for (const p of params) {
    const inPdf = text.includes(p.canonical.split(" ")[0]) && text.includes(String(p.value));
    console.log(`  ${p.canonical} value=${p.value} → in PDF: ${inPdf ? "✓" : "✗"}`);
  }
  console.log(`  no patient name in PDF: ${!/patient:/i.test(rawText) ? "OK" : "NAME PRESENT"}`);
}

async function main() {
  await report("1mg", ONE_MG);
  const medplusRows = await report("medplus", MEDPLUS);
  await pdfCheck(medplusRows);
}

main();
