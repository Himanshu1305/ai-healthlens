/**
 * tests/batch2-phase4.test.ts — Batch 2, Phase 4: lipid panel clinical ordering.
 *
 * The lipid panel is presented in clinical priority (LDL first), both in the
 * parameter data (pillar page + listings, driven by getParametersByPanel) and in
 * the /dashboard/compare view (buildComparison sorts the Lipid group).
 */
import { describe, it, expect } from "vitest";
import { getParametersByPanel, getPanelPillar } from "@/content/parameters/data";
import {
  buildComparison,
  LIPID_CLINICAL_ORDER,
  type CompareReportInput,
} from "@/lib/compare/build";

const EXPECTED_ORDER = [
  "LDL Cholesterol",
  "HDL Cholesterol",
  "Triglycerides",
  "Total Cholesterol",
  "Non-HDL Cholesterol",
  "VLDL Cholesterol",
  "TC/HDL Ratio",
  "LDL : HDL Ratio",
  "Lipoprotein(a)",
  "Apolipoprotein B",
  "Apolipoprotein A1",
  "ApoB/ApoA1 Ratio",
  "HDL/LDL Ratio",
  "Triglyceride/HDL Ratio",
];

function lipidNames(): string[] {
  return getParametersByPanel("lipid").map((p) => p.canonical);
}

function rep(
  id: string,
  date: string,
  params: Array<{ canonical: string; value?: number | null; flag?: string }>,
): CompareReportInput {
  return {
    id,
    report_date: date,
    created_at: "2026-08-15T10:00:00Z",
    params: params.map((p) => ({
      canonical: p.canonical,
      category: "lipids",
      value: p.value ?? 100,
      unit: "mg/dL",
      flag: p.flag ?? "normal",
    })),
  };
}

function lipidGroupRows(c: ReturnType<typeof buildComparison>): string[] {
  // Only one group here (all params share category "lipids").
  return c.groups[0].rows.map((r) => r.canonical);
}

describe("batch2 phase4: parameter data ordering (positive)", () => {
  it("the lipid panel data lists LDL before Total Cholesterol", () => {
    const names = lipidNames();
    expect(names.indexOf("LDL Cholesterol")).toBeLessThan(names.indexOf("Total Cholesterol"));
  });

  it("the lipid panel data is in the full clinical order", () => {
    expect(lipidNames()).toEqual(EXPECTED_ORDER);
  });

  it("the panel pillar members are in clinical order (LDL first)", () => {
    const members = getPanelPillar("lipid")!.members.map((m) => m.canonical);
    expect(members[0]).toBe("LDL Cholesterol");
    expect(members.indexOf("LDL Cholesterol")).toBeLessThan(members.indexOf("Total Cholesterol"));
  });

  it("the shared clinical-order constant matches the expected order", () => {
    expect(LIPID_CLINICAL_ORDER).toEqual(EXPECTED_ORDER);
  });
});

describe("batch2 phase4: comparison view ordering (positive)", () => {
  it("renders LDL before Total Cholesterol within the Lipid group even if the report lists them reversed", () => {
    // Report lists Total Cholesterol FIRST, LDL later — output must reorder.
    const c = buildComparison([
      rep("r1", "2024-10-10", [
        { canonical: "Total Cholesterol", value: 210 },
        { canonical: "Triglycerides", value: 180 },
        { canonical: "LDL Cholesterol", value: 140, flag: "high" },
        { canonical: "HDL Cholesterol", value: 40 },
      ]),
    ]);
    const rows = lipidGroupRows(c);
    expect(rows.indexOf("LDL Cholesterol")).toBeLessThan(rows.indexOf("Total Cholesterol"));
    // Full expected relative order for the four present.
    expect(rows).toEqual([
      "LDL Cholesterol",
      "HDL Cholesterol",
      "Triglycerides",
      "Total Cholesterol",
    ]);
  });
});

describe("batch2 phase4: ordering (negative)", () => {
  it("Total Cholesterol never appears before LDL in the lipid data listing", () => {
    const names = lipidNames();
    expect(names.indexOf("Total Cholesterol")).toBeGreaterThan(names.indexOf("LDL Cholesterol"));
  });
});

describe("batch2 phase4: edge cases", () => {
  it("a report with only Total Cholesterol and HDL (no LDL) renders without breaking the ordering", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [
        { canonical: "Total Cholesterol", value: 200 },
        { canonical: "HDL Cholesterol", value: 45 },
      ]),
    ]);
    const rows = lipidGroupRows(c);
    // HDL (clinical index 1) comes before Total Cholesterol (index 3).
    expect(rows).toEqual(["HDL Cholesterol", "Total Cholesterol"]);
  });

  it("a report with all 11 lipid parameters renders them all in clinical order", () => {
    const shuffled = [...EXPECTED_ORDER].reverse().map((c) => ({ canonical: c, value: 50 }));
    const c = buildComparison([rep("r1", "2024-10-10", shuffled)]);
    expect(lipidGroupRows(c)).toEqual(EXPECTED_ORDER);
  });

  it("an unknown (non-lipid) parameter keeps its place and does not crash the sort", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [
        { canonical: "Total Cholesterol", value: 200 },
        { canonical: "LDL Cholesterol", value: 130 },
        { canonical: "SomeNovelMarker", value: 5 },
      ]),
    ]);
    const rows = lipidGroupRows(c);
    expect(rows.indexOf("LDL Cholesterol")).toBeLessThan(rows.indexOf("Total Cholesterol"));
    // The unknown marker sorts after the known clinical set (Infinity key).
    expect(rows[rows.length - 1]).toBe("SomeNovelMarker");
  });
});
