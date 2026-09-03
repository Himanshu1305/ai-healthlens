/**
 * tests/ranges-pricing.test.ts — RANGES Phase 7 (C11, C12, C13). /pricing owns
 * price + FAQ and links to /compare; the feature table and the safety-tier FAQ are
 * gone; Meera is a Pro feature; /compare is the single source of truth.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildCompareRows, COMPARE_FAQS } from "@/content/compare/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const pricing = read("app/(marketing)/pricing/page.tsx");
const en = JSON.parse(read("locales/en.json")) as Record<string, Record<string, string>>;

describe("Phase 7 — positive", () => {
  it("C11 — /pricing links to /compare for the full feature comparison", () => {
    expect(pricing).toMatch(/data-testid="compare-page-link"[\s\S]*?fullComparisonLink|href="\/compare"/);
    expect(pricing).toMatch(/href="\/compare"/);
    expect(pricing).toMatch(/growthNote/); // C13 — the we-keep-adding line
  });
  it("C13 — /compare lists Ask Meera under Pro, and every current Pro feature", () => {
    const rows = buildCompareRows();
    const labels = rows.map((r) => r.label);
    expect(labels.some((l) => /Ask Meera/i.test(l))).toBe(true);
    // Every gated Pro feature is present.
    for (const feat of ["Report summary", "Cross-report doctor questions", "Doctor-visit PDF", "Family profiles", "Retest reminders"]) {
      expect(labels.some((l) => l.includes(feat)), `missing: ${feat}`).toBe(true);
    }
  });
  it("prices come from the plans amount tables (like amountFor), not hardcoded", () => {
    const plans = read("components/PricingPlans.tsx");
    const plansLib = read("lib/payments/plans.ts");
    // The display price is the window-aware planAmountsForDisplay, which reads the
    // same FOUNDING/STANDARD amount tables amountFor uses — never a hardcoded value.
    expect(plans).toMatch(/planAmountsForDisplay/);
    expect(plansLib).toMatch(/function planAmountsForDisplay[\s\S]*?(FOUNDING_AMOUNTS|STANDARD_AMOUNTS)/);
    expect(plansLib).toMatch(/function amountFor/);
  });
});

describe("Phase 7 — negative (critical)", () => {
  it("C11 — there is NO feature comparison <table> on /pricing", () => {
    expect(pricing).not.toMatch(/<table/);
    expect(pricing).not.toMatch(/rows\.map/);
  });
  it("C12 — the 'critical safety alerts free' / safety-paywall FAQ is gone", () => {
    // Removed from the pricing FAQ list and from /compare's FAQs.
    const compareFaqQs = COMPARE_FAQS.map((f) => f.q.toLowerCase()).join(" ");
    expect(compareFaqQs).not.toContain("are critical safety alerts free");
    expect(pricing).not.toMatch(/safetyTitle|safetyBody/);
    expect(en.pricing.faqTitle).toBeTruthy(); // FAQ section still exists
  });
});

describe("Phase 7 — edge", () => {
  it("/compare still has ≥4 FAQ pairs (SEO)", () => {
    expect(COMPARE_FAQS.length).toBeGreaterThanOrEqual(4);
  });
});
