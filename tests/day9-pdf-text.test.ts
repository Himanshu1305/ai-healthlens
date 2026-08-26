/**
 * tests/day9-pdf-text.test.ts — Phase 2: local PDF text extraction + code-based
 * report metadata (date, lab name).
 *
 * The pure report-meta tests always run. The PDF-bytes tests read gitignored
 * fixtures (fixtures/samples/*.pdf), so they self-gate on file existence exactly
 * like the live-DB suites gate on credentials. Regenerate the multi-page /
 * Devanagari fixtures with `tsx scripts/gen-day9-fixtures.ts`.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { extractPdfText } from "../supabase/functions/_shared/pdf-text";
import {
  extractReportDate,
  extractLabName,
  parseDateToken,
} from "../supabase/functions/_shared/report-meta";

const SAMPLES = join(__dirname, "..", "fixtures", "samples");
const samplePdf = join(SAMPLES, "sample-report.pdf");
const fortyPagePdf = join(SAMPLES, "day9-40page.pdf");
const devanagariPdf = join(SAMPLES, "day9-devanagari.pdf");

function bytes(path: string): Uint8Array {
  return new Uint8Array(readFileSync(path));
}

// A realistic MedPlus report text block (fictional data) for the meta tests.
const MEDPLUS_TEXT = `MEDPLUS DIAGNOSTICS LABORATORY
Patient Name: Ramesh Kumar    Age/Sex: 45 / Male
Sample Drawn: 10-Oct-2024
Reported On: 15-Oct-2024
Test            Result   Unit     Reference Range
Hemoglobin      15.1     g/dL     13.0 - 17.0
HbA1c           6.9      %        4.0 - 5.7`;

// -----------------------------------------------------------------------------
// report-meta: dates (pure — always run)
// -----------------------------------------------------------------------------
describe("day9 report-meta: extractReportDate (positive)", () => {
  it("parses 10-Oct-24, 10/10/2024 and 2024-10-10 to the same ISO date", () => {
    expect(extractReportDate("Sample Drawn: 10-Oct-24")).toBe("2024-10-10");
    expect(extractReportDate("Collection Date 10/10/2024")).toBe("2024-10-10");
    expect(extractReportDate("Sample Collected 2024-10-10")).toBe("2024-10-10");
  });

  it("returns MedPlus report's drawn date", () => {
    expect(extractReportDate(MEDPLUS_TEXT)).toBe("2024-10-10");
  });

  it("prefers Sample Drawn over the Reported date when both are present", () => {
    const text = "Sample Drawn: 10-Oct-2024\nReported On: 15-Oct-2024";
    expect(extractReportDate(text)).toBe("2024-10-10");
  });
});

describe("day9 report-meta: extractReportDate (negative)", () => {
  it("returns null when no date label is present", () => {
    expect(extractReportDate("Hemoglobin 15.1 g/dL")).toBeNull();
  });

  it("returns null for an unparseable date string", () => {
    expect(extractReportDate("Sample Drawn: not-a-date at all")).toBeNull();
  });

  it("never defaults to today", () => {
    expect(extractReportDate("")).toBeNull();
    expect(extractReportDate("no dates here")).toBeNull();
  });
});

describe("day9 report-meta: extractReportDate (edge)", () => {
  it("parses a 4-digit year (10-Oct-2024)", () => {
    expect(parseDateToken("10-Oct-2024")).toBe("2024-10-10");
    expect(extractReportDate("Sample Drawn 10-Oct-2024")).toBe("2024-10-10");
  });

  it("with two dates (drawn vs reported) the drawn date wins", () => {
    const text = "Reported On: 15-Oct-2024. Sample Collected on 10-Oct-2024.";
    expect(extractReportDate(text)).toBe("2024-10-10");
  });

  it("parseDateToken returns null for garbage", () => {
    expect(parseDateToken("hello world")).toBeNull();
    expect(parseDateToken("99/99/9999")).toBeNull();
  });
});

// -----------------------------------------------------------------------------
// report-meta: lab name (pure — always run)
// -----------------------------------------------------------------------------
describe("day9 report-meta: extractLabName", () => {
  it("returns MedPlus from the sample text (positive)", () => {
    expect(extractLabName(MEDPLUS_TEXT)).toBe("MedPlus");
  });

  it("matches a known lab in mixed case or with extra whitespace (edge)", () => {
    expect(extractLabName("Report by   thyrocare   pvt ltd")).toBe("Thyrocare");
    expect(extractLabName("DR LAL PATHLABS\nPatient: X")).toBe("Dr Lal PathLabs");
  });

  it("falls back to a generic 'Diagnostics/Laboratory' heuristic near the top", () => {
    const text = "SUNRISE DIAGNOSTICS\nPatient: Ramesh\nHemoglobin 15.1";
    expect(extractLabName(text)).toBe("Sunrise Diagnostics");
  });

  it("strips a trailing tagline after an em-dash", () => {
    const text = "SUNRISE DIAGNOSTICS — Comprehensive Health Panel\nPatient: Ramesh";
    expect(extractLabName(text)).toBe("Sunrise Diagnostics");
  });

  it("returns null for a report with no recognisable lab name — never a patient name (negative)", () => {
    const text = "Patient Name: Ramesh Kumar\nAge/Sex: 45 / Male\nHemoglobin 15.1 g/dL";
    expect(extractLabName(text)).toBeNull();
  });

  it("returns null for empty input", () => {
    expect(extractLabName("")).toBeNull();
  });
});

// -----------------------------------------------------------------------------
// extractPdfText: corrupt / empty buffer (pure — always run)
// -----------------------------------------------------------------------------
describe("day9 pdf-text: extractPdfText (negative — never throws)", () => {
  it("returns the empty shape for an empty buffer", async () => {
    const r = await extractPdfText(new Uint8Array(0));
    expect(r).toEqual({ rawText: "", pageCount: 0, perPageText: [] });
  });

  it("returns the empty shape for a corrupt buffer and does not throw", async () => {
    const junk = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const r = await extractPdfText(junk);
    expect(r.rawText).toBe("");
    expect(r.pageCount).toBe(0);
    expect(r.perPageText).toEqual([]);
  });
});

// -----------------------------------------------------------------------------
// extractPdfText: real PDFs (gated on gitignored fixtures)
// -----------------------------------------------------------------------------
describe.runIf(existsSync(samplePdf))("day9 pdf-text: sample PDF (positive)", () => {
  it("returns non-empty rawText and the correct pageCount", async () => {
    const r = await extractPdfText(bytes(samplePdf));
    expect(r.rawText.length).toBeGreaterThan(50);
    expect(r.pageCount).toBe(1);
    expect(r.perPageText.length).toBe(1);
    // Real lab values from the fixture survive extraction.
    expect(r.rawText).toMatch(/Hemoglobin/i);
  });
});

describe.runIf(existsSync(fortyPagePdf))("day9 pdf-text: 40-page PDF (edge)", () => {
  it("reports the correct page count and does not crash", async () => {
    const r = await extractPdfText(bytes(fortyPagePdf));
    expect(r.pageCount).toBe(40);
    expect(r.perPageText.length).toBe(40);
    expect(r.rawText).toMatch(/Page 40 of 40/);
  });
});

describe.runIf(existsSync(devanagariPdf))("day9 pdf-text: Devanagari PDF (edge)", () => {
  it("preserves Devanagari text in rawText", async () => {
    const r = await extractPdfText(bytes(devanagariPdf));
    // Contains characters in the Devanagari Unicode block.
    expect(r.rawText).toMatch(/[ऀ-ॿ]/);
    // Numeric values survive alongside Devanagari. (Positional reconstruction
    // can insert per-glyph spacing in complex scripts, so we assert numeric
    // fidelity + script preservation, which is the spec requirement here.)
    expect(r.rawText).toMatch(/15\.1/);
    expect(r.rawText).toMatch(/Oct/);
  });
});
