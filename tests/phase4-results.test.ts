import { describe, it, expect } from "vitest";
import {
  computeSummary,
  orderParameters,
  statusTone,
  allWithinRange,
  shouldLeadWithUrgent,
  flagPriority,
  type ParamLike,
} from "@/lib/results/summary";
import { MOCK_REPORT_PARAMETERS, MOCK_SUMMARY } from "@/fixtures/mock-report";

const mock = MOCK_REPORT_PARAMETERS as readonly ParamLike[];

describe("computeSummary — positive", () => {
  it("matches the mock summary counts (11/14, 2 slightly, 1 low, 0 critical)", () => {
    const s = computeSummary(mock);
    expect(s.total).toBe(MOCK_SUMMARY.total);
    expect(s.normal).toBe(MOCK_SUMMARY.normal);
    expect(s.slightlyOutside).toBe(MOCK_SUMMARY.slightlyOutside);
    expect(s.low).toBe(MOCK_SUMMARY.low);
    expect(s.critical).toBe(MOCK_SUMMARY.critical);
    expect(s.high).toBe(0);
  });
});

describe("orderParameters", () => {
  it("puts slightly-outside before normal", () => {
    const ordered = orderParameters(mock);
    const firstNormal = ordered.findIndex((p) => p.flag === "normal");
    const firstBorderline = ordered.findIndex((p) => p.flag.startsWith("borderline"));
    expect(firstBorderline).toBeGreaterThanOrEqual(0);
    expect(firstBorderline).toBeLessThan(firstNormal);
  });
  it("puts critical first of all", () => {
    const withCrit = [
      { canonical: "X", value: 1, unit: "", refLow: 0, refHigh: 2, flag: "normal" },
      { canonical: "Y", value: 9, unit: "", refLow: 0, refHigh: 2, flag: "critical_high" },
    ];
    expect(orderParameters(withCrit)[0].flag).toBe("critical_high");
  });
  it("priority order is critical < borderline < low/high < normal < unparsed", () => {
    expect(flagPriority("critical_low")).toBeLessThan(flagPriority("borderline_low"));
    expect(flagPriority("borderline_low")).toBeLessThan(flagPriority("low"));
    expect(flagPriority("low")).toBeLessThan(flagPriority("normal"));
    expect(flagPriority("normal")).toBeLessThan(flagPriority("unparsed"));
  });
});

describe("statusTone", () => {
  it("maps flags to tones; red (critical) only for critical flags", () => {
    expect(statusTone("normal")).toBe("good");
    expect(statusTone("borderline_high")).toBe("warn");
    expect(statusTone("low")).toBe("warn");
    expect(statusTone("high")).toBe("warn");
    expect(statusTone("critical_low")).toBe("critical");
    expect(statusTone("critical_high")).toBe("critical");
    expect(statusTone("unparsed")).toBe("muted");
  });
  it("the mock data produces NO critical tone (no red)", () => {
    expect(mock.every((p) => statusTone(p.flag) !== "critical")).toBe(true);
  });
});

describe("summary framing edge cases", () => {
  it("all-normal → allWithinRange true", () => {
    const s = computeSummary([
      { canonical: "A", value: 1, unit: "", refLow: 0, refHigh: 2, flag: "normal" },
      { canonical: "B", value: 1, unit: "", refLow: 0, refHigh: 2, flag: "normal" },
    ]);
    expect(allWithinRange(s)).toBe(true);
    expect(shouldLeadWithUrgent(s)).toBe(false);
  });
  it("a critical flag leads with urgent", () => {
    const s = computeSummary([
      { canonical: "A", value: 9, unit: "", refLow: 0, refHigh: 2, flag: "critical_high" },
    ]);
    expect(shouldLeadWithUrgent(s)).toBe(true);
  });
  it("urgentCare=true leads with urgent even with no critical flags", () => {
    const s = computeSummary(mock);
    expect(shouldLeadWithUrgent(s, true)).toBe(true);
  });
  it("empty results → total 0, not within-range", () => {
    const s = computeSummary([]);
    expect(s.total).toBe(0);
    expect(allWithinRange(s)).toBe(false);
  });
});
