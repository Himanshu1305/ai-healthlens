import { describe, it, expect } from "vitest";
import {
  buildReportCard,
  type CardParam,
  type DashboardReport,
} from "@/lib/dashboard/report-card";

/**
 * Findings 4/5/6 — the dashboard card no longer surfaces a single headline
 * value; it keeps the flag count and the honest all-clear / lab-unknown states.
 * (The visible link affordance in finding 5 and the removed one-line banner in
 * finding 6 are asserted in the Playwright journey spec.)
 */
const REPORT: DashboardReport = {
  id: "r1",
  created_at: "2026-08-15T00:00:00Z",
  report_date: "2026-08-10",
  lab_name: "MedPlus",
  panel_summary: ["cbc"],
  status: "complete",
};

function P(o: Partial<CardParam>): CardParam {
  return {
    canonical: o.canonical ?? "X",
    value: o.value ?? 5,
    unit: o.unit ?? "u",
    flag: o.flag ?? "normal",
    refLow: o.refLow ?? 0,
    refHigh: o.refHigh ?? 10,
  };
}

describe("fixes3 dashboard card — finding 4 (no headline value)", () => {
  it("positive: the card shows date, lab, panels and flag count", () => {
    const vm = buildReportCard(REPORT, [
      P({ flag: "high", value: 20, refLow: 0, refHigh: 10 }),
      P({ flag: "normal" }),
    ]);
    expect(vm.testDate.label).toBe("10 Aug 2026");
    expect(vm.labName).toBe("MedPlus");
    expect(vm.panels.labels).toEqual(["CBC"]);
    expect(vm.flags.label).toBe("1 flagged");
  });

  it("negative: no headline value is produced for the card, even with flags", () => {
    const vm = buildReportCard(REPORT, [
      P({ canonical: "MPV", flag: "high", value: 13.1, refLow: 7, refHigh: 11 }),
    ]);
    expect("headline" in vm).toBe(false);
    expect(JSON.stringify(vm)).not.toContain("13.1");
  });

  it("edge: a report with zero flagged values shows the all-clear state", () => {
    const vm = buildReportCard(REPORT, [P({ flag: "normal" }), P({ flag: "normal" })]);
    expect(vm.flags.tone).toBe("good");
    expect(vm.flags.label).toBe("All within range");
  });

  it("edge: a report with no lab name shows 'Lab not identified', not blank", () => {
    expect(buildReportCard({ ...REPORT, lab_name: null }, []).labName).toBe(
      "Lab not identified",
    );
    expect(buildReportCard({ ...REPORT, lab_name: "  " }, []).labName).toBe(
      "Lab not identified",
    );
  });
});
