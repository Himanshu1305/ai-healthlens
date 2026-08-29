/**
 * tests/redesign-valueline.test.ts — PHASE 1. The number-line geometry + display
 * model (pure). The component's on-screen visibility is covered by
 * e2e/redesign-valueline.spec.ts; here we prove the maths and the safety rules.
 */
import { describe, it, expect } from "vitest";
import {
  valueLineModel,
  computeMarkerPercent,
  rangeShape,
  bandGeometry,
  defaultStatusLabel,
  BAND_START_PCT,
  BAND_END_PCT,
  MARKER_MIN_PCT,
  MARKER_MAX_PCT,
} from "@/lib/results/value-line";

describe("PHASE 1 — ValueLine geometry (positive)", () => {
  it("a value inside the range renders the marker within the band", () => {
    const pct = computeMarkerPercent(13.5, 12, 15); // mid-range
    expect(pct).toBeGreaterThanOrEqual(BAND_START_PCT);
    expect(pct).toBeLessThanOrEqual(BAND_END_PCT);
  });

  it("a value below the range renders the marker left of the band", () => {
    const pct = computeMarkerPercent(11.4, 12, 15); // the founder's Hemoglobin
    expect(pct).toBeLessThan(BAND_START_PCT);
  });

  it("a value above the range renders the marker right of the band", () => {
    const pct = computeMarkerPercent(6.4, 1, 6); // Eosinophils high
    expect(pct).toBeGreaterThan(BAND_END_PCT);
  });

  it("the unit renders in the value display, exactly as passed", () => {
    const m = valueLineModel({ value: 3.53, unit: "million/µL", refLow: 3.8, refHigh: 4.8, flag: "low" });
    expect(m.valueDisplay).toBe("3.53 million/µL");
  });

  it("the status label text renders for a flag", () => {
    expect(defaultStatusLabel("low")).toMatch(/below/i);
    expect(defaultStatusLabel("normal")).toMatch(/within range/i);
    expect(defaultStatusLabel("critical_high")).toMatch(/urgent/i);
  });
});

describe("PHASE 1 — ValueLine safety (negative)", () => {
  it("never computes or overrides the flag — it displays exactly what it is given, even a 'wrong' one", () => {
    // A value that is numerically in-range but handed a critical flag: the model
    // must still report `critical` (the frozen flag wins; the line never decides).
    const m = valueLineModel({ value: 13, unit: "g/dL", refLow: 12, refHigh: 15, flag: "critical_high" });
    expect(m.flag).toBe("critical_high");
    expect(m.tone).toBe("critical");
    expect(m.isCritical).toBe(true);
  });

  it("red (critical tone) is NOT used for a non-critical flag", () => {
    for (const flag of ["normal", "low", "high", "borderline_low", "borderline_high", "unparsed"]) {
      const m = valueLineModel({ value: 5, unit: "x", refLow: 1, refHigh: 10, flag });
      expect(m.tone).not.toBe("critical");
      expect(m.isCritical).toBe(false);
    }
    // borderline / out-of-range use the warning treatment, not red.
    expect(valueLineModel({ value: 0.9, unit: "x", refLow: 1, refHigh: 10, flag: "borderline_low" }).tone).toBe("warn");
    expect(valueLineModel({ value: 11, unit: "x", refLow: 1, refHigh: 10, flag: "high" }).tone).toBe("warn");
  });

  it("the value is never rounded or reformatted", () => {
    expect(valueLineModel({ value: 1.51, unit: "Lakhs/cumm", refLow: 1.5, refHigh: 4, flag: "normal" }).valueDisplay).toBe(
      "1.51 Lakhs/cumm",
    );
    expect(valueLineModel({ value: 98.3, unit: "fL", refLow: 83, refHigh: 101, flag: "normal" }).valueDisplay).toBe(
      "98.3 fL",
    );
  });
});

describe("PHASE 1 — ValueLine edges", () => {
  it("both bounds null renders the honest no-range state, not a zero-width line", () => {
    const m = valueLineModel({ value: 0.9, unit: "mg/dL", refLow: null, refHigh: null, flag: "unparsed" });
    expect(m.shape).toBe("none");
    expect(m.hasRange).toBe(false);
  });

  it("the 0/0 parsing artefact is treated as no range", () => {
    expect(rangeShape(0, 0)).toBe("none");
  });

  it("a value far outside the range (10× the upper bound) clamps without breaking layout", () => {
    const pct = computeMarkerPercent(1000, 1, 100);
    expect(pct).toBeLessThanOrEqual(MARKER_MAX_PCT);
    expect(pct).toBeGreaterThanOrEqual(MARKER_MIN_PCT);
  });

  it("a value far below the range clamps to the visible left edge", () => {
    const pct = computeMarkerPercent(-500, 1, 100);
    expect(pct).toBeGreaterThanOrEqual(MARKER_MIN_PCT);
    expect(pct).toBeLessThanOrEqual(BAND_START_PCT);
  });

  it("a one-sided range renders correctly (only a high bound)", () => {
    expect(rangeShape(null, 100)).toBe("one_sided_high");
    const g = bandGeometry("one_sided_high");
    expect(g.endPct).toBe(BAND_END_PCT);
    const inside = computeMarkerPercent(50, null, 100);
    expect(inside).toBeGreaterThanOrEqual(MARKER_MIN_PCT);
    expect(inside).toBeLessThanOrEqual(BAND_END_PCT);
    const above = computeMarkerPercent(150, null, 100);
    expect(above).toBeGreaterThan(BAND_END_PCT);
  });

  it("a one-sided range renders correctly (only a low bound)", () => {
    expect(rangeShape(40, null)).toBe("one_sided_low");
    const g = bandGeometry("one_sided_low");
    expect(g.endPct).toBe(MARKER_MAX_PCT);
    expect(computeMarkerPercent(60, 40, null)).toBeGreaterThanOrEqual(BAND_START_PCT);
  });

  it("a value exactly equal to a bound renders as in-range per the inclusive boundary rule", () => {
    // Equal to low bound → at the band's left edge (inside).
    expect(computeMarkerPercent(12, 12, 15)).toBeCloseTo(BAND_START_PCT, 5);
    // Equal to high bound → at the band's right edge (inside).
    expect(computeMarkerPercent(15, 12, 15)).toBeCloseTo(BAND_END_PCT, 5);
  });
});
