/**
 * tests/night23-task6-tier.test.ts — NIGHT23 Task 6 (three-tier fallback display).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { fallbackTier, tier3Message } from "@/lib/parameters/fallback-tier";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("Task 6 — three-tier fallback", () => {
  it("POSITIVE: Tier 1 when a content-page one-liner exists", () => {
    const t = fallbackTier({ parameterName: "Hemoglobin", oneLiner: "Oxygen-carrying protein.", fallbackDescription: "x" });
    expect(t.tier).toBe(1);
    expect(t.text).toBe("Oxygen-carrying protein.");
  });

  it("POSITIVE: Tier 2 when no page but a fallback description is available", () => {
    const t = fallbackTier({ parameterName: "Novel Marker", oneLiner: "", fallbackDescription: "Novel Marker is a measure of X, used by labs to assess Y." });
    expect(t.tier).toBe(2);
    expect(t.text).toContain("measure of");
  });

  it("POSITIVE: Tier 3 rewritten message when no page and no fallback", () => {
    const t = fallbackTier({ parameterName: "Mystery Test", oneLiner: "", fallbackDescription: null });
    expect(t.tier).toBe(3);
    expect(t.text).toContain("we don't recognise this test in our library yet");
    expect(t.text).toContain("ask your doctor");
  });

  it("NEGATIVE: the Tier-3 message never references a value and is T2-clean", () => {
    const msg = tier3Message("GGT");
    expect(msg).not.toMatch(/\d/); // no number/value
    expect(diagnosticInferenceViolations(msg)).toEqual([]);
    expect(predictionViolations(msg)).toEqual([]);
  });

  it("EDGE: whitespace-only oneLiner/fallback falls through correctly", () => {
    expect(fallbackTier({ parameterName: "X", oneLiner: "   ", fallbackDescription: "  " }).tier).toBe(3);
    expect(fallbackTier({ parameterName: "X", oneLiner: "  ", fallbackDescription: "desc here" }).tier).toBe(2);
  });

  it("the card renders the client fallback island for a no-page parameter; route exists", () => {
    const card = readFileSync(join(root, "components/ParameterCard.tsx"), "utf8");
    expect(card).toMatch(/FallbackOneLiner canonical=\{p\.canonical\}/);
    expect(card).toMatch(/data-tier=\{1\}/); // Tier 1 server-rendered
    const island = readFileSync(join(root, "components/FallbackOneLiner.tsx"), "utf8");
    expect(island).toMatch(/\/api\/parameters\/fallback\?name=/);
    // value + range render server-side independently, so the island never blocks them
    expect(card).toMatch(/<ValueLine/);
  });
});
