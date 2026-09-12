/**
 * tests/night1-task7-insulin.test.ts — NIGHT1B Task 7 (HOMA IR / insulin cluster).
 * Fasting Insulin + HOMA-IR already existed; %B + %S were added in Task 6. This
 * asserts the four link as a cluster (both directions) and that every page carries
 * the HOMA2 validity range + exogenous-insulin caveat.
 */
import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";

const CLUSTER = ["Fasting Insulin", "HOMA-IR", "Beta Cell Function (%B)", "Insulin Sensitivity (%S)"];
const HOMA2_PAGES = ["HOMA-IR", "Beta Cell Function (%B)", "Insulin Sensitivity (%S)"];

function related(canonical: string): string[] {
  return getParameterPageByCanonical(canonical)?.relatedParameterCanonicals ?? [];
}

describe("Task 7 — HOMA IR / insulin cluster", () => {
  it("POSITIVE: the four cluster members all resolve to pages", () => {
    for (const c of CLUSTER) expect(getParameterPageByCanonical(c), c).toBeTruthy();
  });

  it("POSITIVE: cluster links resolve in BOTH directions", () => {
    // every member lists every other member among its related parameters
    for (const a of CLUSTER) {
      const rel = related(a);
      for (const b of CLUSTER) {
        if (a === b) continue;
        expect(rel, `${a} → ${b}`).toContain(b);
      }
    }
  });

  it("NEGATIVE: an insulin value outside the validated range does not silently produce a HOMA-IR interpretation", () => {
    // There is no code path that computes a HOMA-IR verdict from a raw insulin; the
    // page instead states the validated range, so a reader is never given a false
    // index. Assert the guardrail text is present on the HOMA2-derived pages.
    for (const c of HOMA2_PAGES) {
      const p = getParameterPageByCanonical(c)!;
      const text = `${p.purpose ?? ""} ${p.whatItIs}`;
      expect(text, c).toContain("2.9–57.6");
      expect(text, c).toContain("54.1–450.5");
      expect(text.toLowerCase(), c).toContain("injected insulin");
    }
  });

  it("EDGE: the validity bounds are stated exactly (µU/mL insulin, mg/dL glucose)", () => {
    const p = getParameterPageByCanonical("HOMA-IR")!;
    expect(p.purpose).toMatch(/2\.9–57\.6 µU\/mL/);
    expect(p.purpose).toMatch(/54\.1–450\.5 mg\/dL/);
  });
});
