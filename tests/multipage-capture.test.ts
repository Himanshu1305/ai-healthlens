/**
 * tests/multipage-capture.test.ts — Phase 7: multi-image capture + ordered storage.
 *
 * The validation helpers (cap of 10, total-size ceiling, page-ordered storage
 * keys) plus the Edge pipeline reading SEVERAL images as ONE report with page
 * order preserved. The single-image and PDF paths must be unchanged (regression).
 */
import { describe, it, expect, vi } from "vitest";
import {
  validateUploadSet,
  buildPageStoragePath,
  pageNumberFromName,
  MAX_PAGES,
} from "@/lib/upload/validation";
import { runEdgePipeline } from "@/supabase/functions/_shared/pipeline";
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

const meta = (t: string, s: number) => ({ type: t, size: s, name: "x" });

describe("multipage capture — validation helpers", () => {
  it("accepts a set of three images", () => {
    const r = validateUploadSet([meta("image/png", 1e6), meta("image/jpeg", 1e6), meta("image/webp", 1e6)]);
    expect(r).toEqual({ ok: true, count: 3 });
  });

  it("rejects an 11th image (over the cap)", () => {
    const many = Array.from({ length: MAX_PAGES + 1 }, () => meta("image/jpeg", 1e6));
    expect(validateUploadSet(many)).toEqual({ ok: false, reason: "too_many" });
  });

  it("rejects a mixed set (a PDF is single-file only)", () => {
    const r = validateUploadSet([meta("image/jpeg", 1e6), meta("application/pdf", 1e6)]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("type");
  });

  it("rejects when the total size exceeds the ceiling", () => {
    // Ten 9MB images = 90MB > the 50MB total ceiling (each is under the 10MB cap).
    const big = Array.from({ length: 10 }, () => meta("image/jpeg", 9 * 1024 * 1024));
    expect(validateUploadSet(big)).toEqual({ ok: false, reason: "total_size" });
  });

  it("still accepts a single file (PDF or one photo)", () => {
    expect(validateUploadSet([meta("application/pdf", 5e6)])).toEqual({ ok: true, count: 1 });
    expect(validateUploadSet([meta("image/jpeg", 5e6)])).toEqual({ ok: true, count: 1 });
  });

  it("page storage keys sort into capture order", () => {
    const keys = [2, 0, 1].map((i) => buildPageStoragePath("u", "r", i, "scan.jpg"));
    const sorted = [...keys].sort((a, b) => pageNumberFromName(a) - pageNumberFromName(b));
    expect(sorted.map(pageNumberFromName)).toEqual([1, 2, 3]);
    // An older single-file (no page prefix) reads as page 0.
    expect(pageNumberFromName("u/r/report.pdf")).toBe(0);
  });
});

describe("multipage capture — the pipeline reads several images as ONE report", () => {
  const P1: VisionRow[] = [{ rawName: "Hemoglobin", rawValue: "15.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false }];
  const P2: VisionRow[] = [{ rawName: "HbA1c", rawValue: "6.9", unit: "%", printedRangeLow: 4, printedRangeHigh: 5.7, unreadable: false }];
  const P3: VisionRow[] = [{ rawName: "Fasting Glucose", rawValue: "92", unit: "mg/dL", printedRangeLow: 70, printedRangeHigh: 100, unreadable: false }];

  it("three pages become one completed report; ONE analysis call; order/metadata preserved", async () => {
    const tables = dictionaryTables();
    tables.reports = [queuedReport()];
    const sb = makeSupabase(tables);

    let call = 0;
    const vision = vi.fn(async () => {
      call++;
      if (call === 1) return visionOf(P1, { patientName: "Ramesh Kumar", reportDate: "10-Oct-2024", labName: "MedPlus" });
      if (call === 2) return visionOf(P2);
      return visionOf(P3);
    });
    const analyzeSpy = vi.fn(fakeAnalyze as never);

    const result = await runEdgePipeline("r-1", {
      getSupabase: () => sb,
      downloadAll: (async () => [img(1), img(2), img(3)]) as never,
      vision: vision as never,
      analyze: analyzeSpy as never,
      notify: (async () => {}) as never,
    });

    expect(result.ok).toBe(true);
    const rep = tables.reports[0];
    expect(rep.status).toBe("complete");
    expect(rep.input_kind).toBe("image");
    // ONE vision call PER page, ONE analysis call for the whole report.
    expect(vision).toHaveBeenCalledTimes(3);
    expect(analyzeSpy).toHaveBeenCalledTimes(1);
    // Parameters from ALL three pages are present (one merged set).
    const params = tables.report_parameters as Row[];
    expect(params.length).toBe(3);
    // panel_summary spans the pages' categories (cbc from p1, diabetes from p2/p3).
    expect(rep.panel_summary).toContain("cbc");
    expect(rep.panel_summary).toContain("diabetes");
    // Metadata taken from whichever page carried it (page 1 here).
    expect(rep.report_date).toBe("2024-10-10");
    expect(rep.lab_name).toBe("MedPlus");
    expect(rep.patient_name).toBeTruthy(); // stored encrypted
  });

  it("an 11th-page set never reaches the pipeline — it is blocked at validation", () => {
    const eleven = Array.from({ length: 11 }, () => meta("image/jpeg", 1e6));
    expect(validateUploadSet(eleven).ok).toBe(false);
  });
});
