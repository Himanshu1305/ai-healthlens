/**
 * tests/nav-pricing-compare.test.ts — NAV Phase 3 (N5): /pricing owns price + FAQ,
 * /compare owns the feature table. Neither duplicates the other, and prices always
 * derive from lib/payments/plans (never hardcoded — A6). Visibility / 390px checks
 * live in the desktop nav journey (step 10) and the mobile density budget.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { isFoundingWindowOpen, FOUNDING_WINDOW_ENDS } from "@/lib/payments/plans";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const pricing = read("app/(marketing)/pricing/page.tsx");
const compare = read("app/compare/page.tsx");
const pricingPlans = read("components/PricingPlans.tsx");
const pricingCtx = read("app/api/pricing-context/route.ts");

describe("NAV Phase 3 — positive", () => {
  it("/pricing shows the price cards and the FAQ", () => {
    expect(pricing).toMatch(/<PricingPlans\s*\/>/);
    expect(pricing).toMatch(/faqTitle/);
  });
  it("/compare shows the feature comparison table", () => {
    expect(compare).toMatch(/data-testid="compare-table"/);
  });
  it("each page links to the other (one link each way)", () => {
    expect(pricing).toMatch(/href="\/compare"[\s\S]*?data-testid="compare-page-link"|data-testid="compare-page-link"[\s\S]*?href="\/compare"/);
    expect(compare).toMatch(/data-testid="see-pricing-link"[\s\S]*?href="\/pricing"|href="\/pricing"[\s\S]*?data-testid="see-pricing-link"/);
  });
});

describe("NAV Phase 3 — negative (critical)", () => {
  it("NO feature comparison table on /pricing", () => {
    expect(pricing).not.toMatch(/compare-table/);
    expect(pricing).not.toMatch(/buildCompareRows|COMPARE_PAGE|COMPARE_FAQS/);
  });
  it("NO pricing cards on /compare (PricingPlans is not imported or rendered)", () => {
    expect(compare).not.toMatch(/PricingPlans/);
    expect(compare).not.toMatch(/data-testid="plan-(free|pro|price)"/);
  });
  it("/compare has exactly one link to /pricing", () => {
    const count = (compare.match(/href="\/pricing"/g) ?? []).length;
    expect(count).toBe(1);
  });
  it("prices on /pricing come from lib/payments/plans, never hardcoded (A6)", () => {
    // The cards render window-aware amounts from planAmountsForDisplay (same tables
    // amountFor charges from), formatted by formatMinor — no literal money strings.
    expect(pricingPlans).toMatch(/planAmountsForDisplay/);
    expect(pricingPlans).toMatch(/from "@\/lib\/payments\/plans"/);
    expect(pricingCtx).toMatch(/planAmountsForDisplay/);
    // No hardcoded currency amount in the pricing card component.
    expect(pricingPlans).not.toMatch(/₹\s?\d{2,}/);
    expect(pricingPlans).not.toMatch(/\$\s?\d{2,}/);
  });
});

describe("NAV Phase 3 — edge", () => {
  it("the founding window boundary date is correct (drives the price shown)", () => {
    expect(FOUNDING_WINDOW_ENDS).toBe("2026-09-30T23:59:59+05:30");
    expect(isFoundingWindowOpen(new Date("2026-09-01T00:00:00+05:30"))).toBe(true);
    expect(isFoundingWindowOpen(new Date("2026-10-02T00:00:00+05:30"))).toBe(false);
  });
  it("/pricing keeps both currencies in the DOM so one visitor's country never sets INR for all", () => {
    // PricingPlans renders both currency amounts (amount-INR + amount-USD) and shows
    // the visitor's — so a non-India visitor never sees INR as the active price.
    expect(pricingPlans).toMatch(/currency-toggle|amount-\$\{c\}|currency-\$\{c\}/);
  });
});
