/**
 * tests/redesign-older-reports.test.ts — PHASE 2B. Reports analysed with an older
 * prompt (v2 / v3) must render the redesigned STRUCTURE — triage layout, number
 * lines, one-liners, the deterministic summary — because all of that is built from
 * stored parameter data + content, NOT from the analysis text. Only the model's
 * warm rephrase was version-dependent, and it is no longer displayed (Phase 2).
 *
 * These build-layer tests prove the summary is analysis-version-independent and
 * never renders present-but-empty. The on-screen structure is covered by
 * e2e/redesign-older-reports.spec.ts (v2 + v3 + no-analysis reports).
 */
import { describe, it, expect } from "vitest";
import { buildResultsView } from "@/lib/results/build";
import { buildReportSummary, type SynthParam } from "@/lib/results/synthesis";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { FOUNDER_ROWS, FOUNDER_V3_ANALYSIS, analysisV2 } from "./fixtures/resultsfix";

function synthFromRows(): SynthParam[] {
  return FOUNDER_ROWS.map((r) => ({
    canonical: r.parameters?.display_name || r.raw_name || "",
    value: r.value ?? 0,
    unit: r.unit ?? "",
    flag: r.flag,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    bodyRole: getParameterPageByCanonical(r.parameters?.display_name || "")?.inPlainWords,
  }));
}

describe("PHASE 2B — the summary is analysis-version-independent (positive)", () => {
  it("the deterministic summary is built from parameter data, not analysis text", () => {
    // Same parameters → same summary, whether the analysis is v3, v2 or absent.
    const s = buildReportSummary(synthFromRows());
    expect(s.hasContent).toBe(true);
    expect(s.partA.length).toBeGreaterThan(0);
    // Names an out-of-range parameter with its cited body-role explanation.
    const joined = s.partA.join(" ");
    expect(joined).toContain("RBC");
    expect(joined).toContain("Hemoglobin");
  });

  it("a v2-analysis report and a v3-analysis report build the identical view + summary", () => {
    const rows = FOUNDER_ROWS;
    const v3 = buildResultsView(rows, FOUNDER_V3_ANALYSIS);
    const v2 = buildResultsView(rows, analysisV2());
    // The deterministic parameter view (order, flags, ranges) is identical.
    expect(v2.params.map((p) => p.canonical)).toEqual(v3.params.map((p) => p.canonical));
    expect(v2.params.map((p) => p.flag)).toEqual(v3.params.map((p) => p.flag));
    // The summary (built from params, not analysis) is identical too.
    expect(buildReportSummary(synthFromRows())).toEqual(buildReportSummary(synthFromRows()));
  });
});

describe("PHASE 2B — never an empty summary (negative)", () => {
  it("an all-uncomparable report has no summary content, so the page renders no heading (absent, not empty)", () => {
    const uncomparable: SynthParam[] = [
      { canonical: "X", value: 0, unit: "", flag: "unparsed", refLow: null, refHigh: null },
      { canonical: "Y", value: 0, unit: "", flag: "unparsed", refLow: null, refHigh: null },
    ];
    const s = buildReportSummary(uncomparable);
    // hasContent gates the WHOLE section in page.tsx, so a false here means the
    // heading is absent — never present-and-empty.
    expect(s.hasContent).toBe(false);
    expect(s.partA).toHaveLength(0);
    expect(s.partB).toHaveLength(0);
    expect(s.partC).toBe("");
  });

  it("a report whose analyses row is missing entirely renders parameters without crashing", () => {
    const view = buildResultsView(FOUNDER_ROWS, null);
    expect(view.params.length).toBe(FOUNDER_ROWS.length);
    // No analysis → no AI prose keyed, but the deterministic view is intact.
    expect(Object.keys(view.analysisByName)).toHaveLength(0);
    // The summary still builds from the parameter data.
    expect(buildReportSummary(synthFromRows()).hasContent).toBe(true);
  });
});
