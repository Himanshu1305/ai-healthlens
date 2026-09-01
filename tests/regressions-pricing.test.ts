/**
 * tests/regressions-pricing.test.ts — REGRESSIONS finding G: /pricing showed
 * ₹299 under a "Founding rate" badge while checkout charged ₹199.
 *
 * Root cause: two sources of truth — PricingPlans rendered PRICE_MINOR (standard)
 * while checkout used amountFor() (founding-aware). The fix routes the page
 * through planAmountsForDisplay(), which reads the SAME founding/standard tables
 * amountFor() charges from. The decisive regression: the displayed amount EQUALS
 * amountFor() for the same date + currency, on BOTH sides of the window — a test
 * that only checked "today" would pass while October breaks.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  planAmountsForDisplay,
  amountFor,
  lifetimeAmountFor,
  isFoundingWindowOpen,
  FOUNDING_WINDOW_ENDS,
} from "@/lib/payments/plans";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

const justBefore = new Date("2026-09-30T23:59:59+05:30");
const justAfter = new Date("2026-10-01T00:00:01+05:30");

describe("finding G — positive: the displayed price equals what checkout charges", () => {
  it("before the cut-off, India shows the founding ₹199 / ₹1,499", () => {
    const d = planAmountsForDisplay(justBefore);
    expect(d.founding).toBe(true);
    expect(d.amounts.INR.monthly).toBe(19_900); // ₹199
    expect(d.amounts.INR.annual).toBe(149_900); // ₹1,499
  });

  it("the display amount EQUALS amountFor() for the same date + currency (the fix)", () => {
    for (const now of [justBefore, justAfter]) {
      const d = planAmountsForDisplay(now);
      for (const c of ["INR", "USD"] as const) {
        expect(d.amounts[c].monthly).toBe(amountFor(c, "monthly", now));
        expect(d.amounts[c].annual).toBe(amountFor(c, "annual", now));
        expect(d.amounts[c].lifetime).toBe(lifetimeAmountFor(c));
      }
    }
  });
});

describe("finding G — negative (critical)", () => {
  it("the pricing component does NOT hardcode any amount and does not use PRICE_MINOR", () => {
    const src = read("components/PricingPlans.tsx");
    expect(src).not.toMatch(/PRICE_MINOR/);
    // No literal price numbers in the display component.
    expect(src).not.toMatch(/\b(299|199|1[,.]?499|1[,.]?999|2[,.]?499|4[,.]?999|7\.99|4\.99)\b/);
    // It derives from the checkout source.
    expect(src).toMatch(/planAmountsForDisplay/);
    expect(src).toMatch(/pricing\.amounts\[c\]\[interval\]/);
  });

  it("the price shown never differs from checkout — both read the same tables", () => {
    // amountFor is the checkout source; planAmountsForDisplay must mirror it exactly.
    const now = new Date("2026-09-01T00:00:00+05:30");
    const d = planAmountsForDisplay(now);
    expect(d.amounts.INR.monthly).toBe(amountFor("INR", "monthly", now));
    expect(d.amounts.USD.annual).toBe(amountFor("USD", "annual", now));
  });

  it("a non-India visitor sees no INR — the inactive currency is hidden", () => {
    const src = read("components/PricingPlans.tsx");
    expect(src).toMatch(/hidden=\{c !== currency\}/);
  });
});

describe("finding G — edge: both sides of the founding window + label agreement", () => {
  it("exactly 2026-09-30T23:59:59+05:30 is still founding", () => {
    expect(isFoundingWindowOpen(new Date(FOUNDING_WINDOW_ENDS))).toBe(true);
    expect(isFoundingWindowOpen(justBefore)).toBe(true);
    expect(planAmountsForDisplay(justBefore).amounts.INR.monthly).toBe(19_900);
  });

  it("2026-10-01T00:00:01+05:30 is standard (₹299) — the fault must not invert", () => {
    expect(isFoundingWindowOpen(justAfter)).toBe(false);
    const d = planAmountsForDisplay(justAfter);
    expect(d.founding).toBe(false);
    expect(d.amounts.INR.monthly).toBe(29_900); // ₹299 standard
    expect(d.amounts.INR.annual).toBe(199_900); // ₹1,999 standard
  });

  it("the 'Founding rate' badge is gated on the founding flag — it cannot sit above a standard price", () => {
    const src = read("components/PricingPlans.tsx");
    // The badge + note render only when pricing.founding is true.
    expect(src).toMatch(/pricing\.founding &&[\s\S]*?data-testid="founding-tag"/);
    expect(src).toMatch(/pricing\.founding &&[\s\S]*?data-testid="founding-note"/);
  });
});
