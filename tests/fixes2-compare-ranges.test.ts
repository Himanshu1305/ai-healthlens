/**
 * tests/fixes2-compare-ranges.test.ts — FIXES2 Phase 2: reference ranges in the
 * comparison, per-lab-aware.
 *
 * The founder's design (correct, built as specified):
 *  - All reports from the SAME lab → one range column beside the parameter, since
 *    it genuinely applies to every value in the row.
 *  - Reports from DIFFERENT labs → the range renders under each value, because a
 *    single shared range would falsely imply it applies to all.
 *  - A null lab_name on ANY report → treat as "different" (the honest default).
 *  - Even within the same lab, if the printed range for a parameter DIFFERS
 *    between reports, that row falls back to the per-cell form (ranges change).
 */
import { describe, it, expect } from "vitest";
import {
  buildComparison,
  reportsShareLab,
  type CompareReportInput,
} from "@/lib/compare/build";

function report(
  id: string,
  labName: string | null,
  date: string,
  params: Array<{ canonical: string; value: number | null; unit: string; flag: string; refLow?: number | null; refHigh?: number | null }>,
): CompareReportInput {
  return {
    id,
    report_date: date,
    created_at: date,
    labName,
    params: params.map((p) => ({
      canonical: p.canonical,
      category: "cbc",
      value: p.value,
      unit: p.unit,
      flag: p.flag,
      refLow: p.refLow ?? null,
      refHigh: p.refHigh ?? null,
    })),
  };
}

const hb = (value: number, flag: string, lo = 13, hi = 17) => ({
  canonical: "Hemoglobin",
  value,
  unit: "g/dL",
  flag,
  refLow: lo,
  refHigh: hi,
});

describe("FIXES2 Phase 2 — same lab (positive)", () => {
  const same = () => [
    report("new", "MedPlus", "2026-02-01", [hb(14, "normal")]),
    report("old", "MedPlus", "2026-01-01", [hb(12.5, "borderline_low")]),
  ];

  it("two reports from the same lab with identical ranges use a single range column", () => {
    const c = buildComparison(same());
    expect(reportsShareLab(same())).toBe(true);
    expect(c.sameLab).toBe(true);
    expect(c.rangeMode).toBe("column");
    const row = c.groups.flatMap((g) => g.rows).find((r) => r.canonical === "Hemoglobin")!;
    expect(row.sharedRange).not.toBeNull();
    expect(row.sharedRange!.text).toBe("13–17 g/dL");
    expect(row.rangeVaries).toBe(false);
    // The shared range matches the stored bounds exactly.
    expect(row.sharedRange!.low).toBe(13);
    expect(row.sharedRange!.high).toBe(17);
    // No per-cell ranges are needed in column mode.
    expect(row.cells[0].rangeText).toBe("13–17 g/dL"); // still available, but UI uses the column
  });
});

describe("FIXES2 Phase 2 — different labs (positive)", () => {
  const diff = () => [
    report("new", "SRL", "2026-02-01", [hb(14, "normal", 13, 17)]),
    report("old", "Thyrocare", "2026-01-01", [hb(12.5, "low", 12, 16)]),
  ];

  it("different labs render the range under each value (per-cell), not a column", () => {
    const c = buildComparison(diff());
    expect(c.sameLab).toBe(false);
    expect(c.rangeMode).toBe("per-cell");
    const row = c.groups.flatMap((g) => g.rows).find((r) => r.canonical === "Hemoglobin")!;
    expect(row.sharedRange).toBeNull();
    // Each cell carries its OWN report's range, exactly as stored.
    expect(row.cells[0].rangeText).toBe("13–17 g/dL");
    expect(row.cells[1].rangeText).toBe("12–16 g/dL");
  });
});

describe("FIXES2 Phase 2 — negative (critical safety)", () => {
  it("a null lab_name on ANY report does NOT produce a shared range column", () => {
    const c = buildComparison([
      report("new", "MedPlus", "2026-02-01", [hb(14, "normal")]),
      report("old", null, "2026-01-01", [hb(12.5, "low")]),
    ]);
    expect(reportsShareLab).toBeTypeOf("function");
    expect(c.sameLab).toBe(false);
    expect(c.rangeMode).toBe("per-cell");
    const row = c.groups.flatMap((g) => g.rows)[0];
    expect(row.sharedRange).toBeNull();
    expect(row.cells[0].rangeText).toBe("13–17 g/dL");
  });

  it("same lab but DIFFERENT stored ranges for a parameter → that row is per-cell", () => {
    const c = buildComparison([
      report("new", "MedPlus", "2026-02-01", [hb(14, "normal", 13, 17)]),
      report("old", "MedPlus", "2026-01-01", [hb(12.5, "low", 12, 16)]),
    ]);
    expect(c.sameLab).toBe(true);
    expect(c.rangeMode).toBe("column");
    const row = c.groups.flatMap((g) => g.rows)[0];
    // Ranges changed → no single shared range; fall back to per-cell for this row.
    expect(row.sharedRange).toBeNull();
    expect(row.rangeVaries).toBe(true);
    expect(row.cells[0].rangeText).toBe("13–17 g/dL");
    expect(row.cells[1].rangeText).toBe("12–16 g/dL");
  });

  it("never displays a range that was not printed on that specific report", () => {
    const c = buildComparison([
      report("new", "SRL", "2026-02-01", [hb(14, "normal", 13, 17)]),
      report("old", "SRL", "2026-01-01", [{ canonical: "Hemoglobin", value: 12.5, unit: "g/dL", flag: "low", refLow: null, refHigh: null }]),
    ]);
    const row = c.groups.flatMap((g) => g.rows)[0];
    // The older report printed NO range → its cell shows no fabricated range.
    expect(row.cells[1].rangeText).toBeNull();
  });
});

describe("FIXES2 Phase 2 — edges", () => {
  it("a parameter present in one report and absent from another renders — without a range", () => {
    const c = buildComparison([
      report("new", "SRL", "2026-02-01", [hb(14, "normal"), { canonical: "Ferritin", value: 40, unit: "ng/mL", flag: "normal", refLow: 30, refHigh: 300 }]),
      report("old", "SRL", "2026-01-01", [hb(12.5, "low")]),
    ]);
    const ferritin = c.groups.flatMap((g) => g.rows).find((r) => r.canonical === "Ferritin")!;
    // The older report has no Ferritin → its cell is the "—" empty cell, no range.
    const empty = ferritin.cells.find((c) => c.value === null)!;
    expect(empty.display).toBe("—");
    expect(empty.rangeText).toBeNull();
  });

  it("a parameter with no range at all renders the honest no-range note, not a zero", () => {
    const c = buildComparison([
      report("new", "SRL", "2026-02-01", [{ canonical: "Hemoglobin", value: 14, unit: "g/dL", flag: "unparsed", refLow: null, refHigh: null }]),
      report("old", "SRL", "2026-01-01", [{ canonical: "Hemoglobin", value: 13, unit: "g/dL", flag: "unparsed", refLow: null, refHigh: null }]),
    ]);
    const row = c.groups.flatMap((g) => g.rows)[0];
    // Same lab, no bounds printed by any report → the column shows an honest note.
    expect(c.rangeMode).toBe("column");
    expect(row.sharedRange).not.toBeNull();
    expect(row.sharedRange!.text).toBe("No range printed");
    expect(row.sharedRange!.text).not.toContain("0");
  });

  it("three reports from three different labs render correctly (per-cell)", () => {
    const c = buildComparison([
      report("a", "SRL", "2026-03-01", [hb(14, "normal", 13, 17)]),
      report("b", "Thyrocare", "2026-02-01", [hb(13, "normal", 12, 16)]),
      report("c", "Metropolis", "2026-01-01", [hb(12, "low", 11, 15)]),
    ]);
    expect(c.sameLab).toBe(false);
    expect(c.rangeMode).toBe("per-cell");
    const row = c.groups.flatMap((g) => g.rows)[0];
    expect(row.cells.map((x) => x.rangeText)).toEqual([
      "13–17 g/dL",
      "12–16 g/dL",
      "11–15 g/dL",
    ]);
  });
});
