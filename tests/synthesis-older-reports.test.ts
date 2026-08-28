/**
 * tests/synthesis-older-reports.test.ts — Phase 1B.
 *
 * DECISION (documented): the report summary is DETERMINISTIC (built from
 * report_parameters, not stored in the analysis), so an older report analysed
 * with prompt v2 is NOT missing a summary — it renders the full deterministic
 * summary. Only the optional AI-rephrased warm opening (analysis.reportSummary,
 * v3) is absent, and the page falls back to the deterministic Part A. Chosen
 * over "render only when the analysis carries one" because it delivers the
 * founder's "summary even for a single/old report" to EVERY existing report with
 * zero backfill and zero token cost. Live DB at ship time: 1 complete report,
 * prompt_version v2 — it renders cleanly.
 */
import { describe, it, expect } from "vitest";
import {
  buildReportSummary,
  reportSummaryOpening,
  type SynthParam,
} from "@/lib/results/synthesis";

const flagged: SynthParam[] = [
  { canonical: "LDL Cholesterol", value: 160, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 100 },
  { canonical: "HDL Cholesterol", value: 55, unit: "mg/dL", flag: "normal", refLow: 40, refHigh: 60 },
];

describe("Phase 1B — reportSummaryOpening (null-safe)", () => {
  it("returns the rephrased opening for a v3 analysis", () => {
    expect(reportSummaryOpening({ reportSummary: "A calmer opening." })).toBe("A calmer opening.");
  });

  it("returns undefined for a v2 analysis (no reportSummary field)", () => {
    expect(reportSummaryOpening({ summary: "old flat summary", urgentCare: false })).toBeUndefined();
  });

  it("is null-safe for a missing analysis row", () => {
    expect(reportSummaryOpening(null)).toBeUndefined();
    expect(reportSummaryOpening(undefined)).toBeUndefined();
  });

  it("ignores a malformed / mid-migration shape without throwing", () => {
    expect(reportSummaryOpening({ reportSummary: 42 })).toBeUndefined();
    expect(reportSummaryOpening({ reportSummary: "" })).toBeUndefined();
    expect(reportSummaryOpening("not an object")).toBeUndefined();
    expect(reportSummaryOpening([])).toBeUndefined();
  });
});

describe("Phase 1B — older reports render the deterministic summary", () => {
  it("a v2-analysis report still produces a non-empty summary (no empty heading)", () => {
    // v2 analysis carries no reportSummary → opening undefined → Part A shown.
    const summary = buildReportSummary(flagged);
    expect(summary.hasContent).toBe(true);
    expect(reportSummaryOpening({ summary: "x", urgentCare: false })).toBeUndefined();
    expect(summary.partA.join(" ")).toContain("LDL Cholesterol");
  });

  it("a report with no analysis row at all still builds a summary (no crash)", () => {
    // analysis === null on the page → opening undefined, deterministic summary.
    expect(reportSummaryOpening(null)).toBeUndefined();
    expect(buildReportSummary(flagged).hasContent).toBe(true);
  });

  it("an all-uncomparable report yields NO heading (hasContent false, not empty-and-present)", () => {
    const uncomparable: SynthParam[] = [
      { canonical: "X", value: 1, unit: "u", flag: "unparsed", refLow: null, refHigh: null },
    ];
    // ReportSummary returns null when !hasContent, so the heading is absent, not
    // present-and-empty.
    expect(buildReportSummary(uncomparable).hasContent).toBe(false);
  });
});
