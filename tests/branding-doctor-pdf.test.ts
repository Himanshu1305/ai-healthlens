import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildDoctorSummaryData, type DoctorSummaryParamInput } from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";
import { extractPdfText } from "../supabase/functions/_shared/pdf-text";
import { brand } from "@/lib/brand";

/**
 * Phase 6 (branding) — the doctor sheet carries the mark + wordmark in the
 * header and the tagline in the footer, without pushing clinical content onto
 * an extra page. Rendered in-runtime with pdf-lib. The disclaimer is unchanged.
 */
const ROOT = process.cwd();
const norm = (s: string) => s.replace(/\s+/g, "");

function fixture(params: DoctorSummaryParamInput[]) {
  return buildDoctorSummaryData({
    params,
    priorParams: [],
    questionGroups: [{ group: "discuss", questions: ["Why is my hemoglobin above the range?"] }],
    reportDate: "2026-08-01",
    uploadDate: "2026-08-01",
    labName: "MedPlus",
    personName: null,
    patientName: null,
    generatedOn: "2026-08-30",
  });
}

const SMALL: DoctorSummaryParamInput[] = [
  { canonical: "Hemoglobin", value: 17.9, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "high", explanation: "carries oxygen" },
  { canonical: "Fasting Glucose", value: 92, unit: "mg/dL", refLow: 70, refHigh: 100, hasRange: true, flag: "normal" },
];

describe("doctor PDF — positive", () => {
  it("is a real PDF (starts with %PDF-)", async () => {
    const bytes = await renderDoctorSummaryPdf(fixture(SMALL));
    const head = String.fromCharCode(...bytes.slice(0, 5));
    expect(head).toBe("%PDF-");
  });

  it("contains the brand name and the tagline", async () => {
    const bytes = await renderDoctorSummaryPdf(fixture(SMALL));
    const { rawText } = await extractPdfText(bytes);
    expect(norm(rawText)).toContain(norm(brand.name));
    expect(norm(rawText)).toContain(norm(brand.tagline));
  });

  it("still contains the flagged parameter, the summary and the questions", async () => {
    const bytes = await renderDoctorSummaryPdf(fixture(SMALL));
    const { rawText } = await extractPdfText(bytes);
    const t = norm(rawText);
    expect(t).toContain(norm("Values worth discussing"));
    expect(t).toContain(norm("Hemoglobin"));
    expect(t).toContain(norm("Questions to ask your doctor"));
    expect(t).toContain(norm("Why is my hemoglobin above the range?"));
  });
});

describe("doctor PDF — negative (critical)", () => {
  it("the logo does not push clinical content onto an extra page (a small report stays 1 page)", async () => {
    const bytes = await renderDoctorSummaryPdf(fixture(SMALL));
    const { pageCount } = await extractPdfText(bytes);
    expect(pageCount).toBe(1);
  });

  it("the medical disclaimer is still present, unchanged", async () => {
    const bytes = await renderDoctorSummaryPdf(fixture(SMALL));
    const { rawText } = await extractPdfText(bytes);
    expect(norm(rawText)).toContain(norm("not a substitute for professional medical advice"));
    expect(norm(rawText)).toContain(norm("Always consult a qualified clinician"));
  });

  it("a generation failure returns a clear typed error, never HTML named as a PDF", () => {
    // The route validates the %PDF- magic and returns a typed JSON error on any
    // failure — it never serves non-PDF bytes as application/pdf.
    const route = readFileSync(
      join(ROOT, "app/api/reports/[id]/doctor-summary/route.ts"),
      "utf8",
    );
    expect(route).toContain("pdf_generation_failed");
    expect(route).toMatch(/0x25 && bytes\[1\] === 0x50/); // checks the %PDF magic
    expect(route).toContain('"application/pdf"');
  });
});

describe("doctor PDF — edge", () => {
  it("a 40-parameter report paginates without losing any rows", async () => {
    const many: DoctorSummaryParamInput[] = Array.from({ length: 40 }, (_, i) => {
      const n = String(i + 1).padStart(2, "0");
      return {
        canonical: `MarkerX${n}`,
        value: 10 + i,
        unit: "u/L",
        refLow: 5,
        refHigh: 50,
        hasRange: true,
        flag: i % 7 === 0 ? "high" : "normal",
      };
    });
    const bytes = await renderDoctorSummaryPdf(fixture(many));
    const { rawText } = await extractPdfText(bytes);
    const t = norm(rawText);
    // Every parameter's row survives (row count == parameter count).
    for (let i = 1; i <= 40; i++) {
      const n = String(i).padStart(2, "0");
      expect(t, `MarkerX${n} missing`).toContain(`MarkerX${n}`);
    }
  });

  it("greyscale-legible: status is carried by a WORD, not colour alone", async () => {
    const bytes = await renderDoctorSummaryPdf(fixture(SMALL));
    const { rawText } = await extractPdfText(bytes);
    // The high value renders the word "High" (colour is a redundant signal).
    expect(norm(rawText)).toContain("High");
  });
});
