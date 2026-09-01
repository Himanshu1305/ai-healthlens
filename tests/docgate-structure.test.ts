/**
 * tests/docgate-structure.test.ts — Phase 1 of the document gate.
 *
 * The shared structural detector must PASS every real lab-report shape (single-
 * and multi-panel, minimal, and unusual-unit) and REJECT the obviously-wrong
 * documents (radiology narrative, prescription, empty, prose-with-one-number).
 * Calibrated against the real report text this project's fixtures actually carry.
 *
 * Guiding rule (1.3): a borderline case defaults to PASS at `low` confidence —
 * the gate rejects obvious non-lab-reports, it is not a strict validator.
 */
import { describe, it, expect } from "vitest";
import { checkLabReportStructure } from "@/supabase/functions/_shared/document-gate";

// --- Real report text (verbatim from the day9 PDF-text fixtures) -------------
const MEDPLUS_TEXT = `MEDPLUS DIAGNOSTICS LABORATORY
Patient Name: Ramesh Kumar    Age/Sex: 45 / Male
Sample Drawn: 10-Oct-2024
Reported On: 15-Oct-2024
Test            Result   Unit     Reference Range
Hemoglobin      15.1     g/dL     13.0 - 17.0
HbA1c           6.9      %        4.0 - 5.7`;

// A fuller real-shape CBC (the shape the vision path transcribes, reconstructed).
const CBC_TEXT = `SUNRISE DIAGNOSTICS
Complete Blood Count
Hemoglobin        11.4    g/dL          12.0 - 15.0
RBC Count         3.53    million/µL    3.8 - 4.8
Platelet Count    140     10^3/µL       150 - 410
MCV               82.1    fL            80 - 100
MCH               27.3    pg            27 - 32`;

// A synthetic multi-panel report (CBC + Lipid + Thyroid in one document) — the
// exact shape the downstream inventory flags as must-not-be-misclassified.
const MULTI_PANEL_TEXT = `COMPLETE BLOOD COUNT
Hemoglobin        14.2    g/dL          13.0 - 17.0
WBC Count         7200    /µL           4000 - 11000
Platelet Count    250000  /µL           150000 - 410000
LIPID PROFILE
Total Cholesterol 190     mg/dL         125 - 200
HDL Cholesterol   45      mg/dL         40 - 60
LDL Cholesterol   110     mg/dL         < 100
THYROID PROFILE
TSH               2.1     µIU/mL        0.4 - 4.0
Free T4           1.3     ng/dL         0.8 - 1.8`;

// A valid report using an unusual unit NOT in the detector's unit list
// (µkat/L). It must still pass on the OTHER signals (range density), without the
// unit list being extended.
const UNUSUAL_UNIT_TEXT = `LIVER FUNCTION PANEL
Alanine aminotransferase   0.35   µkat/L   0.10 - 0.68
Aspartate aminotransferase 0.40   µkat/L   0.10 - 0.75
Alkaline phosphatase       1.20   µkat/L   0.50 - 2.00
Gamma glutamyl transferase 0.30   µkat/L   0.10 - 0.55`;

// A minimal but valid single-parameter report.
const MINIMAL_TEXT = `Blood Sugar Fasting   92   mg/dL   70 - 100`;

// --- Non-lab-report documents (must be rejected) -----------------------------
const RADIOLOGY_NARRATIVE = `MRI OF THE LUMBAR SPINE
There is mild disc desiccation at the L4 vertebral level with a small
posterior disc bulge gently indenting the thecal sac. No significant central
canal stenosis is seen. The visualised conus and cord signal are normal.
Vertebral body heights and alignment are maintained throughout.
Impression: mild degenerative change without nerve root compression.`;

const PRESCRIPTION_TEXT = `Dr. A. Sharma, MBBS, MD (Internal Medicine)
Rx
Tab Paracetamol twice daily after food for three days
Cap Amoxicillin thrice daily for five days
Syrup Ambroxol at bedtime
Advise rest and plenty of oral fluids. Review if fever persists.`;

const PROSE_ONE_NUMBER = `The patient was advised to rest for a few days and to
return to the clinic if symptoms do not settle. A follow-up was suggested in
about 2 weeks, along with general reassurance about the overall condition.`;

describe("docgate structure — positive (real report shapes pass)", () => {
  it("the real MedPlus report passes with high confidence", () => {
    const r = checkLabReportStructure(MEDPLUS_TEXT);
    expect(r.isLabReport).toBe(true);
    expect(r.confidence).toBe("high");
  });

  it("a fuller real CBC passes with high confidence", () => {
    const r = checkLabReportStructure(CBC_TEXT);
    expect(r.isLabReport).toBe(true);
    expect(r.confidence).toBe("high");
  });

  it("a multi-panel report (CBC + Lipid + Thyroid) passes with high confidence", () => {
    const r = checkLabReportStructure(MULTI_PANEL_TEXT);
    expect(r.isLabReport).toBe(true);
    expect(r.confidence).toBe("high");
  });

  it("a report with an unusual unit not in the list still passes (on range density, not the unit)", () => {
    const r = checkLabReportStructure(UNUSUAL_UNIT_TEXT);
    // Passes at least at `low`; here range-density is high enough for `high`.
    expect(r.isLabReport).toBe(true);
    // Documents the calibration choice: the unit list was NOT extended; the
    // ranges + numeric density carry it.
    expect(r.signals.join(" ")).toMatch(/ranges:[4-9]/);
  });
});

describe("docgate structure — negative (obvious non-lab-reports rejected)", () => {
  it("a radiology narrative (no units, no ranges) is rejected", () => {
    const r = checkLabReportStructure(RADIOLOGY_NARRATIVE);
    expect(r.isLabReport).toBe(false);
  });

  it("a prescription (drug names, no lab units, no ranges) is rejected", () => {
    const r = checkLabReportStructure(PRESCRIPTION_TEXT);
    expect(r.isLabReport).toBe(false);
  });

  it("mostly prose with one incidental number is rejected", () => {
    const r = checkLabReportStructure(PROSE_ONE_NUMBER);
    expect(r.isLabReport).toBe(false);
  });

  it("empty text is rejected", () => {
    expect(checkLabReportStructure("").isLabReport).toBe(false);
    expect(checkLabReportStructure("   ").isLabReport).toBe(false);
  });

  it("near-empty text is rejected", () => {
    expect(checkLabReportStructure("Report").isLabReport).toBe(false);
    expect(checkLabReportStructure("Lab report page 1").isLabReport).toBe(false);
  });
});

describe("docgate structure — edge (calibration boundaries)", () => {
  it("a minimal single-parameter report still passes (borderline → PASS, per 1.3)", () => {
    const r = checkLabReportStructure(MINIMAL_TEXT);
    expect(r.isLabReport).toBe(true);
  });

  it("a borderline case (some signals, not all) defaults to PASS at low confidence", () => {
    // One unit + one range, thin text — exactly the borderline the rule lets
    // through rather than risk rejecting an unfamiliar real report.
    const r = checkLabReportStructure("Vitamin D 28 ng/mL 30 - 100");
    expect(r.isLabReport).toBe(true);
    expect(r.confidence).toBe("low");
  });

  it("every signal is reported for debugging (never PII)", () => {
    const r = checkLabReportStructure(MEDPLUS_TEXT);
    expect(r.signals.some((s) => s.startsWith("units:"))).toBe(true);
    expect(r.signals.some((s) => s.startsWith("ranges:"))).toBe(true);
    expect(r.signals.some((s) => s.startsWith("numericDensity:"))).toBe(true);
    // No patient identifiers leak into the signals.
    expect(r.signals.join(" ")).not.toMatch(/Ramesh|Kumar/);
  });
});
