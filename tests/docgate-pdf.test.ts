/**
 * tests/docgate-pdf.test.ts — Phase 2: the PDF-path document gate.
 *
 * The gate runs on the FREE unpdf text, BEFORE canonicalisation and BEFORE any
 * Gemini call. A valid report proceeds unchanged (regression); a non-lab-report
 * PDF is rejected at ZERO AI cost — asserted by spying on canonicalize + analyze
 * and proving neither is called, and that the report ends failed('document_type').
 */
import { describe, it, expect, vi } from "vitest";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  type Row,
} from "./fixtures/camera-harness";
import { canonicalizeRows } from "@/lib/pipeline/canonicalize";

const VALID_PDF_TEXT = `MEDPLUS DIAGNOSTICS LABORATORY
Sample Drawn: 10-Oct-2024
Hemoglobin 15.1 g/dL 13.0 - 17.0
HbA1c 6.9 % 4.0 - 5.7
Fasting Glucose 92 mg/dL 70 - 100`;

const RADIOLOGY_PDF_TEXT = `MRI OF THE LUMBAR SPINE
There is mild disc desiccation at the L4 vertebral level with a small
posterior disc bulge gently indenting the thecal sac. No significant central
canal stenosis is seen. The visualised cord signal is normal.
Impression: mild degenerative change without nerve root compression.`;

const extractedFrom = (rawText: string) => ({ rawText, pageCount: 1, perPageText: [rawText] });

/** A download that classifies as a PDF (the pipeline reads mime/filename). */
const pdfDownload = (async () => ({
  buffer: new Uint8Array([1, 2, 3]),
  path: "anon/r-1/report.pdf",
  mimeType: "application/pdf",
  filename: "report.pdf",
})) as never;

describe("docgate PDF — positive (valid report unaffected)", () => {
  it("a valid PDF report proceeds past the gate to completion (regression)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: pdfDownload,
      extractPdf: async () => extractedFrom(VALID_PDF_TEXT),
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.ok).toBe(true);
    expect(tables.reports[0].status).toBe("complete");
    expect(tables.reports[0].failure_stage ?? null).toBeNull();
  });
});

describe("docgate PDF — negative (non-lab-report rejected, zero AI cost)", () => {
  it("a non-lab-report PDF is rejected BEFORE canonicalize and BEFORE any Gemini call", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);

    const canonSpy = vi.fn(canonicalizeRows);
    const analyzeSpy = vi.fn(fakeAnalyze as never);

    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: pdfDownload,
      extractPdf: async () => extractedFrom(RADIOLOGY_PDF_TEXT),
      canonicalize: canonSpy as never,
      analyze: analyzeSpy as never,
      notify: (async () => {}) as never,
    });

    // Rejected as the wrong document type — distinct from ocr/extraction/analysis.
    expect(result.status).toBe("failed");
    expect(result.failure_stage).toBe("document_type");
    expect(tables.reports[0].status).toBe("failed");
    expect(tables.reports[0].failure_stage).toBe("document_type");

    // ZERO AI cost: canonicalisation never ran, the analysis call never happened.
    expect(canonSpy).not.toHaveBeenCalled();
    expect(analyzeSpy).not.toHaveBeenCalled();

    // A distinct, PII-free rejection event was recorded for founder visibility.
    const events = tables.usage_events as Row[];
    expect(events.some((e) => e.kind === "report_rejected" && e.report_id === "r-1")).toBe(true);
  });

  it("the rejection ordering holds: the gate fires before canonicalize runs", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const order: string[] = [];
    const canonSpy = vi.fn(async (...args: Parameters<typeof canonicalizeRows>) => {
      order.push("canonicalize");
      return canonicalizeRows(...args);
    });
    await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: pdfDownload,
      extractPdf: async () => {
        order.push("extractPdf");
        return extractedFrom(RADIOLOGY_PDF_TEXT);
      },
      canonicalize: canonSpy as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    // extractPdf happened; canonicalize never did — the gate sits between them.
    expect(order).toEqual(["extractPdf"]);
  });
});

describe("docgate PDF — edge (fair evaluation of sparse reports)", () => {
  it("a short single-page summary sheet with real lab structure is NOT auto-rejected for brevity", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: pdfDownload,
      // Sparse but genuinely a lab report — one parameter, one unit, one range.
      extractPdf: async () => extractedFrom("MedPlus Laboratory\nHemoglobin 15.1 g/dL 13.0 - 17.0"),
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.ok).toBe(true);
    expect(tables.reports[0].status).toBe("complete");
  });
});
