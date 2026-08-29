/**
 * tests/resultsfix-summary.test.ts — PHASE 2. The report-level summary. With the
 * Phase-1 crash fixed, the summary renders again. It is gated behind the Pro
 * `trendInsights` entitlement (decision #103): a paid tier sees it in full, a
 * free user sees the LockedSection prompt. These tests pin the entitlement wiring
 * (especially the founder's own `unlimited` plan) and that a summary actually
 * exists to show for the founder's shape.
 */
import { describe, it, expect } from "vitest";
import { entitlementsFor } from "@/lib/entitlements";
import { buildResultsView } from "@/lib/results/build";
import {
  buildReportSummary,
  reportSummaryOpening,
  type SynthParam,
} from "@/lib/results/synthesis";
import { FOUNDER_V3_ANALYSIS, FOUNDER_ROWS } from "./fixtures/resultsfix";

function founderSummary() {
  const view = buildResultsView(FOUNDER_ROWS, FOUNDER_V3_ANALYSIS);
  const synth: SynthParam[] = view.params.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.hasRange ? p.refLow : null,
    refHigh: p.hasRange ? p.refHigh : null,
  }));
  return buildReportSummary(synth);
}

describe("PHASE 2 positive — the summary exists and paid tiers unlock it", () => {
  it("the founder report's shape produces a non-empty summary to display", () => {
    const s = founderSummary();
    expect(s.hasContent).toBe(true);
    expect(s.partA.length).toBeGreaterThan(0);
    // The warm v3 opening is available (rephrased Part A).
    expect(reportSummaryOpening(FOUNDER_V3_ANALYSIS)).toMatch(/your lab's range/);
  });

  it("pro unlocks the summary (trendInsights)", () => {
    expect(entitlementsFor("pro").trendInsights).toBe(true);
  });

  it("free sees the LockedSection prompt (trendInsights locked)", () => {
    expect(entitlementsFor("free").trendInsights).toBe(false);
  });
});

describe("PHASE 2 negative — the founder's own plan value must unlock it", () => {
  it("the 'unlimited' plan (the founder's own account) unlocks the summary — assert THIS value, not just 'pro'", () => {
    expect(entitlementsFor("unlimited").trendInsights).toBe(true);
    expect(entitlementsFor("admin").trendInsights).toBe(true);
  });

  it("the summary is not silently dropped: hasContent stays true regardless of plan (plan only gates the LOCK, not the content)", () => {
    // The builder is plan-agnostic — the page decides lock vs show. So the
    // content must never depend on the plan.
    const s = founderSummary();
    expect(s.hasContent).toBe(true);
  });

  it("a free user with a critical flag still leads with the urgent message (urgent is never gated, T8)", () => {
    const rows = [
      { ...FOUNDER_ROWS[0], raw_name: "Potassium", flag: "critical_high", value: 7.2, ref_low: 3.5, ref_high: 5 },
      ...FOUNDER_ROWS.slice(1),
    ];
    const view = buildResultsView(rows, { ...FOUNDER_V3_ANALYSIS, urgentCare: true });
    expect(view.urgent).toBe(true);
    // Urgent visibility does not depend on any entitlement.
    expect(entitlementsFor("free").trendInsights).toBe(false); // summary locked…
    // …but urgent is a separate always-visible callout (page renders it above the lock).
  });
});
