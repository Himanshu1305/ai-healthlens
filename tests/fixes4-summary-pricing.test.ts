/**
 * FIXES4 Phase 7 — uncomparable summary (J), legible Pro blocks (K), pricing (L).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8");

const en = JSON.parse(read("locales/en.json"));
const pricingPlans = read("components/PricingPlans.tsx");
const upgradePrompt = read("components/UpgradePrompt.tsx");
const lockedSection = read("components/LockedSection.tsx");

describe("FIXES4 P7 (J): the summary says WHY results are uncomparable", () => {
  it("the uncomparable summary line states the reason (the lab printed no range)", () => {
    expect(en.results.summaryUncomparable).toMatch(/reference range/i);
    expect(en.results.summaryNoneComparable).toMatch(/didn't print|no reference range/i);
  });

  it("it never says 'couldn't compare' without giving the reason", () => {
    // Both lines that mention comparison must also mention the printed range.
    for (const key of ["summaryUncomparable", "summaryNoneComparable"] as const) {
      const s = en.results[key] as string;
      if (/compar/i.test(s)) expect(s).toMatch(/reference range|didn't print/i);
    }
  });
});

describe("FIXES4 P7 (K): Pro blocks are legible and never red", () => {
  it("the upgrade prompt uses the botanical accent, never the critical-red token", () => {
    const classes = (upgradePrompt.match(/className=[^>]*/g) ?? []).join(" ");
    expect(classes).not.toMatch(/status-critical|text-red|bg-red|-red-/);
    // OVERNIGHT2 Task 8: the earlier bg-brand/10 tint still read as invisible to
    // the founder; the card now uses a FIXED, opaque light green (brand-wash) with a
    // solid brand rail, a solid brand border and a proper shadow.
    expect(classes).toMatch(/border border-brand\b/);
    expect(classes).toMatch(/bg-brand-wash/);
    expect(classes).toMatch(/border-l-brand/);
  });

  it("the locked overlay is fully opaque so the offer is not faded", () => {
    const classes = (lockedSection.match(/className=[^>]*/g) ?? []).join(" ");
    expect(classes).toMatch(/rounded-xl bg-paper p-4/);
    expect(classes).not.toMatch(/bg-paper\/(95|80)/);
  });
});

describe("FIXES4 P7 (L): pricing shows free, monthly, annual and founding", () => {
  it("all four options are present with clear controls", () => {
    expect(pricingPlans).toContain('data-testid="plan-free"');
    expect(pricingPlans).toContain('data-testid="plan-founding"');
    // The monthly/annual controls are rendered from the billing toggle
    // (data-testid={`plan-${c}`} for c in monthly|annual).
    expect(pricingPlans).toContain("data-testid={`plan-${c}`}");
    expect(pricingPlans).toMatch(/\["monthly", "annual"\]/);
  });

  it("the founding window + lifetime-locked note is stated", () => {
    expect(en.pricing.foundingNote).toMatch(/30 September 2026/);
    expect(en.pricing.foundingNote).toMatch(/locked for the life/i);
    expect(pricingPlans).toContain('t("foundingNote")');
  });

  it("annual shows its saving versus monthly", () => {
    expect(pricingPlans).toMatch(/data-testid="annual-save"/);
    expect(en.pricing.annualSave).toMatch(/save/i);
  });
});

describe("FIXES4 P7 negative", () => {
  it("the currency is resolved from context, never INR forced for everyone (FIXES3 rule)", () => {
    // Both currencies live in the DOM; the visible one comes from /api/pricing-context.
    expect(pricingPlans).toContain("/api/pricing-context");
    expect(pricingPlans).toMatch(/hidden=\{c !== currency\}/);
  });

  it("no Pro upsell surface uses the critical-red token", () => {
    for (const src of [upgradePrompt, lockedSection]) {
      expect(src).not.toMatch(/status-critical|bg-red|text-red|-red-/);
    }
  });
});

describe("FIXES4 P7 edge", () => {
  it("the uncomparable line only renders when there are uncomparable results", () => {
    // Guarded on summary.uncomparable > 0 in the results page (no line at 0).
    const results = read("app/(app)/results/[id]/page.tsx");
    expect(results).toMatch(/summary\.uncomparable > 0/);
  });
});
