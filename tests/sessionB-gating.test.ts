/**
 * tests/sessionB-gating.test.ts — Session B, Phase 3 (pure parts).
 *
 * The gating line: the user's own data (values/units/ranges/flags/trend arrows)
 * is always free; interpretation (trend summary, comparison questions) is gated.
 * Rendering assertions (unlock panel present, gated text absent from the DOM,
 * critical message never wrapped) are in e2e/sessionB-gating.spec.ts — vitest
 * (node, jsx=preserve) cannot render .tsx components.
 */
import { describe, it, expect } from "vitest";
import enMessages from "@/locales/en.json";
import { entitlementsFor } from "@/lib/entitlements";
import {
  generateReportQuestions,
  generateComparisonQuestions,
  type EngineParam,
} from "@/lib/questions/generate";

const CUR: EngineParam[] = [
  { canonical: "LDL Cholesterol", value: 148, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 130 },
  { canonical: "Hemoglobin", value: 14, unit: "g/dL", flag: "normal", refLow: 13, refHigh: 17 },
];
const PRIOR = [
  {
    label: "my last report",
    params: [
      { canonical: "LDL Cholesterol", value: 130, unit: "mg/dL" },
      { canonical: "Hemoglobin", value: 14, unit: "g/dL" }, // unchanged → no question
    ],
  },
];

describe("gating entitlements", () => {
  it("free locks the interpretation features; pro/admin unlock them", () => {
    const free = entitlementsFor("free");
    expect(free.trendInsights).toBe(false);
    expect(free.comparisonQuestions).toBe(false);
    for (const p of ["pro", "unlimited", "admin"] as const) {
      const e = entitlementsFor(p);
      expect(e.trendInsights).toBe(true);
      expect(e.comparisonQuestions).toBe(true);
    }
  });

  it("an admin behaves identically to pro for gated sections", () => {
    expect(entitlementsFor("admin")).toEqual(entitlementsFor("pro"));
  });
});

describe("questions: single-report (free) vs comparison-derived (gated)", () => {
  it("comparison questions name changed tests WITHOUT reading values back (finding 12)", () => {
    const comp = generateComparisonQuestions(CUR, PRIOR);
    expect(comp.length).toBe(1);
    const qs = comp[0].questions;
    expect(qs.length).toBe(1); // one lean question, not one-per-changed-value
    // Names the changed test (LDL), excludes the unchanged one (Hemoglobin),
    // reads NO values back, and is first person (finding 11).
    expect(qs[0]).toContain("LDL Cholesterol");
    expect(qs[0]).not.toContain("Hemoglobin");
    expect(qs[0]).not.toContain("130");
    expect(qs[0]).not.toContain("148");
    expect(qs[0]).not.toContain("what would you suggest");
    expect(qs[0]).toContain("my last report");
  });

  it("single-report questions never include a cross-report 'changed from' question", () => {
    const single = generateReportQuestions(CUR); // no priorReports
    const text = single.flatMap((g) => g.questions).join(" ");
    expect(text).not.toContain("has changed from");
  });

  it("comparison questions are empty with no priors or identical values", () => {
    expect(generateComparisonQuestions(CUR, [])).toEqual([]);
    expect(
      generateComparisonQuestions(CUR, [
        { params: [{ canonical: "LDL Cholesterol", value: 148, unit: "mg/dL" }] },
      ]),
    ).toEqual([]);
  });

  it("anti-hallucination: every number in a comparison question exists in the input", () => {
    const comp = generateComparisonQuestions(CUR, PRIOR);
    const q = comp[0].questions[0];
    const numbers = (q.match(/\d+(\.\d+)?/g) ?? []).map(Number);
    const allowed = new Set<number>([148, 130]); // current + prior LDL
    for (const n of numbers) expect(allowed.has(n)).toBe(true);
  });
});

describe("upgrade copy has no dark patterns", () => {
  const gating = (enMessages as Record<string, Record<string, string>>).gating;
  const BANNED = [
    "risk",
    "urgent",
    "hurry",
    "expires",
    "expire",
    "limited time",
    "act now",
    "last chance",
    "don't miss",
    "only left",
    "running out",
    "countdown",
    "dangerous",
  ];

  it("no gating string uses urgency, scarcity, or health-risk language", () => {
    const all = Object.values(gating).join(" \n ").toLowerCase();
    for (const w of BANNED) {
      expect(all, `banned phrase present: "${w}"`).not.toContain(w);
    }
  });

  it("states plainly that safety is never paywalled", () => {
    expect(gating.safety).toContain("never behind a paywall");
  });
});
