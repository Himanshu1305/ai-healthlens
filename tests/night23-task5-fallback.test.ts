/**
 * tests/night23-task5-fallback.test.ts — NIGHT23 Task 5 (Gemini one-liner fallback).
 * The model call is injected (never hits the live API).
 */
import { describe, it, expect, vi } from "vitest";
import { generateParameterFallback, firstSentence } from "@/lib/parameters/generate-fallback";
import { getCachedFallback, setCachedFallback } from "@/lib/parameters/fallback-cache";

const ok = "Total Leukocyte Count (TLC) is a measure of white blood cells in your blood, used by labs to assess immune system activity and infection response.";

describe("Task 5 — fallback generator", () => {
  it("POSITIVE: returns the single template sentence for a known name", async () => {
    const r = await generateParameterFallback("Total Leukocyte Count (TLC)", async () => ok);
    expect(r).toBe(ok);
  });

  it("POSITIVE: collapses a multi-sentence model reply to the first sentence", async () => {
    const r = await generateParameterFallback("TLC", async () => `${ok} It is part of a CBC panel.`);
    expect(r).toBe(ok);
    expect(firstSentence("One. Two. Three.")).toBe("One.");
  });

  it("NEGATIVE: returns null if the sentence contains a banned interpretive verb", async () => {
    const r = await generateParameterFallback("X", async () => "X is a measure that indicates cancer.");
    expect(r).toBeNull();
  });

  it("NEGATIVE: returns null for empty / nonsense / over-long input", async () => {
    expect(await generateParameterFallback("", async () => ok)).toBeNull();
    expect(await generateParameterFallback("x".repeat(200), async () => ok)).toBeNull();
  });

  it("NEGATIVE: a sentence with prediction/interpretation language returns null (T2 gate)", async () => {
    expect(await generateParameterFallback("X", async () => "X is a measure that predicts future disease.")).toBeNull();
    expect(await generateParameterFallback("X", async () => "X suggests you have an infection.")).toBeNull();
  });

  it("EDGE: a 10s+ model call times out and returns null", async () => {
    vi.useFakeTimers();
    const slow = () => new Promise<string>((res) => setTimeout(() => res(ok), 12000));
    const p = generateParameterFallback("TLC", slow);
    await vi.advanceTimersByTimeAsync(10500);
    expect(await p).toBeNull();
    vi.useRealTimers();
  });

  it("EDGE: Indic-script and parenthetical names are accepted by the input gate", async () => {
    const r = await generateParameterFallback("हीमोग्लोबिन (Hb)", async () => "Haemoglobin is a measure of oxygen-carrying protein in your blood, used by labs to assess for anaemia.");
    expect(r).toContain("measure of");
  });

  it("EDGE: fallback cache is dormant-safe when the table is absent", async () => {
    const supa = { from: () => { throw new Error("relation does not exist"); } } as never;
    expect(await getCachedFallback(supa, "X")).toBeNull();
    await expect(setCachedFallback(supa, "X", "desc")).resolves.toBeUndefined();
  });

  it("cache: reads a stored, t2-passed description", async () => {
    const supa = {
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { description: ok, t2_passed: true }, error: null }) }) }),
      }),
    } as never;
    expect(await getCachedFallback(supa, "TLC")).toBe(ok);
  });
  it("EDGE: a JSON-wrapped reply is unwrapped, never shown raw", async () => {
    const r = await generateParameterFallback("BUN", async () => '{\n  "sentence": "Blood Urea Nitrogen (BUN) is a measure of urea nitrogen in your blood, used by labs to assess kidney function."\n}');
    expect(r).toBe("Blood Urea Nitrogen (BUN) is a measure of urea nitrogen in your blood, used by labs to assess kidney function.");
  });
});
