/**
 * tests/extraction2-cost.test.ts — EXTRACTION2 Phase 6. Token logging is emitted
 * (cost is observable in wrangler tail), and total failure never leaves a report
 * stuck (X8 — verified end-to-end in Phase 3; here at the client boundary).
 */
import { describe, it, expect, vi } from "vitest";
import { structuredExtract, type StructuredInvoke } from "@/lib/pipeline/structured-extract";
import { estimateCost } from "@/lib/ai/index";

const okInvoke = (rows: unknown[], tokensIn = 7810, tokensOut = 24990): StructuredInvoke =>
  async () => ({ text: JSON.stringify({ parameters: rows }), tokensIn, tokensOut });

describe("Phase 6 — cost + performance", () => {
  it("positive: token counts are logged with the [extract2] prefix", async () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    await structuredExtract("Haemoglobin 13.2 g/dL 13.0 - 17.0", okInvoke([]));
    const logged = spy.mock.calls.map((c) => String(c[0]));
    spy.mockRestore();
    expect(logged.some((l) => /\[extract2\].*tokensIn=\d+ tokensOut=\d+/.test(l))).toBe(true);
  });

  it("the flash cost model is in US$ at the standard per-million list price", () => {
    // Measured dense 273-param report: 7810 in, 24990 out.
    // 7810 x $1.50/M + 24990 x $7.50/M = $0.0117 + $0.1874 = ~$0.199.
    expect(estimateCost("gemini-flash", 7810, 24990)).toBeCloseTo(0.199, 3);
    // A typical report (6269 in / 2768 out) costs about 3 US cents.
    expect(estimateCost("gemini-flash", 6269, 2768)).toBeCloseTo(0.0302, 3);
    expect(estimateCost("gemini-flash", 6269, 2768)).toBeLessThan(0.05);
  });

  it("negative: a total Layer-1 failure returns null (→ regex fallback → never stuck, X8)", async () => {
    const throwing: StructuredInvoke = async () => { throw new Error("504 deadline exceeded"); };
    expect(await structuredExtract("doc", throwing)).toBeNull();
  });

  it("edge: a near-empty document returns [] (no model call, no cost)", async () => {
    expect(await structuredExtract("   ", okInvoke([{}]))).toEqual([]);
  });

  it("edge: an 80-parameter response is returned in full", async () => {
    const many = Array.from({ length: 80 }, (_, i) => ({
      name: `P${i}`, sourceText: `P${i} ${i} 0-100`, resultType: "numeric", value: i,
      valueText: null, valueOperator: "none", unit: "u", refLow: 0, refHigh: 100, refText: "0-100", confidence: "high",
    }));
    const rows = await structuredExtract("big", okInvoke(many));
    expect(rows).toHaveLength(80);
  });
});
