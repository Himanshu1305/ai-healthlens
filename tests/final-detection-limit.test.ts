/**
 * tests/final-detection-limit.test.ts — FINAL task-2. The results view model
 * surfaces detection-limit + qualitative values from value_text / value_operator:
 *   lessThan  → "<0.005"
 *   greaterThan → ">10000"
 *   qualitative → the printed word, flagged isQualitative (no ValueLine, no flag)
 *   ordinary numeric → displayValue undefined (renders the bare number as before)
 */
import { describe, it, expect } from "vitest";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";

function row(over: Partial<DbReportParameter>): DbReportParameter {
  return {
    parameter_id: "p1",
    raw_name: "TSH",
    value: 0.005,
    canonical_value: 0.005,
    unit: "µIU/mL",
    ref_low: 0.4,
    ref_high: 4.0,
    ref_source: "printed_range",
    ref_text: null,
    flag: "low",
    quality_flags: [],
    value_text: null,
    value_operator: "none",
    parameters: { display_name: "TSH", canonical_unit: "µIU/mL" },
    ...over,
  };
}

function only(rows: DbReportParameter[]) {
  return buildResultsView(rows, null).params[0];
}

describe("FINAL task-2 — detection-limit + qualitative display", () => {
  it("lessThan renders '<0.005' from value_text", () => {
    const p = only([row({ value_operator: "lessThan", value_text: "<0.005" })]);
    expect(p.displayValue).toBe("<0.005");
    expect(p.isQualitative).toBe(false);
  });

  it("lessThan reconstructs '<0.005' when value_text is absent", () => {
    const p = only([row({ value_operator: "lessThan", value_text: null, value: 0.005 })]);
    expect(p.displayValue).toBe("<0.005");
  });

  it("greaterThan renders '>10000'", () => {
    const p = only([
      row({ raw_name: "D-Dimer", value: 10000, canonical_value: 10000, value_operator: "greaterThan", value_text: ">10000" }),
    ]);
    expect(p.displayValue).toBe(">10000");
  });

  it("qualitative renders the printed word and sets isQualitative", () => {
    const p = only([
      row({
        raw_name: "HIV",
        value: null,
        canonical_value: null,
        ref_low: null,
        ref_high: null,
        ref_source: "none",
        flag: "unparsed",
        quality_flags: ["qualitative"],
        value_operator: "none",
        value_text: "Non-Reactive",
        parameters: { display_name: "HIV", canonical_unit: null },
      }),
    ]);
    expect(p.isQualitative).toBe(true);
    expect(p.displayValue).toBe("Non-Reactive");
  });

  it("an ordinary numeric has NO displayValue (bare number, unchanged)", () => {
    const p = only([row({ value_operator: "none", value_text: null })]);
    expect(p.displayValue).toBeUndefined();
    expect(p.isQualitative).toBe(false);
    expect(p.value).toBe(0.005);
  });

  it("rows missing the new columns entirely still build (pre-migration safe)", () => {
    const base = row({});
    delete (base as Partial<DbReportParameter>).value_text;
    delete (base as Partial<DbReportParameter>).value_operator;
    const p = only([base]);
    expect(p.displayValue).toBeUndefined();
    expect(p.value).toBe(0.005);
  });
});
