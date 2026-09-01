/**
 * tests/multipage-review.test.ts — Phase 9: the extraction-review step.
 *
 * The human check against a vision hallucination. A user can correct a VALUE; the
 * corrected value is what gets analysed (9.3); the flag is ALWAYS recomputed in
 * code by the frozen flagging (9.4) — a correction can never set a flag directly;
 * a non-numeric correction is ignored (9 edge); skipping review proceeds with the
 * extracted values unchanged (9.6). PDFs never enter review (9.5).
 */
import { describe, it, expect, vi } from "vitest";
import { applyReviewCorrections, type ReviewMatch } from "@/lib/review/apply";
import { computeFlag } from "@/lib/pipeline/flagging";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  visionOf,
  runImageToCompletion,
  type Row,
} from "./fixtures/camera-harness";
import type { VisionRow } from "@/supabase/functions/_shared/vision-extract";

function makePng(width = 1240, height = 1754, totalLen = 300_000): Uint8Array<ArrayBuffer> {
  const buf = new Uint8Array(new ArrayBuffer(Math.max(24, totalLen)));
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  buf[16] = (width >>> 24) & 0xff; buf[17] = (width >>> 16) & 0xff;
  buf[18] = (width >>> 8) & 0xff; buf[19] = width & 0xff;
  buf[20] = (height >>> 24) & 0xff; buf[21] = (height >>> 16) & 0xff;
  buf[22] = (height >>> 8) & 0xff; buf[23] = height & 0xff;
  return buf;
}
const img = () => ({ buffer: makePng(), path: "anon/r-1/page-01__report.png", mimeType: "image/png", filename: "page-01__report.png" });
const HB: VisionRow = { rawName: "Hemoglobin", rawValue: "15.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false };

// A minimal canonicalised match, as stored in review_candidates.
function match(over: Partial<ReviewMatch> = {}): ReviewMatch {
  return {
    rawName: "Hemoglobin",
    rawValue: "15.1",
    unit: "g/dL",
    printedRangeLow: 13,
    printedRangeHigh: 17,
    confidence: 1,
    sourceLocation: "vision:0",
    qualityFlags: [],
    parameterId: "h1",
    canonicalName: "Hemoglobin",
    category: "cbc",
    canonicalUnit: "g/dL",
    conversionFactor: null,
    canonicalValue: 15.1,
    refLow: 13,
    refHigh: 17,
    criticalLow: null,
    criticalHigh: null,
    refSource: "printed_range",
    flag: "normal",
    matchMethod: "exact",
    ...over,
  };
}

describe("review corrections — applyReviewCorrections (pure)", () => {
  it("a correction changes the analysed value and marks it user-corrected", () => {
    const { matches, correctedCount } = applyReviewCorrections([match()], [{ index: 0, value: "10.5" }]);
    expect(correctedCount).toBe(1);
    expect(matches[0].rawValue).toBe("10.5");
    expect(matches[0].canonicalValue).toBe(10.5);
    expect(matches[0].userCorrected).toBe(true);
  });

  it("the flag is RECOMPUTED in code from the printed range — a user cannot set it", () => {
    // Correct 15.1 (normal) down to 10.5 (below the 13–17 range) → the code flag is
    // 'low'. The frozen flagging owns this; the client sends only a value.
    const { matches } = applyReviewCorrections([match({ flag: "normal" })], [{ index: 0, value: "10.5" }]);
    expect(matches[0].flag).toBe(computeFlag(10.5, 13, 17));
    expect(matches[0].flag).toBe("low");
  });

  it("a non-numeric correction is ignored — the value stays exactly as extracted", () => {
    const { matches, correctedCount } = applyReviewCorrections(
      [match({ rawValue: "15.1", canonicalValue: 15.1 })],
      [{ index: 0, value: "not a number" }],
    );
    expect(correctedCount).toBe(0);
    expect(matches[0].rawValue).toBe("15.1");
    expect(matches[0].canonicalValue).toBe(15.1);
    expect(matches[0].userCorrected).toBeUndefined();
  });

  it("honours a unit conversion factor when recomputing the canonical value", () => {
    const { matches } = applyReviewCorrections(
      [match({ conversionFactor: 0.01, canonicalUnit: "ratio" })],
      [{ index: 0, value: "50" }],
    );
    expect(matches[0].canonicalValue).toBe(0.5);
  });

  it("skipping review (no corrections) leaves every value unchanged", () => {
    const { matches, correctedCount } = applyReviewCorrections([match(), match({ rawName: "HbA1c" })], []);
    expect(correctedCount).toBe(0);
    expect(matches.map((m) => m.rawValue)).toEqual(["15.1", "15.1"]);
  });

  it("does not mutate the input array", () => {
    const input = [match()];
    applyReviewCorrections(input, [{ index: 0, value: "9.9" }]);
    expect(input[0].rawValue).toBe("15.1"); // original untouched
  });
});

describe("review flow — the pipeline pauses for images, resumes with corrections", () => {
  it("an image report PAUSES at review with candidates, then completes on confirm", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    // Extract stage: pauses at review.
    const first = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img()]) as never,
      vision: (async () => visionOf([HB])) as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(first.status).toBe("review");
    expect(tables.reports[0].status).toBe("review");
    const rc = tables.reports[0].review_candidates as { matches: ReviewMatch[] };
    expect(rc.matches.length).toBe(1);
    // No results are written yet.
    expect((tables.report_parameters as Row[]).length).toBe(0);

    // Analyze stage (the user's confirm): completes.
    const second = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
      stage: "analyze",
    });
    expect(second.status).toBe("complete");
    expect((tables.report_parameters as Row[]).length).toBe(1);
    // The transient candidates are cleared once analysed.
    expect(tables.reports[0].review_candidates).toBeNull();
  });

  it("a CORRECTED value is what gets analysed and stored", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img()]) as never,
      vision: (async () => visionOf([HB])) as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    // Simulate the confirm route: correct 15.1 → 10.5 in the stored candidates.
    const rc = tables.reports[0].review_candidates as { matches: ReviewMatch[] };
    const { matches } = applyReviewCorrections(rc.matches, [{ index: 0, value: "10.5" }]);
    tables.reports[0].review_candidates = { matches };

    // Capture what analyze receives.
    let analysed: ReviewMatch[] = [];
    const analyzeSpy = (async (m: ReviewMatch[]) => {
      analysed = m;
      return (fakeAnalyze as unknown as (x: ReviewMatch[]) => Promise<unknown>)(m);
    }) as never;

    await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      analyze: analyzeSpy,
      notify: (async () => {}) as never,
      stage: "analyze",
    });
    // The analysed value is the CORRECTION, not the original transcription.
    expect(analysed[0].canonicalValue).toBe(10.5);
    expect(analysed[0].flag).toBe("low"); // recomputed in code
    // Stored report_parameters reflect the corrected value.
    const stored = (tables.report_parameters as Row[]).find((p) => p.parameter_id === "h1");
    expect(stored!.canonical_value).toBe(10.5);
    expect(stored!.flag).toBe("low");
  });

  it("a PDF report NEVER enters review — it completes directly (9.5)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const result = await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      download: (async () => ({ buffer: new Uint8Array([1]), path: "anon/r-1/report.pdf", mimeType: "application/pdf", filename: "report.pdf" })) as never,
      extractPdf: async () => ({ rawText: "MedPlus\nHemoglobin 15.1 g/dL 13.0 - 17.0", pageCount: 1, perPageText: [""] }),
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(result.status).toBe("complete");
    // It never paused at review, so review_candidates was never set.
    expect(tables.reports[0].review_candidates ?? null).toBeNull();
  });

  it("the analyze stage on a non-review report is a no-op (idempotency)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport({ status: "complete" })];
    const sb = makeSupabase(tables);
    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      analyze: vi.fn(fakeAnalyze as never),
      stage: "analyze",
    });
    expect(result.skipped).toBe(true);
  });
});
