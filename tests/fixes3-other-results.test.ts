import { describe, it, expect } from "vitest";
import { buildCardModel } from "@/lib/results/parameter-card";
import type { DisplayParam } from "@/lib/results/build";
import { extraOneLinerFor } from "@/content/parameters/one-liners";
import { getParameterPageByCanonical } from "@/content/parameters/data";

/**
 * Finding 9 — every parameter under "Other results" (and everywhere) must show an
 * explanation. The founder's Absolute Monocyte/Eosinophil/Basophil counts had no
 * content page, so the card showed no one-liner. They now get a page-less
 * one-liner; and no parameter with resolvable content renders blank.
 */
function dp(canonical: string, flag = "normal"): DisplayParam {
  return {
    canonical,
    value: 500,
    unit: "/cumm",
    refLow: 200,
    refHigh: 1000,
    flag,
    rawName: canonical,
    refSource: "printed_range",
    matched: true,
    hasRange: true,
    unparsedReason: null,
    refText: null,
  };
}

// The founder's 20 CBC params, as they appear on the results card (display_name).
const FOUNDER_PARAMS = [
  "Hemoglobin", "Hematocrit (PCV)", "RBC", "MCV", "MCH", "MCHC", "RDW", "WBC",
  "Neutrophils", "Lymphocytes", "Monocytes", "Eosinophils", "Basophils",
  "Absolute Neutrophil Count", "Absolute Lymphocyte Count",
  "Absolute Monocyte Count", "Absolute Eosinophil Count", "Absolute Basophil Count",
  "Platelet Count", "MPV",
];

describe("fixes3 other results — page-less one-liners", () => {
  it("positive: the three absolute counts now get a one-liner", () => {
    for (const name of [
      "Absolute Monocyte Count",
      "Absolute Eosinophil Count",
      "Absolute Basophil Count",
    ]) {
      expect(getParameterPageByCanonical(name)).toBeNull(); // genuinely page-less
      const line = extraOneLinerFor(name);
      expect(line).toBeTruthy();
      expect(buildCardModel(dp(name), undefined).oneLiner).toBe(line);
    }
  });

  it("negative — critical: NO founder param renders without a one-liner", () => {
    for (const name of FOUNDER_PARAMS) {
      const one = buildCardModel(dp(name), undefined).oneLiner;
      expect(one, `blank one-liner for ${name}`).not.toBe("");
    }
  });

  it("edge: a spelling variant resolves to its page (RDW-CV → RDW)", () => {
    expect(getParameterPageByCanonical("RDW-CV")?.canonical).toBe("RDW");
    expect(buildCardModel(dp("RDW-CV"), undefined).oneLiner).not.toBe("");
  });

  it("edge: a genuinely unknown parameter has no fallback (card shows honest note)", () => {
    expect(extraOneLinerFor("Zorblax Assay")).toBeNull();
    expect(getParameterPageByCanonical("Zorblax Assay")).toBeNull();
    // The model returns "" → the component renders the honest note, not a blank.
    expect(buildCardModel(dp("Zorblax Assay"), undefined).oneLiner).toBe("");
  });

  it("edge: a page-less one-liner never fabricates a Learn link", () => {
    const m = buildCardModel(dp("Absolute Monocyte Count"), undefined);
    expect(m.oneLiner).toBeTruthy();
    expect(m.learnUrl).toBeNull();
  });

  it("one-liners hold to the plain-language shape (no digits, no parens, ≤20 words)", () => {
    for (const name of [
      "Absolute Monocyte Count",
      "Absolute Eosinophil Count",
      "Absolute Basophil Count",
    ]) {
      const line = extraOneLinerFor(name)!;
      expect(/\d/.test(line)).toBe(false);
      expect(/[()]/.test(line)).toBe(false);
      expect(line.trim().split(/\s+/).length).toBeLessThanOrEqual(20);
    }
  });
});
