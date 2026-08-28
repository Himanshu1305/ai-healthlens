import { describe, it, expect } from "vitest";
import {
  buildResultsView,
  explanationFor,
  type DbReportParameter,
} from "@/lib/results/build";
import type { AnalysisOutput } from "@/lib/types";

function dbRow(over: Partial<DbReportParameter> = {}): DbReportParameter {
  return {
    parameter_id: "p-hb",
    raw_name: "Hemoglobin",
    value: 14.2,
    canonical_value: 14.2,
    unit: "g/dL",
    ref_low: 13,
    ref_high: 17,
    ref_source: "printed_range",
    flag: "normal",
    quality_flags: [],
    parameters: { display_name: "Hemoglobin", canonical_unit: "g/dL" },
    ...over,
  };
}

function analysis(over: Partial<AnalysisOutput> = {}): AnalysisOutput {
  return {
    summary: "Overall reassuring.",
    urgentCare: false,
    parameters: [
      {
        canonicalName: "Hemoglobin",
        explanation: "expl",
        flagContext: "normal",
        whatYourValueMeans: "Your hemoglobin is comfortably within range.",
        lifestyle: { diet: [], exercise: [], other: [], sleep: [] },
        questionsForDoctor: [],
      },
    ],
    overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
    doctorDiscussionPoints: ["What do these mean together?"],
    language: "en",
    ...over,
  };
}

describe("buildResultsView — positive", () => {
  it("merges DB rows with AI prose", () => {
    const v = buildResultsView([dbRow()], analysis());
    expect(v.params).toHaveLength(1);
    expect(v.params[0].canonical).toBe("Hemoglobin");
    expect(explanationFor(v.analysisByName["Hemoglobin"])).toMatch(/within range/);
    expect(v.doctorQuestions).toEqual(["What do these mean together?"]);
  });

  it("deterministic DB flag overrides any AI flag", () => {
    // DB says high; AI param claims normal — the view must use the DB flag.
    const v = buildResultsView(
      [dbRow({ flag: "high", canonical_value: 200, ref_high: 130 })],
      analysis({
        parameters: [
          {
            canonicalName: "Hemoglobin",
            explanation: "e",
            flagContext: "normal",
            lifestyle: { diet: [], exercise: [], other: [], sleep: [] },
          },
        ],
      }),
    );
    expect(v.params[0].flag).toBe("high");
  });

  it("urgentCare true in analysis triggers the urgent lead", () => {
    const v = buildResultsView([dbRow()], analysis({ urgentCare: true }));
    expect(v.urgent).toBe(true);
  });

  it("a critical DB flag also triggers urgent even if analysis says false", () => {
    const v = buildResultsView(
      [dbRow({ flag: "critical_high" })],
      analysis({ urgentCare: false }),
    );
    expect(v.urgent).toBe(true);
    expect(v.params[0].flag).toBe("critical_high"); // critical ordered first
  });

  it("unmatched parameters display with raw name + printed range", () => {
    const v = buildResultsView(
      [
        dbRow({
          parameter_id: null,
          raw_name: "Serum Widgetase",
          parameters: null,
          flag: "unparsed",
          ref_low: 5,
          ref_high: 25,
          ref_source: "printed_range",
          // Unmatched → no conversion, so the printed value IS the canonical
          // value. The display shows the lab's printed value (BUG 6).
          value: 12,
          canonical_value: 12,
          unit: "U/L",
        }),
      ],
      null,
    );
    expect(v.params[0].canonical).toBe("Serum Widgetase");
    expect(v.params[0].matched).toBe(false);
    expect(v.params[0].refLow).toBe(5);
    expect(v.params[0].refHigh).toBe(25);
    expect(v.params[0].value).toBe(12);
  });
});

describe("buildResultsView — edges", () => {
  it("renders a mix of matched and unmatched", () => {
    const v = buildResultsView(
      [dbRow(), dbRow({ parameter_id: null, raw_name: "Odd Marker", parameters: null, flag: "unparsed" })],
      analysis(),
    );
    expect(v.params).toHaveLength(2);
    expect(v.params.some((p) => p.matched)).toBe(true);
    expect(v.params.some((p) => !p.matched)).toBe(true);
  });

  it("all-unmatched renders gracefully", () => {
    const v = buildResultsView(
      [dbRow({ parameter_id: null, raw_name: "A", parameters: null, flag: "unparsed" })],
      null,
    );
    expect(v.params).toHaveLength(1);
    expect(v.summary.total).toBe(1);
    expect(v.doctorQuestions).toEqual([]);
  });

  it("null analysis (parse failure) still renders the parameter view", () => {
    const v = buildResultsView([dbRow()], null);
    expect(v.params).toHaveLength(1);
    expect(v.analysisByName).toEqual({});
    expect(explanationFor(v.analysisByName["Hemoglobin"])).toBe("");
  });

  it("empty rows → empty view, no crash", () => {
    const v = buildResultsView([], analysis());
    expect(v.params).toEqual([]);
    expect(v.summary.total).toBe(0);
  });
});
