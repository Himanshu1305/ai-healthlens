/**
 * tests/day9-dashboard.test.ts — Phase 6: dashboard report-history card
 * view-models (pure). The .tsx page renders these; Playwright covers the page.
 */
import { describe, it, expect } from "vitest";
import {
  buildReportCard,
  pickHeadline,
  sortReports,
  panelLabel,
  formatDmy,
  type DashboardReport,
  type CardParam,
} from "@/lib/dashboard/report-card";

function report(over: Partial<DashboardReport> = {}): DashboardReport {
  return {
    id: "r1",
    created_at: "2026-08-15T10:00:00Z",
    report_date: "2024-10-10",
    lab_name: "MedPlus",
    panel_summary: ["hematology", "lipids", "thyroid"],
    status: "complete",
    ...over,
  };
}

const P = (over: Partial<CardParam>): CardParam => ({
  canonical: "X",
  value: 1,
  unit: "u",
  flag: "normal",
  refLow: 0,
  refHigh: 10,
  ...over,
});

// -----------------------------------------------------------------------------
describe("day9 dashboard card — positive", () => {
  it("a report with report_date shows the test date (not upload)", () => {
    const vm = buildReportCard(report(), []);
    expect(vm.testDate).toMatchObject({ label: "10 Oct 2024", isUpload: false });
  });

  it("panel summary renders human labels", () => {
    const vm = buildReportCard(report(), []);
    expect(vm.panels.labels).toEqual(["CBC", "Lipid Profile", "Thyroid"]);
    expect(vm.panels.moreCount).toBe(0);
  });

  it("flag count is correct; the picker still finds the most out-of-range param", () => {
    const params = [
      P({ canonical: "Hemoglobin", value: 14, flag: "normal", refLow: 13, refHigh: 17 }),
      P({ canonical: "LDL Cholesterol", value: 148, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 130 }),
      P({ canonical: "Vitamin D", value: 18, unit: "ng/mL", flag: "low", refLow: 30, refHigh: 100 }),
    ];
    const vm = buildReportCard(report(), params);
    expect(vm.flags.count).toBe(2);
    expect(vm.flags.tone).toBe("warn");
    expect(vm.flags.label).toBe("2 flagged");
    // Finding 4: the CARD no longer renders a single headline value. The pure
    // picker (still used by the summary/PDF) is what these assert.
    // Vitamin D is furthest outside as a proportion: (30-18)/70 = 0.171 vs LDL
    // (148-130)/130 = 0.138 → Vitamin D wins.
    expect("headline" in vm).toBe(false);
    expect(pickHeadline(params)?.canonical).toBe("Vitamin D");
  });

  it("an all-normal report shows the green state and no picker headline", () => {
    const params = [P({ flag: "normal" }), P({ flag: "normal" })];
    const vm = buildReportCard(report(), params);
    expect(vm.flags.tone).toBe("good");
    expect(vm.flags.label).toBe("All within range");
    expect(pickHeadline(params)).toBeNull();
  });

  it("sorts by report_date descending", () => {
    const rs = [
      report({ id: "a", report_date: "2024-01-03" }),
      report({ id: "b", report_date: "2024-10-10" }),
      report({ id: "c", report_date: "2024-05-12" }),
    ];
    expect(sortReports(rs).map((r) => r.id)).toEqual(["b", "c", "a"]);
  });

  it("a critical flag makes the summary red; the picker prefers the critical param", () => {
    const params = [
      P({ canonical: "Potassium", value: 7, unit: "mmol/L", flag: "critical_high", refLow: 3.5, refHigh: 5 }),
      P({ canonical: "LDL", value: 200, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 130 }),
    ];
    const vm = buildReportCard(report(), params);
    expect(vm.flags.tone).toBe("critical");
    expect(pickHeadline(params)?.canonical).toBe("Potassium");
    expect(pickHeadline(params)?.flag).toBe("critical_high");
  });
});

describe("day9 dashboard card — negative", () => {
  it("report_date null shows the upload date, explicitly labelled", () => {
    const vm = buildReportCard(report({ report_date: null }), []);
    expect(vm.testDate.isUpload).toBe(true);
    expect(vm.testDate.label).toBe("15 Aug 2026");
  });

  it("lab_name null shows 'Lab not identified', never an empty string", () => {
    expect(buildReportCard(report({ lab_name: null }), []).labName).toBe("Lab not identified");
    expect(buildReportCard(report({ lab_name: "" }), []).labName).toBe("Lab not identified");
  });

  it("the card VM carries no headline field at all (finding 4)", () => {
    const vm = buildReportCard(report(), [P({ flag: "normal" })]);
    expect("headline" in vm).toBe(false);
  });

  it("a non-critical flag does not use the critical (red) tone", () => {
    const vm = buildReportCard(report(), [P({ flag: "high", value: 20, refLow: 0, refHigh: 10 })]);
    expect(vm.flags.tone).toBe("warn");
    expect(vm.flags.tone).not.toBe("critical");
  });
});

describe("day9 dashboard card — edge", () => {
  it("zero reports → empty (sortReports returns [])", () => {
    expect(sortReports([])).toEqual([]);
  });

  it("a report with no readable parameters shows 'No results could be read', not '0 flagged'", () => {
    const vm = buildReportCard(report(), [P({ flag: "unparsed" }), P({ flag: "unparsed" })]);
    expect(vm.flags.unreadable).toBe(true);
    expect(vm.flags.label).toBe("No results could be read");
    expect(vm.flags.tone).toBe("muted");
  });

  it("a very long lab name passes through unchanged (truncation is CSS, not data)", () => {
    const long = "Sri Sri Sri Very Long Diagnostics And Pathology Laboratory Private Limited";
    expect(buildReportCard(report({ lab_name: long }), []).labName).toBe(long);
  });

  it("panel labels cap at 3 with a +N more count", () => {
    const vm = buildReportCard(
      report({ panel_summary: ["hematology", "lipids", "thyroid", "diabetes", "renal"] }),
      [],
    );
    expect(vm.panels.labels).toHaveLength(3);
    expect(vm.panels.moreCount).toBe(2);
  });

  it("mixed rows (some report_date, some null) sort sensibly", () => {
    const rs = [
      report({ id: "hasDate", report_date: "2024-06-01", created_at: "2026-01-01T00:00:00Z" }),
      report({ id: "noDate", report_date: null, created_at: "2026-08-20T00:00:00Z" }),
    ];
    // noDate falls back to its (newer) created_at → sorts first.
    expect(sortReports(rs).map((r) => r.id)).toEqual(["noDate", "hasDate"]);
  });

  it("pickHeadline returns null when nothing is flagged", () => {
    expect(pickHeadline([P({ flag: "normal" })])).toBeNull();
  });

  it("panelLabel falls back to title-case for an unknown key", () => {
    expect(panelLabel("mystery_panel")).toBe("Mystery Panel");
    expect(formatDmy("2024-10-10")).toBe("10 Oct 2024");
  });
});
