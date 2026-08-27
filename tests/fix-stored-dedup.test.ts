/**
 * tests/fix-stored-dedup.test.ts — Duplication fix, Phase 2: the repair planner
 * (lib/pipeline/stored-dedup.ts) that removes duplicate report_parameters rows
 * from reports processed before the pipeline dedup existed (BUG 2).
 *
 * The planner reuses the live dedup rule (dedupe.identityKey / valueKey /
 * dedupeMatches). These tests cover the collapse, merge, dry-run, idempotency,
 * and the safety boundaries (different values / different reports never merge).
 */
import { describe, it, expect } from "vitest";
import { planStoredDedup, type StoredRow } from "@/lib/pipeline/stored-dedup";

let seq = 0;
function row(p: Partial<StoredRow>): StoredRow {
  seq += 1;
  return {
    id: p.id ?? `id-${seq}`,
    report_id: p.report_id ?? "R1",
    parameter_id: p.parameter_id ?? null,
    raw_name: p.raw_name ?? "Hemoglobin",
    canonical_value: p.canonical_value ?? 15.1,
    unit: p.unit ?? null,
    ref_low: p.ref_low ?? null,
    ref_high: p.ref_high ?? null,
    ref_source: p.ref_source ?? "none",
    flag: p.flag ?? "normal",
    extraction_confidence: p.extraction_confidence ?? 1,
    source_location: p.source_location ?? null,
    quality_flags: p.quality_flags ?? [],
    created_at: p.created_at ?? "2026-08-26T15:36:18.000000+00:00",
  };
}

/** Apply a plan to an in-memory row set (delete losers, patch winners). */
function apply(rows: StoredRow[], plan: ReturnType<typeof planStoredDedup>): StoredRow[] {
  const del = new Set(plan.deletes.map((d) => d.id));
  const upd = new Map(plan.updates.map((u) => [u.id, u.fields]));
  return rows
    .filter((r) => !del.has(r.id))
    .map((r) => (upd.has(r.id) ? ({ ...r, ...upd.get(r.id) } as StoredRow) : r));
}

describe("fix-stored-dedup (positive)", () => {
  it("two rows with the same report+name+value collapse to one", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", unit: "gm/dL", ref_low: 13, ref_high: 17 }),
      row({ id: "b", parameter_id: "pid1", unit: null, ref_low: 13, ref_high: 17 }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.deletes).toHaveLength(1);
    // The row WITHOUT a unit is the one deleted; the complete row survives.
    expect(plan.deletes[0].id).toBe("b");
    expect(plan.deletes[0].keptId).toBe("a");
    expect(apply(rows, plan)).toHaveLength(1);
  });

  it("the kept row has the unit when one copy had it and the other did not", () => {
    const rows = [
      row({ id: "nounit", parameter_id: "pid1", unit: null }),
      row({ id: "withunit", parameter_id: "pid1", unit: "gm/dL" }),
    ];
    const plan = planStoredDedup(rows);
    const survivor = apply(rows, plan);
    expect(survivor).toHaveLength(1);
    expect(survivor[0].unit).toBe("gm/dL");
  });

  it("fields merge: the kept row gains the range from the deleted row when it lacked one", () => {
    // Winner has the unit (more complete) but NO range; loser has the range.
    const rows = [
      row({ id: "winner", parameter_id: "pid1", unit: "mg/dL", ref_low: null, ref_high: null, flag: "unparsed" }),
      row({ id: "loser", parameter_id: "pid1", unit: null, ref_low: 0, ref_high: 200, flag: "normal" }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.deletes.map((d) => d.id)).toEqual(["loser"]);
    const upd = plan.updates.find((u) => u.id === "winner");
    expect(upd, "winner should be updated with merged range").toBeTruthy();
    expect(upd!.fields.ref_low).toBe(0);
    expect(upd!.fields.ref_high).toBe(200);
    // Flag recomputed from the merged range (162-style value 15.1 within 0..200 → normal).
    const survivor = apply(rows, plan);
    expect(survivor[0].ref_high).toBe(200);
  });

  it("a second run deletes 0 rows (idempotent)", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", unit: "gm/dL", ref_low: 13, ref_high: 17 }),
      row({ id: "b", parameter_id: "pid1", unit: null, ref_low: 13, ref_high: 17 }),
    ];
    const first = planStoredDedup(rows);
    const afterFirst = apply(rows, first);
    const second = planStoredDedup(afterFirst);
    expect(second.deletes).toHaveLength(0);
    expect(second.updates).toHaveLength(0);
  });

  it("reports per-report before/after counts", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", unit: "gm/dL" }),
      row({ id: "b", parameter_id: "pid1", unit: null }),
      row({ id: "c", parameter_id: "pid2", raw_name: "RBC", canonical_value: 5.0, unit: "M/uL" }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.byReport["R1"]).toEqual({ before: 3, after: 2, deleted: 1 });
  });
});

describe("fix-stored-dedup (negative): safety boundaries", () => {
  it("rows with the same name but DIFFERENT values are NOT deleted", () => {
    // A genuine repeat test on one report (e.g. fasting vs post-prandial glucose).
    const rows = [
      row({ id: "fasting", parameter_id: null, raw_name: "Glucose", canonical_value: 92, unit: "mg/dL" }),
      row({ id: "pp", parameter_id: null, raw_name: "Glucose", canonical_value: 140, unit: "mg/dL" }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.deletes).toHaveLength(0);
    expect(apply(rows, plan)).toHaveLength(2);
  });

  it("rows from DIFFERENT reports are never merged", () => {
    const rows = [
      row({ id: "r1", report_id: "R1", parameter_id: "pid1", unit: "gm/dL" }),
      row({ id: "r2", report_id: "R2", parameter_id: "pid1", unit: null }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.deletes).toHaveLength(0);
    expect(apply(rows, plan)).toHaveLength(2);
  });

  it("the plan only ever targets rows that exist in the input (never other tables)", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", unit: "gm/dL" }),
      row({ id: "b", parameter_id: "pid1", unit: null }),
    ];
    const plan = planStoredDedup(rows);
    const inputIds = new Set(rows.map((r) => r.id));
    for (const d of plan.deletes) expect(inputIds.has(d.id)).toBe(true);
    for (const u of plan.updates) expect(inputIds.has(u.id)).toBe(true);
  });

  it("planning alone mutates nothing (dry-run parity): the input rows are unchanged", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", unit: "gm/dL" }),
      row({ id: "b", parameter_id: "pid1", unit: null }),
    ];
    const snapshot = JSON.stringify(rows);
    planStoredDedup(rows);
    expect(JSON.stringify(rows)).toBe(snapshot);
  });
});

describe("fix-stored-dedup (edge)", () => {
  it("three copies of the same parameter collapse to one", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", unit: "gm/dL" }),
      row({ id: "b", parameter_id: "pid1", unit: null }),
      row({ id: "c", parameter_id: "pid1", unit: null }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.deletes).toHaveLength(2);
    expect(apply(rows, plan)).toHaveLength(1);
  });

  it("a report with no duplicates is untouched (in == out)", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", raw_name: "Hemoglobin", canonical_value: 15.1 }),
      row({ id: "b", parameter_id: "pid2", raw_name: "RBC", canonical_value: 5.0 }),
      row({ id: "c", parameter_id: null, raw_name: "MCV", canonical_value: 88 }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.deletes).toHaveLength(0);
    expect(plan.updates).toHaveLength(0);
    expect(apply(rows, plan)).toHaveLength(3);
  });

  it("rows differing only in raw_name whitespace or case are the same identity (unmatched rows)", () => {
    const rows = [
      row({ id: "a", parameter_id: null, raw_name: "Total  Leucocyte  Count", canonical_value: 6660, unit: "/cumm" }),
      row({ id: "b", parameter_id: null, raw_name: "total leucocyte count", canonical_value: 6660, unit: null }),
    ];
    const plan = planStoredDedup(rows);
    expect(plan.deletes).toHaveLength(1);
    expect(plan.deletes[0].id).toBe("b"); // the no-unit copy is dropped
  });

  it("a report whose every row is a duplicate never ends up with zero rows", () => {
    const rows = [
      row({ id: "a", parameter_id: "pid1", unit: "gm/dL" }),
      row({ id: "b", parameter_id: "pid1", unit: null }),
    ];
    const plan = planStoredDedup(rows);
    const survivors = apply(rows, plan);
    expect(survivors.length).toBeGreaterThanOrEqual(1);
  });
});
