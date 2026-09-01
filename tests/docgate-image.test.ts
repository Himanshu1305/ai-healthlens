/**
 * tests/docgate-image.test.ts — Phase 3: the two-tier image-path document gate.
 *
 * Tier one is a FREE heuristic on the image bytes (dimensions / aspect ratio /
 * near-blank / corrupt) — no Gemini call. Tier two runs the SAME structural check
 * as the PDF path on the vision TRANSCRIPTION, before the analysis call.
 *
 * The economic contract, asserted directly by spying on the vision + analyze
 * calls:
 *   - obviously-not-a-document  → rejected at tier one, ZERO vision calls
 *   - a document-but-not-a-lab-report (prescription) → passes tier one, rejected
 *     at tier two after EXACTLY ONE vision call, before the analysis call
 *   - a valid lab report photo  → both tiers pass, analysis runs, report completes
 */
import { describe, it, expect, vi } from "vitest";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
import { imageHeuristicGate } from "@/supabase/functions/_shared/document-gate";
import { runImageToCompletion } from "./fixtures/camera-harness";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  imageDownload,
  visionOf,
} from "./fixtures/camera-harness";
import type { VisionRow } from "@/supabase/functions/_shared/vision-extract";

// --- Minimal image-byte fixtures (valid PNG headers, padded to a byte length) --
function makePng(width: number, height: number, totalLen = 24): Uint8Array<ArrayBuffer> {
  const buf = new Uint8Array(new ArrayBuffer(Math.max(24, totalLen)));
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0); // PNG signature
  // width @16, height @20 (big-endian uint32) — where readImageSize reads them.
  buf[16] = (width >>> 24) & 0xff; buf[17] = (width >>> 16) & 0xff;
  buf[18] = (width >>> 8) & 0xff; buf[19] = width & 0xff;
  buf[20] = (height >>> 24) & 0xff; buf[21] = (height >>> 16) & 0xff;
  buf[22] = (height >>> 8) & 0xff; buf[23] = height & 0xff;
  return buf;
}

// A well-proportioned A4-ish page with a realistic byte density (passes tier one).
const VALID_DOC_IMAGE = makePng(1240, 1754, 300_000);
// A photo-of-an-object strip: extreme aspect ratio (rejected at tier one).
const EXTREME_ASPECT_IMAGE = makePng(3000, 300, 120_000);
// A large canvas that compressed to almost nothing: a solid colour / blank image.
const BLANK_IMAGE = makePng(1500, 1500, 4_000);
// A buffer that CLAIMS to be a PNG (valid signature) but is impossibly small to
// be a real photo: corrupt. A signature-less tiny buffer is deliberately NOT
// rejected here (it may be a mocked/placeholder path handled downstream).
const CORRUPT_IMAGE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);

const LAB_ROWS: VisionRow[] = [
  { rawName: "Hemoglobin", rawValue: "15.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false },
  { rawName: "HbA1c", rawValue: "6.9", unit: "%", printedRangeLow: 4, printedRangeHigh: 5.7, unreadable: false },
  { rawName: "Fasting Glucose", rawValue: "92", unit: "mg/dL", printedRangeLow: 70, printedRangeHigh: 100, unreadable: false },
];

// A prescription that vision CAN transcribe into rows (drug + dose) but which has
// no lab units and no reference ranges — rejected at tier two.
const PRESCRIPTION_ROWS: VisionRow[] = [
  { rawName: "Paracetamol", rawValue: "500", unit: "mg", printedRangeLow: null, printedRangeHigh: null, unreadable: false },
  { rawName: "Amoxicillin", rawValue: "250", unit: "mg", printedRangeLow: null, printedRangeHigh: null, unreadable: false },
];

describe("docgate image tier-one — pure heuristic (no Gemini)", () => {
  it("passes a well-proportioned document photo", () => {
    expect(imageHeuristicGate(VALID_DOC_IMAGE, "image/png").ok).toBe(true);
  });
  it("rejects an extreme aspect ratio (not a document page)", () => {
    expect(imageHeuristicGate(EXTREME_ASPECT_IMAGE, "image/png").ok).toBe(false);
  });
  it("rejects a large near-blank canvas (solid colour)", () => {
    expect(imageHeuristicGate(BLANK_IMAGE, "image/png").ok).toBe(false);
  });
  it("rejects a sub-kilobyte corrupt buffer", () => {
    expect(imageHeuristicGate(CORRUPT_IMAGE, "image/png").ok).toBe(false);
  });
  it("does NOT reject a slightly skewed but plausible document (conservative)", () => {
    // A 4:3 phone photo of a page — imperfectly framed but a real document.
    expect(imageHeuristicGate(makePng(1600, 1200, 250_000), "image/jpeg").ok).toBe(true);
  });
});

describe("docgate image — positive (valid report passes both tiers)", () => {
  it("a valid lab report photo proceeds through both tiers to analysis (regression)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const visionSpy = vi.fn(async () => visionOf(LAB_ROWS));
    const analyzeSpy = vi.fn(fakeAnalyze as never);
    // Images pause at review (9.6); drive the confirm → analyze stage too.
    const result = await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      download: imageDownload(VALID_DOC_IMAGE, "image/png", "report.png"),
      vision: visionSpy as never,
      analyze: analyzeSpy as never,
      notify: (async () => {}) as never,
    });
    expect(result.ok).toBe(true);
    expect(tables.reports[0].status).toBe("complete");
    expect(visionSpy).toHaveBeenCalledTimes(1);
    expect(analyzeSpy).toHaveBeenCalledTimes(1);
  });
});

describe("docgate image — negative (economic contract)", () => {
  it("a non-document image is rejected at tier one with ZERO Gemini calls", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const visionSpy = vi.fn(async () => visionOf(LAB_ROWS));
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: imageDownload(EXTREME_ASPECT_IMAGE, "image/png", "photo.png"),
      vision: visionSpy as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.failure_stage).toBe("document_type");
    expect(visionSpy).not.toHaveBeenCalled(); // tier one is free
  });

  it("a prescription image passes tier one but is rejected at tier two after EXACTLY ONE vision call (not two)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const visionSpy = vi.fn(async () => visionOf(PRESCRIPTION_ROWS));
    const analyzeSpy = vi.fn(fakeAnalyze as never);
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: imageDownload(VALID_DOC_IMAGE, "image/png", "rx.png"),
      vision: visionSpy as never,
      analyze: analyzeSpy as never,
      notify: (async () => {}) as never,
    });
    expect(result.failure_stage).toBe("document_type");
    expect(visionSpy).toHaveBeenCalledTimes(1); // transcription happened once
    expect(analyzeSpy).not.toHaveBeenCalled(); // the expensive analysis was avoided
  });

  it("a corrupt image is rejected at tier one (zero Gemini calls)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const visionSpy = vi.fn(async () => visionOf(LAB_ROWS));
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: imageDownload(CORRUPT_IMAGE, "image/png", "corrupt.png"),
      vision: visionSpy as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.failure_stage).toBe("document_type");
    expect(visionSpy).not.toHaveBeenCalled();
  });
});

describe("docgate image — edge (conservative tier one, tolerant tier two)", () => {
  it("an unusually-proportioned but plausible document proceeds to tier two, not rejected outright", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const visionSpy = vi.fn(async () => visionOf(LAB_ROWS));
    // Aspect ~3.3:1 — unusual but under the 5:1 reject bar; proceeds to vision.
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: imageDownload(makePng(2000, 600, 200_000), "image/png", "wide.png"),
      vision: visionSpy as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(visionSpy).toHaveBeenCalledTimes(1); // tier one let it through
    expect(result.ok).toBe(true); // and it was a real report
  });

  it("a report photo with glare that still transcribes readable structure passes tier two", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    // Some rows unreadable (glare) but enough real structure remains.
    const glareRows: VisionRow[] = [
      ...LAB_ROWS,
      { rawName: "Platelet Count", rawValue: "", unit: null, printedRangeLow: null, printedRangeHigh: null, unreadable: true },
    ];
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      download: imageDownload(VALID_DOC_IMAGE, "image/png", "glare.png"),
      vision: (async () => visionOf(glareRows)) as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.ok).toBe(true);
  });
});
