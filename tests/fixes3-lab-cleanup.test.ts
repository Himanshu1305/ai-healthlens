import { describe, it, expect } from "vitest";
import {
  planLabNameCleanup,
  type LabNameRow,
} from "@/lib/pipeline/lab-name-cleanup";
import {
  sanitizeLabName,
  extractLabName,
} from "@/supabase/functions/_shared/report-meta";

/**
 * Finding 3 — the extractor fix is correct; existing rows carry stale package
 * names. The cleanup nulls ONLY package-name values, never a legitimate lab.
 */
describe("fixes3 lab cleanup — extractor is correct on fresh data", () => {
  it("positive: a real MedPlus report returns MedPlus, not a package name", () => {
    const report = `MedPlus Diagnostics\nNABL Accredited\nPatient Name: Asha\nHemoglobin 11.4 g/dL 12-15`;
    expect(extractLabName(report)).toBe("MedPlus");
    expect(sanitizeLabName("MedPlus")).toBe("MedPlus");
  });

  it("negative: the founder's stale value is rejected by both paths", () => {
    expect(sanitizeLabName("MDx Joints & Bones Wellness")).toBeNull();
    expect(
      extractLabName("MDx Joints & Bones Wellness\nComplete Blood Count"),
    ).toBeNull();
  });
});

describe("fixes3 lab cleanup — planLabNameCleanup", () => {
  const rows: LabNameRow[] = [
    { id: "bad1", lab_name: "MDx Joints & Bones Wellness" },
    { id: "bad2", lab_name: "Comprehensive Health Package" },
    { id: "good1", lab_name: "MedPlus" },
    { id: "good2", lab_name: "SRL Diagnostics" },
    { id: "good3", lab_name: "Dr Lal PathLabs" },
    { id: "null1", lab_name: null },
  ];

  it("positive: identifies package-name values for nulling", () => {
    const plan = planLabNameCleanup(rows);
    expect(plan.changes.map((c) => c.id).sort()).toEqual(["bad1", "bad2"]);
    expect(plan.changes.every((c) => c.to === null)).toBe(true);
  });

  it("negative: never nulls a legitimate lab name", () => {
    const plan = planLabNameCleanup(rows);
    const nulledIds = new Set(plan.changes.map((c) => c.id));
    expect(nulledIds.has("good1")).toBe(false);
    expect(nulledIds.has("good2")).toBe(false);
    expect(nulledIds.has("good3")).toBe(false);
    expect(plan.kept).toBe(3);
  });

  it("edge: a lab name that legitimately contains 'Diagnostics' is kept", () => {
    const plan = planLabNameCleanup([{ id: "x", lab_name: "Sunrise Diagnostics" }]);
    expect(plan.changes).toHaveLength(0);
  });

  it("edge: a null lab name is left null (not counted, not changed)", () => {
    const plan = planLabNameCleanup([{ id: "x", lab_name: null }]);
    expect(plan.scanned).toBe(0);
    expect(plan.changes).toHaveLength(0);
  });

  it("edge: idempotent — re-running over already-nulled rows changes nothing", () => {
    const afterApply: LabNameRow[] = [
      { id: "bad1", lab_name: null },
      { id: "good1", lab_name: "MedPlus" },
    ];
    expect(planLabNameCleanup(afterApply).changes).toHaveLength(0);
  });
});
