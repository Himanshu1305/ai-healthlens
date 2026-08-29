/**
 * tests/resultsfix-inrange.test.ts — PHASE 3. In-range (normal) parameters must
 * render their stored explanation like flagged ones. The founder's Platelet Count
 * (flagContext "normal") carries whatItMeasures / inPlainWords / whatYourValueMeans
 * but the card previously hid it because the read was gated on the flag. The pure
 * `cardExplanation` helper (used by the page) is tested here; the visible render is
 * asserted in resultsfix-inrange.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { buildResultsView, cardExplanation } from "@/lib/results/build";
import { FOUNDER_V3_ANALYSIS, FOUNDER_ROWS, dbRow } from "./fixtures/resultsfix";

const view = buildResultsView(FOUNDER_ROWS, FOUNDER_V3_ANALYSIS);
const byName = (name: string) => view.params.find((p) => p.canonical === name)!;

describe("PHASE 3 positive — in-range parameters render their explanation", () => {
  it("Platelet Count (normal) renders its stored explanation text", () => {
    const p = byName("Platelet Count");
    expect(p.flag).toBe("normal");
    const line = cardExplanation(p, view.analysisByName["Platelet Count"]);
    expect(line).not.toBe("");
    // Its whatYourValueMeans / whatItMeasures content is surfaced.
    expect(line).toMatch(/1\.51|clotting|within the lab standard range/i);
  });

  it("every analysed parameter, regardless of flag, surfaces its explanation", () => {
    for (const name of ["Hemoglobin", "RBC", "Platelet Count"]) {
      const p = byName(name);
      const line = cardExplanation(p, view.analysisByName[name]);
      expect(line, `explanation for ${name} (flag=${p.flag})`).not.toBe("");
    }
  });
});

describe("PHASE 3 negative — normal explanation is not hidden, but bad rows stay quiet", () => {
  it("a normal matched parameter with content is NOT collapsed to empty", () => {
    const p = byName("Platelet Count");
    expect(cardExplanation(p, view.analysisByName["Platelet Count"]).length).toBeGreaterThan(0);
  });

  it("an UNPARSED row never shows a stored explanation (chip already says 'couldn't read')", () => {
    const p = { matched: true, flag: "unparsed" as const };
    expect(cardExplanation(p, view.analysisByName["Platelet Count"])).toBe("");
  });

  it("an UNMATCHED row (no dictionary) shows no explanation", () => {
    const p = { matched: false, flag: "normal" as const };
    expect(cardExplanation(p, view.analysisByName["Platelet Count"])).toBe("");
  });

  it("a normal matched parameter with NO analysis prose yields an empty (hidden) line — no fabricated text", () => {
    const v = buildResultsView([dbRow({ raw_name: "MCV", flag: "normal" })], null);
    const p = v.params[0];
    expect(cardExplanation(p, v.analysisByName["MCV"])).toBe("");
  });
});
