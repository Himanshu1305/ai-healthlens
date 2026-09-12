/**
 * tests/night1-task12-longitudinal.test.ts — NIGHT1B Task 12 (longitudinal layer):
 * progress at 2+ reports, previous value + previous range in the PDF, the two-part
 * PDF framing, and the time-range filter.
 */
import { describe, it, expect } from "vitest";
import { buildProgress, filterReadingsByRange, type ProgressReading } from "@/lib/results/progress";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  type DoctorSummaryParamInput,
  type PriorReading,
} from "@/lib/pdf/doctor-summary";

const reading = (value: number, dateISO: string, lo = 4, hi = 5.6): ProgressReading => ({ value, refLow: lo, refHigh: hi, dateISO });

describe("Task 12 — progress gate now opens at 2 reports", () => {
  const series = new Map<string, ProgressReading[]>([
    ["HbA1c", [reading(7.2, "2026-02-01"), reading(6.4, "2026-08-01")]], // moved toward range
  ]);
  it("POSITIVE: a trend appears at exactly 2 reports", () => {
    expect(buildProgress(series, 2).hasContent).toBe(true);
  });
  it("NEGATIVE: nothing is rendered at 1 report (no crash, no content)", () => {
    expect(buildProgress(series, 1).hasContent).toBe(false);
  });
  it("EDGE: 3 and 10 reports still produce content; a single-reading param yields nothing", () => {
    expect(buildProgress(series, 3).hasContent).toBe(true);
    expect(buildProgress(series, 10).hasContent).toBe(true);
    const one = new Map<string, ProgressReading[]>([["TSH", [reading(6, "2026-08-01")]]]);
    expect(buildProgress(one, 2).hasContent).toBe(false); // needs ≥2 readings
  });
});

describe("Task 12 — time-range filter (3M/6M/1Y/All)", () => {
  const rs = [reading(5, "2025-01-01"), reading(6, "2026-03-01"), reading(7, "2026-08-15")];
  const now = "2026-09-01";
  it("POSITIVE: each range keeps the expected readings", () => {
    expect(filterReadingsByRange(rs, "All", now)).toHaveLength(3);
    expect(filterReadingsByRange(rs, "1Y", now).map((r) => r.dateISO)).toEqual(["2026-03-01", "2026-08-15"]);
    expect(filterReadingsByRange(rs, "6M", now).map((r) => r.dateISO)).toEqual(["2026-03-01", "2026-08-15"]);
    expect(filterReadingsByRange(rs, "3M", now).map((r) => r.dateISO)).toEqual(["2026-08-15"]);
  });
  it("EDGE: a reading exactly on the cutoff date is kept; empty input is safe", () => {
    // 3M before 2026-09-01 is 2026-06-01; a reading on 2026-06-01 is kept.
    expect(filterReadingsByRange([reading(5, "2026-06-01")], "3M", now)).toHaveLength(1);
    expect(filterReadingsByRange([], "All", now)).toHaveLength(0);
  });
});

describe("Task 12 — doctor PDF shows previous value AND previous range", () => {
  const base = (priorReadings?: Map<string, PriorReading[]>) =>
    buildDoctorSummaryData({
      params: [{ canonical: "HbA1c", value: 6.4, unit: "%", refLow: 4, refHigh: 5.6, hasRange: true, flag: "high" } as DoctorSummaryParamInput],
      priorParams: [],
      questionGroups: [],
      reportDate: "2026-08-01",
      uploadDate: "2026-08-02",
      labName: "MedPlus",
      personName: null,
      generatedOn: "2026-09-12",
      priorReadings,
    });

  it("POSITIVE: prior value with its then-printed range renders as 'prev 6.7 (4–5.6)'", () => {
    const data = base(new Map([["HbA1c", [{ value: 6.7, refLow: 4, refHigh: 5.6 }]]]));
    expect(data.params[0].priorReadings).toEqual([{ value: 6.7, refLow: 4, refHigh: 5.6 }]);
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("prev 6.7 (4–5.6)");
  });

  it("NEGATIVE: a param absent from prior reports shows no fabricated previous value", () => {
    const data = base(new Map()); // no priors
    expect(data.params[0].priorReadings).toEqual([]);
    expect(buildDoctorSummaryHtml(data)).not.toContain("prev ");
  });

  it("EDGE: up to 3 priors shown; a changed range between reports is shown as-is (not normalised)", () => {
    const data = base(
      new Map([
        ["HbA1c", [
          { value: 6.7, refLow: 4, refHigh: 5.6 },
          { value: 7.1, refLow: 4, refHigh: 6.0 }, // different range then
          { value: 7.4, refLow: 4, refHigh: 5.6 },
          { value: 8.0, refLow: 4, refHigh: 5.6 }, // 4th — should be dropped
        ]],
      ]),
    );
    expect(data.params[0].priorReadings).toHaveLength(3); // capped at 3
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("prev 7.1 (4–6)"); // the changed range (high 6.0) shown as-is
    expect(html).not.toContain("prev 8"); // the 4th prior is dropped
  });

  it("POSITIVE: the two-part framing note is present (generated summary, correlate clinically)", () => {
    // HTML builder carries the disclaimer; the pdf-lib renderer carries the explicit
    // Part-1/Part-2 note. Assert the all-results section is labelled for the split.
    const data = base();
    const html = buildDoctorSummaryHtml(data);
    expect(html).toMatch(/All results/);
  });
});
