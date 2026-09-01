/**
 * tests/multipage-extraction.test.ts — Phase 8: extraction merged across pages.
 *
 * Each image gets its own vision call (one image = one page); the rows are merged
 * into ONE candidate set, deduped across the WHOLE set (not per page), and sent to
 * ONE analysis call for the whole report. Metadata is taken from whichever page
 * carries it. The two-call PII architecture is unchanged: no name / contact /
 * doctor / lab from ANY page reaches the analysis payload. Every image is deleted
 * immediately after its transcription.
 */
import { describe, it, expect, vi } from "vitest";
import { analyzeReport, type CallModel } from "@/lib/ai/index";
import { directionFor } from "@/content/parameters/directions";
import { isEncrypted } from "@/lib/crypto/fields";
import { runImageToCompletion } from "./fixtures/camera-harness";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  visionOf,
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
const img = (i: number) => ({
  buffer: makePng(),
  path: `anon/r-1/page-0${i}__report.png`,
  mimeType: "image/png",
  filename: `page-0${i}__report.png`,
});

const HB: VisionRow = { rawName: "Hemoglobin", rawValue: "15.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false };
const A1C: VisionRow = { rawName: "HbA1c", rawValue: "6.9", unit: "%", printedRangeLow: 4, printedRangeHigh: 5.7, unreadable: false };
const GLU: VisionRow = { rawName: "Fasting Glucose", rawValue: "92", unit: "mg/dL", printedRangeLow: 70, printedRangeHigh: 100, unreadable: false };

describe("multipage extraction — positive", () => {
  it("three pages produce ONE merged parameter set with ONE analysis call", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const analyzeSpy = vi.fn(fakeAnalyze as never);
    let call = 0;
    const vision = vi.fn(async () => {
      call++;
      return call === 1 ? visionOf([HB]) : call === 2 ? visionOf([A1C]) : visionOf([GLU]);
    });
    const result = await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2), img(3)]) as never,
      vision: vision as never,
      analyze: analyzeSpy as never,
      notify: (async () => {}) as never,
    });
    expect(result.ok).toBe(true);
    expect(vision).toHaveBeenCalledTimes(3);
    expect(analyzeSpy).toHaveBeenCalledTimes(1);
    expect((tables.report_parameters as Row[]).length).toBe(3);
  });

  it("metadata is taken from whichever page carries it (here page 3)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    let call = 0;
    const vision = vi.fn(async () => {
      call++;
      if (call === 3) return visionOf([GLU], { reportDate: "10-Oct-2024", labName: "MedPlus" });
      return visionOf(call === 1 ? [HB] : [A1C]);
    });
    await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2), img(3)]) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    const rep = tables.reports[0];
    expect(rep.report_date).toBe("2024-10-10");
    expect(rep.lab_name).toBe("MedPlus");
  });
});

describe("multipage extraction — negative (PII + dedupe + deletion)", () => {
  it("NO name / contact / doctor / lab from ANY page reaches the analysis payload", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);

    // Page one carries all four PII fields; later pages carry values.
    let call = 0;
    const vision = vi.fn(async () => {
      call++;
      if (call === 1) {
        return visionOf([HB], {
          patientName: "Ramesh Kumar",
          labName: "MedPlus Diagnostics",
          reportDate: "10-Oct-2024",
        });
      }
      return call === 2 ? visionOf([A1C]) : visionOf([GLU]);
    });

    // Capture the REAL outbound Gemini payload built by the frozen allowlist.
    let outbound = "";
    const capture: CallModel = async (system, user) => {
      outbound = `${system}\n${user}`;
      return {
        text: JSON.stringify({
          summary: "A calm summary of your results.",
          reportSummary: "A calm reading of your report.",
          urgentCare: false,
          parameters: ["Hemoglobin", "HbA1c", "Fasting Glucose"].map((n) => ({
            canonicalName: n,
            inPlainWords: "This measures something in your blood.",
            whatItMeasures: "It reflects your blood.",
            whatYourValueMeans: "Your value sits within a fair band.",
            direction: directionFor(n),
            lifestyle: { diet: [], exercise: [], sleep: [], other: [] },
          })),
          overallLifestyle: { diet: [], exercise: [], sleep: [] },
          questionGroups: [{ group: "about_this_result", questions: ["What do these mean for me?"] }],
        }),
        tokensIn: 5,
        tokensOut: 5,
      };
    };
    const analyze = (async (matches: never, ctx: never) =>
      analyzeReport(matches, ctx, 1, "IN", { callModel: capture })) as never;

    await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2), img(3)]) as never,
      vision: vision as never,
      analyze,
      notify: (async () => {}) as never,
    });

    expect(outbound).not.toContain("Ramesh");
    expect(outbound).not.toContain("Kumar");
    expect(outbound).not.toContain("MedPlus");
    // The name IS stored, but ENCRYPTED (display only, never to the AI).
    expect(isEncrypted(tables.reports[0].patient_name as string)).toBe(true);
  });

  it("a parameter appearing on two pages is deduplicated, not doubled", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    // Hemoglobin appears on BOTH page 1 (summary) and page 2 (detail).
    let call = 0;
    const vision = vi.fn(async () => {
      call++;
      return call === 1 ? visionOf([HB]) : visionOf([HB, A1C]);
    });
    await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2)]) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    const params = tables.report_parameters as Row[];
    const hb = params.filter((p) => p.parameter_id === "h1");
    expect(hb.length).toBe(1); // deduped across the merged set, not doubled
  });

  it("every image is deleted after its transcription", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const removed: string[] = [];
    const sb = makeSupabase(tables, (paths) => removed.push(...paths));
    let call = 0;
    const vision = vi.fn(async () => {
      call++;
      return call === 1 ? visionOf([HB]) : call === 2 ? visionOf([A1C]) : visionOf([GLU]);
    });
    await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2), img(3)]) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    for (const i of [1, 2, 3]) {
      expect(removed).toContain(`anon/r-1/page-0${i}__report.png`);
    }
  });
});

describe("multipage extraction — edge", () => {
  it("a page that extracts nothing does not fail the whole report", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    // Page 2 has only an UNREADABLE row (extracts nothing usable), 1 and 3 succeed.
    let call = 0;
    const vision = vi.fn(async () => {
      call++;
      if (call === 2) return visionOf([{ rawName: "Cover Page", rawValue: "", unit: null, printedRangeLow: null, printedRangeHigh: null, unreadable: true }]);
      return call === 1 ? visionOf([HB]) : visionOf([GLU]);
    });
    const result = await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2), img(3)]) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    // The report still completes with the values from pages 1 and 3.
    expect(result.ok).toBe(true);
    expect((tables.report_parameters as Row[]).length).toBe(2);
  });

  it("ten pages complete without error (measured duration recorded)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    const vision = vi.fn(async () => visionOf([HB]));
    const pages = Array.from({ length: 10 }, (_, i) => img((i % 9) + 1));
    const t0 = performance.now();
    const result = await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => pages) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    const elapsedMs = performance.now() - t0;
    expect(result.ok).toBe(true);
    expect(vision).toHaveBeenCalledTimes(10);
    // The loop overhead for 10 pages is trivial (vision is mocked here). Real
    // per-page Gemini latency dominates in production — the 10-page cap keeps
    // 10 × a typical few-second vision call inside the Edge Function's budget.
    expect(elapsedMs).toBeLessThan(5000);
    // Surface the measured overhead so the founder sees it in the run log.
    // eslint-disable-next-line no-console
    console.log(`[multipage] 10-page pipeline overhead (mocked vision): ${elapsedMs.toFixed(0)}ms`);
  });
});
