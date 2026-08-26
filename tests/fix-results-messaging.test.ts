/**
 * tests/fix-results-messaging.test.ts — PHASE 4: results messaging + summary
 * arithmetic. The page is a .tsx (untestable in vitest, lesson #10), so we test
 * the pure data it renders from: buildResultsView + computeSummary decide the
 * flag, the unparsed reason, the range visibility, and the summary buckets.
 */
import { describe, it, expect } from "vitest";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { summaryAccountsForAll } from "@/lib/results/summary";

function dbRow(over: Partial<DbReportParameter> = {}): DbReportParameter {
  return {
    parameter_id: "p-x",
    raw_name: "Param",
    value: 5,
    canonical_value: 5,
    unit: "mg/dL",
    ref_low: 1,
    ref_high: 10,
    ref_source: "printed_range",
    flag: "normal",
    quality_flags: [],
    parameters: { display_name: "Param", canonical_unit: "mg/dL" },
    ...over,
  };
}

function view(rows: DbReportParameter[]) {
  return buildResultsView(rows, null);
}
function paramByName(rows: DbReportParameter[], name: string) {
  return view(rows).params.find((p) => p.canonical === name)!;
}

// A representative 32-parameter report: 8 flagged/normal (matched) + a spread of
// unmatched-but-flagged rows + one legitimately uncomparable Creatinine.
function report32(): DbReportParameter[] {
  const rows: DbReportParameter[] = [];
  const mk = (name: string, v: number, lo: number | null, hi: number | null, flag: string, pid: string | null) =>
    dbRow({
      parameter_id: pid,
      raw_name: name,
      value: v,
      canonical_value: v,
      ref_low: lo,
      ref_high: hi,
      flag,
      ref_source: lo !== null || hi !== null ? "printed_range" : "none",
      parameters: pid ? { display_name: name, canonical_unit: "mg/dL" } : null,
    });
  rows.push(mk("Calcium", 8.5, 8.8, 10.6, "borderline_low", "p-ca"));
  rows.push(mk("HDL Cholesterol", 31, 40, 60, "low", "p-hdl"));
  rows.push(mk("LDL Cholesterol", 102, 0, 100, "borderline_high", "p-ldl"));
  rows.push(mk("MPV", 12.3, 7, 11, "high", null));
  rows.push(mk("Basophils", 1.1, 0, 1, "high", "p-baso"));
  rows.push(mk("Platelet Count", 1.61, 1.5, 4, "normal", "p-plt"));
  rows.push(mk("Triglycerides", 147, 0, 150, "normal", "p-tg"));
  rows.push(mk("MCV", 87.8, 83, 101, "normal", "p-mcv"));
  // 23 more normal matched rows
  for (let i = 0; i < 23; i++) rows.push(mk(`Marker ${i}`, 5, 1, 10, "normal", `p-${i}`));
  // 1 legitimately uncomparable value (Creatinine, no printed range)
  rows.push(mk("Creatinine", 1.01, null, null, "unparsed", "p-creat"));
  return rows;
}

describe("PHASE 4 positive", () => {
  it("a 32-parameter report's category counts sum exactly to 32", () => {
    const rows = report32();
    expect(rows).toHaveLength(32);
    const { summary } = view(rows);
    expect(summary.total).toBe(32);
    expect(summaryAccountsForAll(summary)).toBe(true);
    const sum =
      summary.normal +
      summary.slightlyOutside +
      summary.low +
      summary.high +
      summary.critical +
      summary.uncomparable;
    expect(sum).toBe(32);
    expect(summary.uncomparable).toBe(1); // only Creatinine
  });

  it("a value with no printed range shows the 'no reference range' state", () => {
    const p = paramByName(
      [dbRow({ raw_name: "Creatinine", canonical_value: 1.01, value: 1.01, ref_low: null, ref_high: null, flag: "unparsed", ref_source: "none" })],
      "Param",
    );
    expect(p.flag).toBe("unparsed");
    expect(p.hasRange).toBe(false);
    expect(p.unparsedReason).toBe("no_range");
  });

  it("a correctly flagged low value shows the low status, not the unreadable message", () => {
    const p = paramByName([dbRow({ raw_name: "HDL", canonical_value: 31, value: 31, ref_low: 40, ref_high: 60, flag: "low" })], "Param");
    expect(p.flag).toBe("low");
    expect(p.unparsedReason).toBeNull();
    expect(p.hasRange).toBe(true);
  });
});

describe("PHASE 4 negative", () => {
  it("an unparsed card never falls through to the within-range blurb", () => {
    // Every unparsed row carries a concrete reason, so the page renders the
    // no-range/unreadable branch — never blurb_normal ('within your lab's range').
    const noRange = paramByName([dbRow({ canonical_value: 5, value: 5, ref_low: null, ref_high: null, flag: "unparsed" })], "Param");
    const unreadable = paramByName([dbRow({ canonical_value: null, value: null, ref_low: 1, ref_high: 10, flag: "unparsed" })], "Param");
    expect(noRange.unparsedReason).toBe("no_range");
    expect(unreadable.unparsedReason).toBe("unreadable");
    // Neither is "normal", so statusTone/blurb never uses the within-range copy.
    expect(noRange.flag).not.toBe("normal");
    expect(unreadable.flag).not.toBe("normal");
  });

  it("the 0/0 parsing artefact is treated as no usable range (not normal)", () => {
    const p = paramByName([dbRow({ canonical_value: 1.01, value: 1.01, ref_low: 0, ref_high: 0, flag: "unparsed" })], "Param");
    expect(p.hasRange).toBe(false);
    expect(p.unparsedReason).toBe("no_range");
  });

  it("the summary never omits a parameter", () => {
    const rows = [
      dbRow({ flag: "normal" }),
      dbRow({ flag: "low", ref_low: 10, ref_high: 20, canonical_value: 5 }),
      dbRow({ flag: "unparsed", ref_low: null, ref_high: null }),
      dbRow({ flag: "critical_high", ref_low: 0, ref_high: 1, canonical_value: 9 }),
    ];
    expect(summaryAccountsForAll(view(rows).summary)).toBe(true);
  });

  it("a card with parameter_id null is not matched (no enrichment on the page)", () => {
    const p = paramByName(
      [dbRow({ parameter_id: null, raw_name: "Odd Marker", parameters: null, flag: "high", ref_low: 0, ref_high: 1, canonical_value: 5 })],
      "Odd Marker",
    );
    expect(p.matched).toBe(false);
    // The page gates the direction chip + "Learn about" link on `matched`.
  });
});

describe("PHASE 4 edge cases", () => {
  it("every parameter uncomparable → uncomparable == total, normal 0 (sensible summary)", () => {
    const rows = [
      dbRow({ flag: "unparsed", ref_low: null, ref_high: null }),
      dbRow({ flag: "unparsed", ref_low: 0, ref_high: 0 }),
    ];
    const { summary } = view(rows);
    expect(summary.total).toBe(2);
    expect(summary.uncomparable).toBe(2);
    expect(summary.normal).toBe(0);
    expect(summaryAccountsForAll(summary)).toBe(true);
  });

  it("a report with exactly one parameter accounts for it", () => {
    const { summary } = view([dbRow({ flag: "normal" })]);
    expect(summary.total).toBe(1);
    expect(summary.normal).toBe(1);
    expect(summaryAccountsForAll(summary)).toBe(true);
  });

  it("a report where all parameters are normal shows the all-clear state", () => {
    const { summary } = view([dbRow({ flag: "normal" }), dbRow({ flag: "normal" })]);
    expect(summary.normal).toBe(summary.total);
    expect(summary.uncomparable).toBe(0);
  });
});
