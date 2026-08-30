import { describe, it, expect } from "vitest";
import {
  visibleReports,
  sortReports,
  type DashboardReport,
} from "@/lib/dashboard/report-card";

/**
 * Finding 2 — reports that failed to be read gave the user nothing and must not
 * appear in the dashboard list. They are RETAINED in the DB but filtered from
 * display. Reports still PROCESSING must still appear.
 */
function rep(id: string, status: string, date = "2026-08-01"): DashboardReport {
  return {
    id,
    created_at: `${date}T00:00:00Z`,
    report_date: date,
    lab_name: "MedPlus",
    panel_summary: ["cbc"],
    status,
  };
}

describe("fixes3 failed reports — visibleReports", () => {
  it("positive: 4 failed + 2 complete → shows 2", () => {
    const reports = [
      rep("f1", "failed"),
      rep("c1", "complete"),
      rep("f2", "failed"),
      rep("f3", "failed"),
      rep("c2", "complete"),
      rep("f4", "failed"),
    ];
    const out = visibleReports(reports);
    expect(out).toHaveLength(2);
    expect(out.map((r) => r.id)).toEqual(["c1", "c2"]);
  });

  it("negative: a failed report never appears", () => {
    const out = visibleReports([rep("f1", "failed")]);
    expect(out.some((r) => r.status === "failed")).toBe(false);
  });

  it("negative: reports still processing DO appear (not filtered out)", () => {
    const reports = [
      rep("q", "queued"),
      rep("o", "ocr"),
      rep("e", "extracting"),
      rep("a", "analyzing"),
    ];
    const out = visibleReports(reports);
    expect(out).toHaveLength(4);
    expect(out.map((r) => r.status).sort()).toEqual([
      "analyzing",
      "extracting",
      "ocr",
      "queued",
    ]);
  });

  it("edge: a user with only failed reports sees nothing (drives the empty state)", () => {
    const out = visibleReports([rep("f1", "failed"), rep("f2", "failed")]);
    expect(out).toHaveLength(0);
  });

  it("edge: filtering composes with sort and preserves complete order", () => {
    const reports = [
      rep("old", "complete", "2026-01-01"),
      rep("failed", "failed", "2026-09-01"),
      rep("new", "complete", "2026-08-01"),
    ];
    const out = visibleReports(sortReports(reports));
    // Failed dropped even though it is the most recent; complete newest-first.
    expect(out.map((r) => r.id)).toEqual(["new", "old"]);
  });
});
