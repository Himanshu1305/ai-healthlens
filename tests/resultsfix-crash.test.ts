/**
 * tests/resultsfix-crash.test.ts — PHASE 1. The results-page render path must
 * never throw on any real analysis-output shape (that is what blanked the
 * founder's page). Vitest is node-only and cannot import the .tsx page (lesson
 * #10), so this exercises the PURE build/synthesis path the page runs — against
 * the founder report's EXACT shape and every distinct live shape found in Phase
 * 0.4a — and proves it produces content without throwing. The client render
 * boundary + the actual page are proven in resultsfix-crash.spec.ts (Playwright).
 */
import { describe, it, expect } from "vitest";
import { buildResultsView, explanationFor, type DbReportParameter } from "@/lib/results/build";
import {
  buildReportSummary,
  reportSummaryOpening,
  type SynthParam,
} from "@/lib/results/synthesis";
import type { AnalysisOutput } from "@/lib/types";
import {
  FOUNDER_V3_ANALYSIS,
  FOUNDER_ROWS,
  analysisV2,
  dbRow,
} from "./fixtures/resultsfix";

/** Mirror of the page's row → SynthParam mapping (hasRange gate). */
function toSynth(rows: DbReportParameter[], view = buildResultsView(rows, null)): SynthParam[] {
  return view.params.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.hasRange ? p.refLow : null,
    refHigh: p.hasRange ? p.refHigh : null,
  }));
}

/** Runs the whole pure render path the page runs; returns nothing, just must not throw. */
function renderPath(rows: DbReportParameter[], analysis: AnalysisOutput | null) {
  const view = buildResultsView(rows, analysis);
  const summary = buildReportSummary(toSynth(rows, view));
  const opening = reportSummaryOpening(analysis);
  // Touch the per-card explanation read for every parameter (the Phase-3 path).
  for (const p of view.params) explanationFor(view.analysisByName[p.canonical]);
  return { view, summary, opening };
}

describe("PHASE 1 positive — real shapes render without throwing", () => {
  it("the founder report's EXACT v3 shape (both summary + reportSummary) renders", () => {
    let out!: ReturnType<typeof renderPath>;
    expect(() => (out = renderPath(FOUNDER_ROWS, FOUNDER_V3_ANALYSIS))).not.toThrow();
    // 18 deterministic rows survive; the 3 analysed params are matched by name.
    expect(out.view.params).toHaveLength(18);
    expect(out.summary.hasContent).toBe(true);
    // Part A leads with the flagged values (RBC low is furthest out).
    expect(out.summary.partA.join(" ")).toMatch(/RBC/);
    expect(out.summary.partA.join(" ")).toMatch(/Hemoglobin/);
    // The warm v3 opening is read.
    expect(out.opening).toMatch(/below your lab's range/);
    // Platelet Count (normal) still carries its stored explanation content.
    expect(explanationFor(out.view.analysisByName["Platelet Count"])).toMatch(/1\.51/);
  });

  it("a v2-shape report (summary present, reportSummary ABSENT) renders; opening falls back", () => {
    let out!: ReturnType<typeof renderPath>;
    expect(() => (out = renderPath(FOUNDER_ROWS, analysisV2()))).not.toThrow();
    expect(out.opening).toBeUndefined(); // no warm opening → page uses Part A
    expect(out.summary.partA.length).toBeGreaterThan(0);
  });

  // Phase 0.4a distinct shape #2: a v2 report with 13 params incl. THREE unparsed
  // flagContexts (found live on report de17c137…). Must render without throwing.
  it("the 13-parameter v2 shape with unparsed rows (live shape #2) renders", () => {
    const flags = [
      "high", "normal", "borderline_low", "normal", "low", "borderline_high",
      "unparsed", "unparsed", "unparsed", "normal", "normal", "normal", "normal",
    ];
    const rows = flags.map((flag, i) =>
      dbRow({
        parameter_id: `p13-${i}`,
        raw_name: `Param ${i}`,
        value: 5,
        canonical_value: 5,
        flag,
        // Unparsed rows genuinely have no usable range.
        ref_low: flag === "unparsed" ? null : 0,
        ref_high: flag === "unparsed" ? null : 10,
        ref_source: flag === "unparsed" ? "none" : "printed_range",
        parameters: { display_name: `Param ${i}`, canonical_unit: "unit" },
      }),
    );
    let out!: ReturnType<typeof renderPath>;
    expect(() => (out = renderPath(rows, analysisV2()))).not.toThrow();
    expect(out.view.summary.uncomparable).toBe(3);
    expect(out.view.summary.total).toBe(13);
  });

  it("a report with urgentCare renders the critical flag through the build path (never softened)", () => {
    const rows = [
      dbRow({ raw_name: "Potassium", flag: "critical_high", value: 7.2, ref_low: 3.5, ref_high: 5 }),
      dbRow({ raw_name: "Sodium", flag: "normal", value: 140, ref_low: 135, ref_high: 145 }),
    ];
    const analysis: AnalysisOutput = { ...FOUNDER_V3_ANALYSIS, urgentCare: true };
    let out!: ReturnType<typeof renderPath>;
    expect(() => (out = renderPath(rows, analysis))).not.toThrow();
    expect(out.view.urgent).toBe(true);
    expect(out.view.params[0].flag).toBe("critical_high"); // critical leads
  });
});

describe("PHASE 1 negative — malformed/partial output degrades, never throws", () => {
  it("a null analysis renders the deterministic view only", () => {
    let out!: ReturnType<typeof renderPath>;
    expect(() => (out = renderPath(FOUNDER_ROWS, null))).not.toThrow();
    expect(out.view.params).toHaveLength(18);
    expect(out.opening).toBeUndefined();
  });

  it("an analysis with EACH single field missing does not throw", () => {
    const base = FOUNDER_V3_ANALYSIS as unknown as Record<string, unknown>;
    for (const key of Object.keys(base)) {
      const partial = { ...base };
      delete partial[key];
      expect(
        () => renderPath(FOUNDER_ROWS, partial as unknown as AnalysisOutput),
        `missing field: ${key}`,
      ).not.toThrow();
    }
  });

  it("a completely empty object as the analysis does not throw", () => {
    expect(() => renderPath(FOUNDER_ROWS, {} as AnalysisOutput)).not.toThrow();
  });

  it("an unhandled flag / flagContext value falls through to a safe default, not a throw", () => {
    const rows = [dbRow({ raw_name: "Weird", flag: "totally_unexpected_flag" })];
    const analysis: AnalysisOutput = {
      ...FOUNDER_V3_ANALYSIS,
      parameters: [
        {
          ...FOUNDER_V3_ANALYSIS.parameters[0],
          canonicalName: "Weird",
          flagContext: "totally_unexpected_context",
        },
      ],
    };
    let out!: ReturnType<typeof renderPath>;
    expect(() => (out = renderPath(rows, analysis))).not.toThrow();
    // Unknown flag → uncomparable bucket (safe default), never a crash.
    expect(out.view.summary.uncomparable).toBe(1);
  });
});

describe("PHASE 1 edge", () => {
  it("reportSummary present but EMPTY string renders sensibly (falls back to Part A)", () => {
    const out = renderPath(FOUNDER_ROWS, { ...FOUNDER_V3_ANALYSIS, reportSummary: "" });
    expect(out.opening).toBeUndefined();
    expect(out.summary.partA.length).toBeGreaterThan(0);
  });

  it("questionGroups as an empty array does not throw", () => {
    expect(() =>
      renderPath(FOUNDER_ROWS, { ...FOUNDER_V3_ANALYSIS, questionGroups: [] }),
    ).not.toThrow();
  });

  it("a report with only ONE parameter renders correctly", () => {
    const rows = [dbRow({ raw_name: "Hemoglobin", flag: "low", value: 9, ref_low: 12, ref_high: 15 })];
    const out = renderPath(rows, FOUNDER_V3_ANALYSIS);
    expect(out.view.params).toHaveLength(1);
    expect(out.summary.hasContent).toBe(true);
  });
});
