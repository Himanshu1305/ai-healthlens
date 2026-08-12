import { describe, it, expect } from "vitest";
import { computeFlag } from "@/lib/pipeline/flagging";

describe("computeFlag — positive", () => {
  it("flags below range", () => {
    expect(computeFlag(5, 10, 20)).toBe("low");
  });
  it("flags above range", () => {
    expect(computeFlag(25, 10, 20)).toBe("high");
  });
  it("flags inside range as normal", () => {
    expect(computeFlag(15, 10, 20)).toBe("normal");
  });
  it("borderline at exactly 5% below the low bound", () => {
    // 5% of 100 = 5; value exactly 5 below refLow → borderline (inclusive)
    expect(computeFlag(95, 100, 200)).toBe("borderline_low");
  });
  it("borderline at exactly 5% inside the low bound", () => {
    expect(computeFlag(105, 100, 200)).toBe("borderline_low");
  });
  it("borderline at exactly 5% above the high bound", () => {
    expect(computeFlag(210, 100, 200)).toBe("borderline_high");
  });
  it("critical beats high", () => {
    expect(computeFlag(30, 10, 20, undefined, 25)).toBe("critical_high");
  });
  it("critical beats low", () => {
    expect(computeFlag(2, 10, 20, 5, undefined)).toBe("critical_low");
  });
});

describe("computeFlag — negative", () => {
  it("a comfortably normal value never flags", () => {
    expect(computeFlag(15, 10, 20)).toBe("normal");
    expect(computeFlag(150, 100, 200)).toBe("normal");
  });
  it("does not report critical without critical bounds", () => {
    expect(computeFlag(1000, 10, 20)).toBe("high");
  });
});

describe("computeFlag — edge", () => {
  it("value equal to the low bound → borderline_low", () => {
    expect(computeFlag(10, 10, 20)).toBe("borderline_low");
  });
  it("value equal to the high bound → borderline_high", () => {
    expect(computeFlag(20, 10, 20)).toBe("borderline_high");
  });
  it("missing critical bounds classifies normally", () => {
    expect(computeFlag(25, 10, 20)).toBe("high");
    expect(computeFlag(5, 10, 20)).toBe("low");
  });
  it("malformed range (refLow > refHigh) → unparsed, never false normal", () => {
    expect(computeFlag(15, 20, 10)).toBe("unparsed");
  });
  it("non-finite inputs → unparsed", () => {
    expect(computeFlag(Number.NaN, 10, 20)).toBe("unparsed");
    expect(computeFlag(15, Number.NaN, 20)).toBe("unparsed");
    expect(computeFlag(15, 10, Number.NaN)).toBe("unparsed");
    expect(computeFlag(Infinity, 10, 20)).toBe("unparsed");
  });
  it("critical still wins even at an exact boundary", () => {
    expect(computeFlag(25, 10, 20, undefined, 25)).toBe("critical_high");
    expect(computeFlag(5, 10, 20, 5, undefined)).toBe("critical_low");
  });
});
