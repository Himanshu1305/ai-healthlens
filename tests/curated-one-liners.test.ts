import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";

const generate = vi.hoisted(() => vi.fn(async () => "model sentence"));
vi.mock("@/lib/parameters/generate-fallback", () => ({ generateParameterFallback: generate }));

import { CURATED_ONE_LINERS, curatedOneLinerFor } from "@/content/parameters/curated-one-liners";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
import { BANNED_DRUG_NAMES } from "@/lib/content/citations";
import { buildCardModel } from "@/lib/results/parameter-card";
import type { DisplayParam } from "@/lib/results/build";
import { GET } from "@/app/api/parameters/fallback/route";

const NAMES = readFileSync("prompts/data/tests-without-guide-pages.txt", "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter(Boolean);
const ENTRIES = Object.entries(CURATED_ONE_LINERS);

const param = (canonical: string): DisplayParam =>
  ({
    canonical, value: 1, unit: "mg/dL", refLow: 0, refHigh: 2, refText: null,
    flag: "normal", matched: true, hasRange: true, isQualitative: false,
  }) as unknown as DisplayParam;

describe("curated one-liners — coverage", () => {
  it("has exactly one entry per listed test, and no extras", () => {
    expect(Object.keys(CURATED_ONE_LINERS).sort()).toEqual([...NAMES].sort());
    expect(new Set(NAMES).size).toBe(NAMES.length);
  });

  it("cites a source URL above every entry", () => {
    const lines = readFileSync("content/parameters/curated-one-liners.ts", "utf8").split(/\r?\n/);
    const keys = lines.flatMap((l, i) => (/^ {2}".*":$/.test(l) ? [i] : []));
    expect(keys.length).toBe(NAMES.length);
    for (const i of keys) expect(lines[i - 1]).toMatch(/^ {2}\/\/ https:\/\/\S+$/);
  });
});

describe("curated one-liners — T2 and plain copy", () => {
  it("passes the inference and prediction checkers", () => {
    for (const [name, text] of ENTRIES) {
      expect(diagnosticInferenceViolations(text), name).toEqual([]);
      expect(predictionViolations(text), name).toEqual([]);
    }
  });

  it("is one sentence of at most 30 words that starts with the test name", () => {
    for (const [name, text] of ENTRIES) {
      expect(text.startsWith(`${name} `), name).toBe(true);
      expect(text.trim().split(/\s+/).length, name).toBeLessThanOrEqual(30);
      expect(text.endsWith("."), name).toBe(true);
      expect(text.slice(name.length, -1), name).not.toMatch(/[.!?](\s|$)/);
    }
  });

  it("has no numbers, no 'you', no diagnosis words and no other medicine names", () => {
    for (const [name, text] of ENTRIES) {
      const body = text.slice(name.length);
      // Digits inside names (B12, HIV-1) are fine; standalone numbers are not.
      expect(body, name).not.toMatch(/(?<![A-Za-z0-9-])\d+(?![A-Za-z0-9-])/);
      expect(body, name).not.toMatch(/\b(you|your|diagnos\w*)\b/i);
      for (const drug of BANNED_DRUG_NAMES) {
        if (name.toLowerCase().includes(drug.toLowerCase())) continue;
        expect(body.toLowerCase().includes(drug.toLowerCase()), `${name}: ${drug}`).toBe(false);
      }
    }
  });
});

describe("curated one-liners — Tier 1.5 wiring", () => {
  it("looks up by exact name only", () => {
    expect(curatedOneLinerFor("pCO2")).toBe(CURATED_ONE_LINERS["pCO2"]);
    expect(curatedOneLinerFor("constructor")).toBeNull();
    expect(curatedOneLinerFor("Not A Test")).toBeNull();
    expect(curatedOneLinerFor(null)).toBeNull();
  });

  it("a guide-page one-liner still wins", () => {
    const m = buildCardModel(param("Hemoglobin"), undefined);
    expect(m.isCurated).toBe(false);
    expect(m.oneLiner).not.toBe("");
  });

  it("the card picks the curated sentence over a Gemini fallback", () => {
    const m = buildCardModel(param("Blood pH"), undefined);
    expect(m.isCurated).toBe(true);
    expect(m.oneLiner).toBe(CURATED_ONE_LINERS["Blood pH"]);
    // The card renders FallbackOneLiner (the Gemini path) only when oneLiner is
    // empty. vitest here does not compile TSX, so the branch is pinned in source.
    const card = readFileSync("components/ParameterCard.tsx", "utf8");
    expect(card).toMatch(/\{m\.oneLiner \? \([\s\S]*?\) : \(\s*<FallbackOneLiner/);
    expect(card).toContain('data-source={m.isCurated ? "curated" : "page"}');
  });

  it("the fallback API returns it without a model call", async () => {
    const res = await GET(new Request("http://x/api/parameters/fallback?name=Base%20Excess"));
    expect(await res.json()).toEqual({ description: CURATED_ONE_LINERS["Base Excess"] });
    expect(generate).not.toHaveBeenCalled();
  });

  it("the results page does not query the cache for curated tests", () => {
    const page = readFileSync("app/(app)/results/[id]/page.tsx", "utf8");
    expect(page).toContain("!curatedOneLinerFor(c)");
  });
});
