import { describe, it, expect } from "vitest";
import {
  valueLineModel,
  computeMarkerPercent,
  bandGeometry,
  rangeShape,
  markerBeyond,
  MARKER_MIN_PCT,
  MARKER_MAX_PCT,
} from "@/lib/results/value-line";

/**
 * Finding 8 — "the band is not clearly visible; the dot is before the line in
 * some places, after in others." The geometry must make below/inside/above
 * unambiguous relative to the band edges (the goalposts), so a marker outside
 * the band reads as deliberate, not broken. The band contrast itself is asserted
 * visually in Playwright; here we lock the position logic.
 */
describe("fixes3 value line — marker vs band", () => {
  const lo = 12;
  const hi = 15;

  it("positive: an in-range value lands strictly INSIDE the band edges", () => {
    const band = bandGeometry("full");
    const p = computeMarkerPercent(13.5, lo, hi);
    expect(p).toBeGreaterThan(band.startPct);
    expect(p).toBeLessThan(band.endPct);
    expect(markerBeyond(13.5, lo, hi)).toBeNull();
  });

  it("positive: a below-range value lands LEFT of the band's start edge", () => {
    const band = bandGeometry("full");
    const p = computeMarkerPercent(9, lo, hi);
    expect(p).toBeLessThan(band.startPct);
    expect(markerBeyond(9, lo, hi)).toBe("left");
  });

  it("positive: an above-range value lands RIGHT of the band's end edge", () => {
    const band = bandGeometry("full");
    const p = computeMarkerPercent(18, lo, hi);
    expect(p).toBeGreaterThan(band.endPct);
    expect(markerBeyond(18, lo, hi)).toBe("right");
  });

  it("positive: the band has real width (it is a range, not a hairline)", () => {
    const band = bandGeometry("full");
    expect(band.endPct - band.startPct).toBeGreaterThan(20);
  });

  it("negative: no-range input renders the honest no-range state, not a band", () => {
    const m = valueLineModel({ value: 5, unit: "x", refLow: null, refHigh: null, flag: "unparsed" });
    expect(m.hasRange).toBe(false);
    expect(rangeShape(null, null)).toBe("none");
    const m2 = valueLineModel({ value: 5, unit: "x", refLow: 0, refHigh: 0, flag: "unparsed" });
    expect(m2.hasRange).toBe(false); // 0/0 parsing artefact is not a range
  });

  it("edge: a value 10× the upper bound clamps to the visible edge (no overflow)", () => {
    const p = computeMarkerPercent(150, lo, hi);
    expect(p).toBe(MARKER_MAX_PCT);
    expect(p).toBeLessThanOrEqual(100);
  });

  it("edge: a value far below clamps to the visible left edge", () => {
    const p = computeMarkerPercent(-50, lo, hi);
    expect(p).toBe(MARKER_MIN_PCT);
    expect(p).toBeGreaterThanOrEqual(0);
  });

  it("edge: a one-sided (upper-only) range still renders a band and legible marker", () => {
    const band = bandGeometry("one_sided_high");
    expect(band.endPct - band.startPct).toBeGreaterThan(20);
    // MPV 13.1 with upper bound 11 → above → right of the band end.
    const p = computeMarkerPercent(13.1, null, 11);
    expect(p).toBeGreaterThan(band.endPct - 1);
    expect(markerBeyond(13.1, null, 11)).toBe("right");
  });
});
