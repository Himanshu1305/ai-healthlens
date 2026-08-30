/**
 * tests/redesign-card.test.ts — PHASE 3. The parameter-card decision model. The
 * founder's point 1 + 3 as a hard rule: the one-liner (what the parameter IS)
 * renders for an IN-RANGE parameter exactly as for a flagged one. Proven at the
 * model layer here; proven VISIBLE on screen in e2e/redesign-card.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { buildResultsView, type DisplayParam } from "@/lib/results/build";
import { buildCardModel } from "@/lib/results/parameter-card";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { extraOneLinerFor } from "@/content/parameters/one-liners";
import { FOUNDER_ROWS, FOUNDER_V3_ANALYSIS, dbRow } from "./fixtures/resultsfix";

const view = buildResultsView(FOUNDER_ROWS, FOUNDER_V3_ANALYSIS);
const byName = (n: string): DisplayParam => view.params.find((p) => p.canonical === n)!;
const model = (n: string) => buildCardModel(byName(n), view.analysisByName[n]);

describe("PHASE 3 — every element present (positive)", () => {
  it("a FLAGGED parameter renders all elements", () => {
    const m = model("RBC"); // low, matched, model wrote about it
    expect(m.realFlagged).toBe(true);
    expect(m.oneLiner).toBeTruthy();
    expect(m.valueMeaning).toContain("3.53"); // AI prose present
    expect(m.direction).toBeDefined(); // flagged + matched → direction chip
    expect(m.learnUrl).toMatch(/^\/parameters\//);
  });

  it("an IN-RANGE parameter renders the SAME one-liner element (the shipped bug: MCV)", () => {
    const m = model("MCV"); // in range (98.3 in 83–101)
    expect(byName("MCV").flag).toBe("normal");
    expect(m.oneLiner).toBeTruthy();
    expect(m.oneLiner).toBe(getParameterPageByCanonical("MCV")!.inPlainWords);
    // Its "Learn about" link is present too — supplementary, not the only content.
    expect(m.learnUrl).toMatch(/^\/parameters\//);
  });

  it("the Learn link is never the ONLY explanation — the one-liner is always alongside it", () => {
    for (const p of view.params) {
      const m = buildCardModel(p, view.analysisByName[p.canonical]);
      if (m.learnUrl) expect(m.oneLiner.length).toBeGreaterThan(0);
    }
  });
});

describe("PHASE 3 — one-liner coverage (negative)", () => {
  it("NO parameter is missing its one-liner when inPlainWords content exists — checked across EVERY card", () => {
    for (const p of view.params) {
      const page = getParameterPageByCanonical(p.canonical);
      const m = buildCardModel(p, view.analysisByName[p.canonical]);
      if (page) {
        expect(m.oneLiner, `${p.canonical} should show its one-liner`).toBe(page.inPlainWords);
        expect(m.oneLiner.length).toBeGreaterThan(0);
      } else {
        // Finding 9: a page-less parameter (e.g. Absolute Eosinophil Count) now
        // gets a page-less one-liner where one is defined; only a genuinely
        // unknown parameter falls to "" (the component then shows an honest note,
        // never a blank). Either way it is never an INVENTED description.
        const fallback = extraOneLinerFor(p.canonical);
        expect(m.oneLiner).toBe(fallback ?? "");
      }
    }
  });

  it("an unparsed parameter renders honestly — no value-meaning, no invented line", () => {
    const p = buildResultsView(
      [dbRow({ parameter_id: null, raw_name: "Mystery", value: null, canonical_value: null, ref_low: null, ref_high: null, flag: "unparsed", parameters: null })],
      null,
    ).params[0];
    const m = buildCardModel(p, undefined);
    expect(m.isUnparsed).toBe(true);
    expect(m.valueMeaning).toBe("");
    expect(m.oneLiner).toBe(""); // unmatched → nothing invented
  });
});

describe("PHASE 3 — edges", () => {
  it("a parameter with no matched dictionary entry renders no one-liner and no link (not a crash)", () => {
    const p = buildResultsView(
      [dbRow({ parameter_id: null, raw_name: "Unknown Assay", value: 5, canonical_value: 5, ref_low: 1, ref_high: 10, flag: "normal", parameters: null })],
      null,
    ).params[0];
    const m = buildCardModel(p, undefined);
    expect(m.oneLiner).toBe("");
    expect(m.learnUrl).toBeNull();
    expect(m.direction).toBeUndefined();
  });
});
