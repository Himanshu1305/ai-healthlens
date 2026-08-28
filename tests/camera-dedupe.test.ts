/**
 * tests/camera-dedupe.test.ts — Phase 3B: deduplication on the image path, and
 * the current-visit-column extraction rule.
 *
 * A photograph of a multi-column report is MORE likely to yield duplicates and
 * previous-visit values than a PDF, because vision sees the whole page. Dedupe
 * must run on the image path with the same rules, and the extraction prompt must
 * constrain the model to the current-visit column only.
 */
import { describe, it, expect } from "vitest";
import { runEdgePipeline } from "../supabase/functions/_shared/pipeline";
import { VISION_SYSTEM_PROMPT } from "@/supabase/functions/_shared/vision-extract";
import {
  makeSupabase,
  dictionaryTables,
  queuedReport,
  fakeAnalyze,
  imageDownload,
  visionOf,
} from "./fixtures/camera-harness";

async function runImage(rows: Parameters<typeof visionOf>[0], overrides = {}) {
  const tables = dictionaryTables();
  tables.reports = [queuedReport()];
  const sb = makeSupabase(tables);
  await runEdgePipeline("r-1", {
    getSupabase: () => sb,
    download: imageDownload(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vision: (async () => visionOf(rows, overrides)) as any,
    analyze: fakeAnalyze,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    notify: (async () => {}) as any,
  });
  return tables;
}

describe("camera dedupe — positive", () => {
  it("a repeated parameter (summary + detail) dedupes to one row, the more complete copy winning", async () => {
    const tables = await runImage([
      // Detail copy: missing unit.
      { rawName: "Hemoglobin", rawValue: "13.5", unit: null, printedRangeLow: 13, printedRangeHigh: 17, unreadable: false },
      // Summary copy: has the unit.
      { rawName: "Hemoglobin", rawValue: "13.5", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false },
    ]);
    const hb = tables.report_parameters.filter((p) => p.parameter_id === "h1");
    expect(hb).toHaveLength(1); // collapsed to one
    expect(hb[0].unit).toBe("g/dL"); // the copy with the unit won / merged
    expect(hb[0].canonical_value).toBe(13.5);
  });

  it("three copies of one parameter dedupe to one", async () => {
    const tables = await runImage([
      { rawName: "Hemoglobin", rawValue: "13.5", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false },
      { rawName: "Hemoglobin", rawValue: "13.5", unit: null, printedRangeLow: null, printedRangeHigh: null, unreadable: false },
      { rawName: "Hemoglobin", rawValue: "13.5", unit: "g/dL", printedRangeLow: null, printedRangeHigh: null, unreadable: false },
    ]);
    expect(tables.report_parameters.filter((p) => p.parameter_id === "h1")).toHaveLength(1);
  });
});

describe("camera dedupe — negative", () => {
  it("does NOT merge two genuinely different values for the same parameter", async () => {
    // Fasting vs a second reading of glucose with a different value → both kept.
    const tables = await runImage([
      { rawName: "Fasting Glucose", rawValue: "92", unit: "mg/dL", printedRangeLow: 70, printedRangeHigh: 100, unreadable: false },
      { rawName: "Fasting Glucose", rawValue: "140", unit: "mg/dL", printedRangeLow: 70, printedRangeHigh: 100, unreadable: false },
    ]);
    const glu = tables.report_parameters.filter((p) => p.parameter_id === "g1");
    expect(glu).toHaveLength(2);
    expect(glu.map((g) => g.canonical_value).sort((a, b) => a - b)).toEqual([92, 140]);
  });

  it("the extraction prompt constrains Gemini to the CURRENT-visit column only", () => {
    // The defence against attributing a previous-visit value to today is in the
    // transcription prompt (vision sees the whole page; the numbers are the
    // model's to read). Assert the instruction is present and unambiguous.
    expect(VISION_SYSTEM_PROMPT).toMatch(/current-visit result column only/i);
    expect(VISION_SYSTEM_PROMPT).toMatch(/IGNORE them|ignore historical/i);
    // And it must prefer OMITTING over guessing when the column is ambiguous.
    expect(VISION_SYSTEM_PROMPT).toMatch(/OMIT that value rather than attributing an old one/i);
  });

  it("no backfill invents a name: a report processed without a name stays null", async () => {
    const tables = await runImage(
      [{ rawName: "Hemoglobin", rawValue: "13.5", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false }],
      { patientName: null },
    );
    expect(tables.reports[0].patient_name).toBeNull();
  });
});

describe("camera dedupe — edge", () => {
  it("an ambiguous current column is OMITTED by the prompt, not guessed (prompt contract)", () => {
    // Same contract, stated as the edge behaviour: prefer omission on ambiguity.
    expect(VISION_SYSTEM_PROMPT).toMatch(/If it is ambiguous which column is current, OMIT/i);
  });

  it("an existing report with a null name completes and reads without error", async () => {
    // Simulates an existing (pre-column) report: patient_name is null and the row
    // still processes/reads cleanly.
    const tables = await runImage(
      [{ rawName: "Hemoglobin", rawValue: "13.5", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17, unreadable: false }],
      { patientName: null },
    );
    expect(tables.reports[0].status).toBe("complete");
    expect(tables.reports[0].patient_name).toBeNull();
  });
});
