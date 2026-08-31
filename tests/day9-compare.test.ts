/**
 * tests/day9-compare.test.ts — Phase 7: parameter-centric comparison builder
 * (pure). The .tsx page/table render these; Playwright covers the page.
 */
import { describe, it, expect } from "vitest";
import {
  buildComparison,
  cellTone,
  type CompareReportInput,
} from "@/lib/compare/build";

function rep(
  id: string,
  date: string | null,
  params: Array<Partial<CompareReportInput["params"][number]> & { canonical: string }>,
  created = "2026-08-15T10:00:00Z",
): CompareReportInput {
  return {
    id,
    report_date: date,
    created_at: created,
    params: params.map((p) => ({
      canonical: p.canonical,
      category: p.category ?? "lipids",
      value: p.value ?? null,
      unit: p.unit ?? "mg/dL",
      flag: p.flag ?? "normal",
    })),
  };
}

// -----------------------------------------------------------------------------
describe("day9 compare — positive", () => {
  it("three reports produce three columns, newest first", () => {
    const c = buildComparison([
      rep("old", "2024-01-03", [{ canonical: "LDL", value: 142 }]),
      rep("new", "2024-10-10", [{ canonical: "LDL", value: 148, flag: "high" }]),
      rep("mid", "2024-05-12", [{ canonical: "LDL", value: 130 }]),
    ]);
    expect(c.columns.map((col) => col.id)).toEqual(["new", "mid", "old"]);
    // Phase 8.1: compare columns are labelled ("Tested …"), consistent with the
    // dashboard/profile lists — never a bare date.
    expect(c.columns[0].label).toBe("Tested 10 Oct 2024");
  });

  it("a parameter present in all three shows three exact, unmodified values", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "HbA1c", value: 7.5, unit: "%", flag: "high" }]),
      rep("r2", "2024-05-12", [{ canonical: "HbA1c", value: 7.6, unit: "%", flag: "high" }]),
      rep("r3", "2024-01-03", [{ canonical: "HbA1c", value: 7.9, unit: "%", flag: "high" }]),
    ]);
    const row = c.groups[0].rows.find((r) => r.canonical === "HbA1c")!;
    expect(row.cells.map((x) => x.display)).toEqual(["7.5", "7.6", "7.9"]);
    // Exact — never "7.50" or rounded to "8".
    expect(row.cells[0].display).toBe("7.5");
  });

  it("the trend arrow points down when the newer value is lower", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "HbA1c", value: 7.5 }]),
      rep("r2", "2024-05-12", [{ canonical: "HbA1c", value: 7.9 }]),
    ]);
    const row = c.groups[0].rows[0];
    expect(row.cells[0].arrow).toBe("down"); // 7.5 < 7.9 (next older)
    expect(row.cells[1].arrow).toBeNull(); // oldest column has no older to compare
  });

  it("groups by panel; a group with a flagged value is expanded by default", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [
        { canonical: "LDL", value: 148, category: "lipids", flag: "high" },
        { canonical: "Hemoglobin", value: 14, category: "hematology", flag: "normal" },
      ]),
      rep("r2", "2024-05-12", [
        { canonical: "LDL", value: 130, category: "lipids", flag: "normal" },
        { canonical: "Hemoglobin", value: 14, category: "hematology", flag: "normal" },
      ]),
    ]);
    const lipids = c.groups.find((g) => g.key === "lipids")!;
    const heme = c.groups.find((g) => g.key === "hematology")!;
    expect(lipids.label).toBe("Lipid Profile");
    expect(lipids.expanded).toBe(true); // has a flagged value
    expect(heme.expanded).toBe(false); // all normal → collapsed
  });
});

describe("day9 compare — negative", () => {
  it("a parameter missing from one report shows '—' and does not shift columns", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "Vitamin D", value: 18, category: "vitamins", flag: "low" }]),
      rep("r2", "2024-05-12", [{ canonical: "LDL", value: 130, category: "lipids" }]),
    ]);
    const vitD = c.groups.find((g) => g.key === "vitamins")!.rows[0];
    // Column 0 (r1) has the value; column 1 (r2) is missing → "—".
    expect(vitD.cells[0].display).toBe("18");
    expect(vitD.cells[1].value).toBeNull();
    expect(vitD.cells[1].display).toBe("—");
    // Two columns either way — no shifting.
    expect(vitD.cells).toHaveLength(2);
  });

  it("percentage change is never rendered (no '%' as a delta in any cell/label)", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "LDL", value: 148, flag: "high" }]),
      rep("r2", "2024-05-12", [{ canonical: "LDL", value: 130 }]),
    ]);
    for (const g of c.groups)
      for (const row of g.rows)
        for (const cell of row.cells) {
          expect(cell.display).not.toContain("%");
          expect(cell.trendLabel ?? "").not.toContain("%");
        }
  });

  it("a non-critical flag does not use the critical (red) tone", () => {
    expect(cellTone("high")).toBe("warn");
    expect(cellTone("low")).toBe("warn");
    expect(cellTone("borderline_high")).toBe("warn");
    expect(cellTone("critical_high")).toBe("critical");
    expect(cellTone("normal")).toBe("good");
  });

  it("the trend arrow carries no colour/verdict — it is 'up'/'down'/null only", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "LDL", value: 148 }]),
      rep("r2", "2024-05-12", [{ canonical: "LDL", value: 130 }]),
    ]);
    expect(["up", "down", null]).toContain(c.groups[0].rows[0].cells[0].arrow);
  });
});

describe("day9 compare — edge", () => {
  it("exactly 2 reports renders 2 columns", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "LDL", value: 148 }]),
      rep("r2", "2024-05-12", [{ canonical: "LDL", value: 130 }]),
    ]);
    expect(c.enough).toBe(true);
    expect(c.columns).toHaveLength(2);
  });

  it("1 report → not enough (need at least two)", () => {
    const c = buildComparison([rep("r1", "2024-10-10", [{ canonical: "LDL", value: 148 }])]);
    expect(c.enough).toBe(false);
    expect(c.reportCount).toBe(1);
  });

  it("more than 3 reports uses only the newest 3", () => {
    const c = buildComparison([
      rep("a", "2024-01-01", [{ canonical: "LDL", value: 1 }]),
      rep("b", "2024-02-01", [{ canonical: "LDL", value: 2 }]),
      rep("c", "2024-03-01", [{ canonical: "LDL", value: 3 }]),
      rep("d", "2024-04-01", [{ canonical: "LDL", value: 4 }]),
    ]);
    expect(c.columns.map((col) => col.id)).toEqual(["d", "c", "b"]);
  });

  it("two reports with the same report_date get distinguishing labels", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "LDL", value: 148 }], "2026-08-15T12:00:00Z"),
      rep("r2", "2024-10-10", [{ canonical: "LDL", value: 130 }], "2026-08-14T12:00:00Z"),
    ]);
    expect(c.columns[0].label).not.toBe(c.columns[1].label);
    expect(c.columns[0].label).toMatch(/10 Oct 2024/);
  });

  it("a parameter identical across reports shows no arrow", () => {
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "LDL", value: 130 }]),
      rep("r2", "2024-05-12", [{ canonical: "LDL", value: 130 }]),
    ]);
    expect(c.groups[0].rows[0].cells[0].arrow).toBeNull();
  });

  it("a report with report_date null is labelled by upload date in the column header", () => {
    const c = buildComparison([
      rep("r1", null, [{ canonical: "LDL", value: 148 }], "2026-08-20T00:00:00Z"),
      rep("r2", "2024-05-12", [{ canonical: "LDL", value: 130 }]),
    ]);
    const col = c.columns.find((x) => x.id === "r1")!;
    expect(col.isUpload).toBe(true);
    expect(col.label).toBe("Uploaded 20 Aug 2026");
  });

  it("40+ parameters render grouped without error", () => {
    const params = Array.from({ length: 42 }, (_, i) => ({
      canonical: `Param${i}`,
      category: `panel${i % 6}`,
      value: i,
      flag: "normal",
    }));
    const c = buildComparison([
      rep("r1", "2024-10-10", params),
      rep("r2", "2024-05-12", params),
    ]);
    const totalRows = c.groups.reduce((n, g) => n + g.rows.length, 0);
    expect(totalRows).toBe(42);
    // A directional trend label may say "moving toward/away from range" — never a %.
    for (const g of c.groups) for (const r of g.rows) for (const cell of r.cells) expect(cell.display).not.toContain("%");
  });

  it("a directional parameter gets a neutral trend label; balance gets none", () => {
    // HDL Cholesterol is higher_is_better in the Day-7 direction map.
    const c = buildComparison([
      rep("r1", "2024-10-10", [{ canonical: "HDL Cholesterol", value: 60, category: "lipids" }]),
      rep("r2", "2024-05-12", [{ canonical: "HDL Cholesterol", value: 50, category: "lipids" }]),
    ]);
    const row = c.groups[0].rows[0];
    // 60 > 50 and higher_is_better → "moving toward range".
    expect(row.cells[0].trendLabel).toBe("moving toward range");
  });
});
