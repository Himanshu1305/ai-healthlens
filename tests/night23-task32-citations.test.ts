/**
 * tests/night23-task32-citations.test.ts — NIGHT23 Task 32 (point-of-claim
 * citations). Every banded/threshold claim carries an inline source adjacent to
 * it (not only in a footer Sources section). verify:content's T3 adjacency check
 * enforces this site-wide; this locks in the audit for the named high-value pages.
 */
import { describe, it, expect } from "vitest";
import { VALUE_BANDS } from "@/content/parameters/value-bands";
import { getParameterPageByCanonical } from "@/content/parameters/data";

describe("Task 32 — point-of-claim citations", () => {
  it("POSITIVE: every VALUE_BANDS band (a numeric threshold claim) carries an inline source", () => {
    let total = 0;
    for (const key of Object.keys(VALUE_BANDS)) {
      for (const set of VALUE_BANDS[key]) {
        for (const b of set.bands) {
          total++;
          expect(b.source?.body?.trim(), `${key}:${b.label}`).toBeTruthy();
        }
      }
    }
    expect(total).toBeGreaterThanOrEqual(40);
  });

  it("POSITIVE: eGFR (KDIGO), cholesterol ratio (LAI/AHA) and Haemoglobin (WHO) cite inline", () => {
    for (const c of ["eGFR", "TC/HDL Ratio", "Hemoglobin"]) {
      const p = getParameterPageByCanonical(c)!;
      expect(/\[[^\]]+\]/.test(p.purpose ?? ""), c).toBe(true); // inline [Body, year] marker
    }
  });

  it("EDGE: eGFR bands specifically name KDIGO at the point of the band table", () => {
    const bands = (VALUE_BANDS["eGFR"] ?? []).flatMap((s) => s.bands);
    expect(bands.length).toBeGreaterThan(0);
    expect(bands.every((b) => /KDIGO/i.test(b.source?.body ?? ""))).toBe(true);
  });
});
