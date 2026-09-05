/**
 * tests/growth-doctor-pdf.test.ts — GROWTH Task 3. Verify the doctor-visit PDF
 * still works end-to-end after all sessions' changes, exercising the SAME pure
 * generator the production route calls (app/api/reports/[id]/doctor-summary):
 * buildDoctorSummaryData → renderDoctorSummaryPdf. Asserts the bytes are non-empty
 * and begin with the %PDF magic. Edge cases: a report with zero flagged parameters
 * still produces a PDF; a report with every parameter flagged produces one < 5 MB.
 */
import { describe, it, expect } from "vitest";
import {
  buildDoctorSummaryData,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";

function startsWithPdfMagic(bytes: Uint8Array): boolean {
  // "%PDF" = 0x25 0x50 0x44 0x46
  return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}

function fixtureData(params: DoctorSummaryParamInput[]) {
  return buildDoctorSummaryData({
    params,
    priorParams: [{ canonical: "Haemoglobin", value: 11.9, unit: "g/dL" }],
    questionGroups: [
      { group: "about_this_result", questions: ["What does this result mean for me?"] },
      { group: "what_to_do_next", questions: ["Should I repeat any test?"] },
    ],
    reportDate: "2026-08-01",
    uploadDate: "2026-08-02",
    labName: "MedPlus",
    personName: null,
    patientName: "Test Patient",
    generatedOn: "2026-09-06",
  });
}

const BASE_PARAMS: DoctorSummaryParamInput[] = [
  { canonical: "Haemoglobin", value: 12.4, unit: "g/dL", refLow: 12, refHigh: 15, hasRange: true, flag: "normal" },
  { canonical: "Platelet Count", value: 480, unit: "10^3/uL", refLow: 150, refHigh: 410, hasRange: true, flag: "high" },
  { canonical: "RBC Count", value: 4.7, unit: "Millions/cumm", refLow: 3.8, refHigh: 4.8, hasRange: true, flag: "normal" },
];

describe("GROWTH Task 3 — doctor PDF end-to-end (real fixture)", () => {
  it("produces a non-empty, valid %PDF from a real report fixture", async () => {
    const bytes = await renderDoctorSummaryPdf(fixtureData(BASE_PARAMS));
    expect(bytes.length).toBeGreaterThan(0);
    expect(startsWithPdfMagic(bytes), "must begin with %PDF").toBe(true);
  });

  it("edge: a report with no flagged parameters still generates a PDF", async () => {
    const allNormal = BASE_PARAMS.map((p) => ({ ...p, flag: "normal" }));
    const bytes = await renderDoctorSummaryPdf(fixtureData(allNormal));
    expect(bytes.length).toBeGreaterThan(0);
    expect(startsWithPdfMagic(bytes)).toBe(true);
  });

  it("edge: a report with every parameter flagged generates a PDF under 5 MB", async () => {
    // 40 flagged parameters — a maximal, multi-page report.
    const many: DoctorSummaryParamInput[] = Array.from({ length: 40 }, (_, i) => ({
      canonical: `Parameter ${i + 1}`,
      value: 999,
      unit: "mg/dL",
      refLow: 0,
      refHigh: 100,
      hasRange: true,
      flag: i % 2 === 0 ? "high" : "low",
    }));
    const bytes = await renderDoctorSummaryPdf(fixtureData(many));
    expect(bytes.length).toBeGreaterThan(0);
    expect(startsWithPdfMagic(bytes)).toBe(true);
    expect(bytes.length).toBeLessThan(5 * 1024 * 1024);
  });

  it("edge: a report with a parameter that has no printed range still renders", async () => {
    // R1 invariant surface: a flag with no range must render as 'No range printed',
    // not crash the generator.
    const noRange: DoctorSummaryParamInput[] = [
      { canonical: "Vitamin D (25-OH)", value: 18, unit: "ng/mL", refLow: null, refHigh: null, hasRange: false, flag: "low" },
    ];
    const bytes = await renderDoctorSummaryPdf(fixtureData(noRange));
    expect(startsWithPdfMagic(bytes)).toBe(true);
  });
});
