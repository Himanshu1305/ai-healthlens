/**
 * tests/redesign-pdf.test.ts — PHASE 6. The doctor PDF is generated IN-RUNTIME
 * (pdf-lib), so it works with no external service and is fully testable here: we
 * render the real bytes and extract the text with unpdf to assert the content is
 * actually present. This is the fix for the broken button (missing Browser
 * Rendering secrets) — the PDF no longer depends on them.
 */
import { describe, it, expect } from "vitest";
import { extractText, getDocumentProxy } from "unpdf";
import { buildDoctorSummaryData, type DoctorSummaryParamInput } from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";

function param(over: Partial<DoctorSummaryParamInput> & { canonical: string; flag: string }): DoctorSummaryParamInput {
  return {
    value: 10,
    unit: "u",
    refLow: 0,
    refHigh: 20,
    hasRange: true,
    ...over,
  };
}

function data(params: DoctorSummaryParamInput[], over: Record<string, unknown> = {}) {
  return buildDoctorSummaryData({
    params,
    priorParams: [],
    questionGroups: [{ group: "about_this_result", questions: ["What does my result mean for me?"] }],
    reportDate: "2026-08-01",
    uploadDate: "2026-08-02",
    labName: "Test Lab",
    personName: null,
    patientName: "Test Patient",
    generatedOn: "2026-08-30",
    ...over,
  });
}

async function textOf(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return text.replace(/\s+/g, " ");
}

function isPdf(bytes: Uint8Array): boolean {
  return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}

describe("PHASE 6 — the PDF generator (positive)", () => {
  it("produces a document with every flagged parameter, the summary and the questions; begins with %PDF-", async () => {
    const bytes = await renderDoctorSummaryPdf(
      data([
        param({ canonical: "Hemoglobin", value: 11.4, unit: "g/dL", refLow: 12, refHigh: 15, flag: "borderline_low", bodyRole: "Haemoglobin carries oxygen." }),
        param({ canonical: "RBC", value: 3.53, unit: "million/uL", refLow: 3.8, refHigh: 4.8, flag: "low" }),
        param({ canonical: "Platelet Count", value: 250, unit: "10^3/uL", refLow: 150, refHigh: 400, flag: "normal" }),
      ]),
    );
    expect(isPdf(bytes)).toBe(true);
    const t = await textOf(bytes);
    expect(t).toContain("Hemoglobin");
    expect(t).toContain("RBC");
    expect(t).toContain("Reading of your report"); // the summary section
    expect(t).toContain("Questions to ask your doctor");
    expect(t).toContain("What does my result mean"); // the question text
  });

  it("carries the pattern-layer reading (FIXES3 finding 7/14: pattern, not a restated one-liner)", async () => {
    // The founder's shape (Hb + RBC below range, MCV normal) fires the
    // normocytic-anaemia pattern. The PDF reading names the PATTERN a doctor
    // uses (the "so what" only visible reading the whole report) — it no longer
    // restates each parameter's card one-liner (finding 7).
    const bytes = await renderDoctorSummaryPdf(
      data([
        param({ canonical: "Hemoglobin", value: 11.4, unit: "g/dL", refLow: 12, refHigh: 15, flag: "borderline_low", bodyRole: "Haemoglobin carries oxygen from your lungs." }),
        param({ canonical: "RBC", value: 3.53, unit: "million/uL", refLow: 3.8, refHigh: 4.8, flag: "low" }),
        param({ canonical: "MCV", value: 98.3, unit: "fL", refLow: 83, refHigh: 101, flag: "normal" }),
      ]),
    );
    const t = await textOf(bytes);
    expect(t).toContain("normocytic anaemia");
    expect(t).not.toContain("carries oxygen from your lungs"); // no card one-liner
  });
});

describe("PHASE 6 — the PDF generator (negative)", () => {
  it("status is never colour alone — every status cell carries a WORD", async () => {
    const bytes = await renderDoctorSummaryPdf(
      data([
        param({ canonical: "Potassium", value: 6.9, unit: "mmol/L", refLow: 3.5, refHigh: 5.1, flag: "critical_high" }),
        param({ canonical: "LDL Cholesterol", value: 160, unit: "mg/dL", refLow: 0, refHigh: 100, flag: "high" }),
        param({ canonical: "MCV", value: 90, unit: "fL", refLow: 83, refHigh: 101, flag: "normal" }),
      ]),
    );
    const t = await textOf(bytes);
    expect(t).toContain("Critical"); // the critical WORD, not just a red colour
    expect(t).toContain("High");
    expect(t).toContain("Within range");
  });

  it("never emits HTML masquerading as a PDF (bytes begin with %PDF-, not '<')", async () => {
    const bytes = await renderDoctorSummaryPdf(data([param({ canonical: "MCV", flag: "normal" })]));
    expect(isPdf(bytes)).toBe(true);
    expect(String.fromCharCode(bytes[0])).not.toBe("<");
  });
});

describe("PHASE 6 — the PDF generator (edge)", () => {
  it("a report with no flagged values produces a valid 'all within range' PDF", async () => {
    const bytes = await renderDoctorSummaryPdf(
      data([param({ canonical: "MCV", flag: "normal" }), param({ canonical: "TSH", flag: "normal" })]),
    );
    expect(isPdf(bytes)).toBe(true);
    expect(await textOf(bytes)).toContain("within your lab's reference ranges");
  });

  it("a 40-parameter report paginates without losing any row", async () => {
    const params = Array.from({ length: 40 }, (_, i) =>
      param({ canonical: `Parameter${i}`, value: 5, unit: "u", refLow: 0, refHigh: 10, flag: "normal" }),
    );
    const bytes = await renderDoctorSummaryPdf(data(params));
    const t = await textOf(bytes);
    for (let i = 0; i < 40; i++) expect(t, `Parameter${i} must appear`).toContain(`Parameter${i}`);
  });
});
