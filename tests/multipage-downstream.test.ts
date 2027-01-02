/**
 * tests/multipage-downstream.test.ts — Phase 11: downstream sweep.
 *
 * 11.1 A completed multi-page report is INDISTINGUISHABLE downstream from a
 *      single-page one — the same report_parameters shape, no page markers leak.
 * 11.4 Part A's document gate evaluates the MERGED extraction — it must NOT reject
 *      the whole report because one page happens to be a chart.
 * 11.5 No orphaned images remain after extraction.
 * 11.2/11.3 The doctor PDF + comparison read report_parameters, so a multi-page
 *      report flows through both unchanged (source invariant).
 */
import { vi, describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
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
// Jan 2027 — server-side consent gate: these tests are about other behaviour,
// so consent is granted here (the gate itself is tested in consent-upload-gate).
vi.mock("@/lib/consent/upload-gate", () => ({
  uploadConsentOk: async () => true,
  parseGuestConsent: () => true,
}));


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
// A chart page: nothing readable (no lab structure).
const CHART: VisionRow[] = [{ rawName: "Figure 1: trend chart", rawValue: "", unit: null, printedRangeLow: null, printedRangeHigh: null, unreadable: true }];

describe("multipage downstream — 11.4 the gate evaluates the MERGED extraction", () => {
  it("a 3-page report whose page 3 is a chart still completes (not rejected)", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    let call = 0;
    const vision = async () => {
      call++;
      if (call === 1) return visionOf([HB]);
      if (call === 2) return visionOf([A1C]);
      return visionOf(CHART); // page 3: a chart, no lab structure
    };
    const result = await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2), img(3)]) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    // The MERGED extraction (pages 1+2) carries lab structure → NOT a document-type
    // rejection; the chart page simply contributed no values.
    expect(result.status).toBe("complete");
    expect(result.failure_stage).toBeUndefined();
    expect((tables.report_parameters as Row[]).length).toBe(2);
  });
});

describe("multipage downstream — 11.1 identical to a single-page report", () => {
  it("a completed multi-page report's stored rows carry NO page markers", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);
    let call = 0;
    const vision = async () => (++call === 1 ? visionOf([HB]) : visionOf([A1C]));
    await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2)]) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    const rows = tables.report_parameters as Row[];
    expect(rows.length).toBe(2);
    // The results page / doctor PDF / comparison read these rows; a page marker
    // would let a user tell it was multi-page. There is none.
    for (const r of rows) {
      expect(r).not.toHaveProperty("source_page");
      expect(r).not.toHaveProperty("sourcePage");
    }
  });
});

describe("multipage downstream — 11.5 no orphaned images", () => {
  it("every page image is removed after extraction", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const removed: string[] = [];
    const sb = makeSupabase(tables, (paths) => removed.push(...paths));
    let call = 0;
    const vision = async () => (++call === 1 ? visionOf([HB]) : visionOf([A1C]));
    await runImageToCompletion("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2)]) as never,
      vision: vision as never,
      analyze: fakeAnalyze,
      notify: (async () => {}) as never,
    });
    expect(removed).toContain("anon/r-1/page-01__report.png");
    expect(removed).toContain("anon/r-1/page-02__report.png");
  });

  it("a failed multi-page upload cleans up the pages it already wrote (route invariant)", () => {
    const src = readFileSync(join(process.cwd(), "app/api/reports/route.ts"), "utf8");
    // On an upload error mid-set, the already-written pages are removed.
    expect(src).toMatch(/uploadedPaths\.length[\s\S]*remove\(uploadedPaths\)/);
    // On an insert failure, all pages are removed.
    expect(src).toMatch(/remove\(uploadedPaths\)/);
  });
});

describe("multipage downstream — 11.2/11.3 doctor PDF + comparison unaffected", () => {
  it("both read report_parameters, so a multi-page report flows through unchanged (source invariant)", () => {
    const pdf = readFileSync(join(process.cwd(), "app/api/reports/[id]/doctor-summary/route.ts"), "utf8");
    expect(pdf).toMatch(/report_parameters/);
    const compare = readFileSync(join(process.cwd(), "lib/compare/build.ts"), "utf8");
    // The comparison builds from stored report rows/parameters, not from page data.
    expect(compare).not.toMatch(/sourcePage|review_candidates|page-0/);
  });
});
