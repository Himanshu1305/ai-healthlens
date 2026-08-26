/**
 * tests/fix-backfill.test.ts — PHASE 4C: the flag backfill for existing stored
 * reports. Pure planner tests (planBackfill); the script only adds I/O.
 */
import { describe, it, expect } from "vitest";
import { planBackfill, type BackfillRow } from "@/lib/pipeline/backfill";

function row(over: Partial<BackfillRow>): BackfillRow {
  return { id: "id", canonical_value: 5, ref_low: 1, ref_high: 10, flag: "unparsed", ...over };
}

describe("PHASE 4C positive", () => {
  it("recomputes a wrongly-unparsed row to the correct flag", () => {
    const plan = planBackfill([
      row({ id: "hdl", canonical_value: 31, ref_low: 40, ref_high: 60 }),
    ]);
    expect(plan.changes).toEqual([{ id: "hdl", from: "unparsed", to: "low" }]);
  });

  it("the plan reports the count without writing anything (dry-run is caller-side)", () => {
    const plan = planBackfill([
      row({ id: "a", canonical_value: 102, ref_low: 0, ref_high: 100 }), // borderline_high
      row({ id: "b", canonical_value: 87.8, ref_low: 83, ref_high: 101 }), // normal
    ]);
    expect(plan.scanned).toBe(2);
    expect(plan.changes.map((c) => c.to).sort()).toEqual(["borderline_high", "normal"]);
    // planBackfill performs no I/O — it only returns a plan.
  });

  it("a second run over the applied output changes 0 rows (idempotent)", () => {
    const initial: BackfillRow[] = [row({ id: "hdl", canonical_value: 31, ref_low: 40, ref_high: 60 })];
    const first = planBackfill(initial);
    // Apply the plan in memory.
    const applied = initial.map((r) => {
      const ch = first.changes.find((c) => c.id === r.id);
      return ch ? { ...r, flag: ch.to } : r;
    });
    const second = planBackfill(applied);
    expect(second.changes).toHaveLength(0);
  });
});

describe("PHASE 4C negative", () => {
  it("does NOT modify rows legitimately unparsed (no usable range)", () => {
    const plan = planBackfill([
      row({ id: "creat", canonical_value: 1.01, ref_low: null, ref_high: null }),
    ]);
    expect(plan.changes).toHaveLength(0);
    expect(plan.skipped).toBe(1);
  });

  it("proposes changing ONLY the flag (no other field appears in the plan)", () => {
    const plan = planBackfill([row({ id: "x", canonical_value: 31, ref_low: 40, ref_high: 60 })]);
    for (const c of plan.changes) {
      expect(Object.keys(c).sort()).toEqual(["from", "id", "to"]);
    }
  });

  it("does not touch rows that already have a correct (non-unparsed) flag", () => {
    const plan = planBackfill([
      row({ id: "ok", canonical_value: 5, ref_low: 1, ref_high: 10, flag: "normal" }),
      row({ id: "ok2", canonical_value: 50, ref_low: 1, ref_high: 10, flag: "high" }),
    ]);
    expect(plan.changes).toHaveLength(0);
  });
});

describe("PHASE 4C edge cases", () => {
  it("a row with ref_low:0, ref_high:0 is left unparsed (parsing artefact)", () => {
    const plan = planBackfill([row({ id: "art", canonical_value: 1.01, ref_low: 0, ref_high: 0 })]);
    expect(plan.changes).toHaveLength(0);
    expect(plan.skipped).toBe(1);
  });

  it("a row with a non-numeric canonical_value is left untouched", () => {
    const plan = planBackfill([row({ id: "nan", canonical_value: null, ref_low: 1, ref_high: 10 })]);
    expect(plan.changes).toHaveLength(0);
    expect(plan.skipped).toBe(1);
  });

  it("running on an empty result set exits cleanly", () => {
    const plan = planBackfill([]);
    expect(plan.scanned).toBe(0);
    expect(plan.changes).toHaveLength(0);
    expect(plan.skipped).toBe(0);
  });
});
