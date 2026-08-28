/**
 * tests/bugfix-currency.test.ts — BUG 4/5 currency display.
 *
 * The visible-output assertions (INR-only for IN, USD-only for US) are in
 * e2e/bugfix-currency.spec.ts (they need a rendered, hidden-attribute-aware
 * DOM). Here we cover the pure rules and the structural guarantees that keep the
 * page cacheable while hiding the non-matching currency.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canSeeCurrencyToggle } from "@/lib/pricing/currency-display";
import { currencyForCountry } from "@/lib/region";

describe("bugfix-currency: who may toggle (positive/negative)", () => {
  it("admin and unlimited may switch currency", () => {
    expect(canSeeCurrencyToggle("admin")).toBe(true);
    expect(canSeeCurrencyToggle("unlimited")).toBe(true);
  });

  it("free / pro / unknown / null may NOT switch currency", () => {
    expect(canSeeCurrencyToggle("free")).toBe(false);
    expect(canSeeCurrencyToggle("pro")).toBe(false);
    expect(canSeeCurrencyToggle("superadmin")).toBe(false);
    expect(canSeeCurrencyToggle(null)).toBe(false);
    expect(canSeeCurrencyToggle(undefined)).toBe(false);
  });
});

describe("bugfix-currency: detected currency (negative — non-India never INR)", () => {
  it("India → INR", () => {
    expect(currencyForCountry("IN")).toBe("INR");
  });
  it("US / unknown / null → USD (never INR)", () => {
    expect(currencyForCountry("US")).toBe("USD");
    expect(currencyForCountry("GB")).toBe("USD");
    expect(currencyForCountry(null)).toBe("USD");
  });
});

describe("bugfix-currency: pricing-context exposes the toggle flag, stays no-store", () => {
  const src = readFileSync(
    join(process.cwd(), "app/api/pricing-context/route.ts"),
    "utf8",
  );
  it("returns canToggleCurrency computed from the user's plan", () => {
    expect(src).toContain("canToggleCurrency");
    expect(src).toContain("canSeeCurrencyToggle");
  });
  it("remains force-dynamic + no-store (the caching fix is preserved)", () => {
    expect(src).toContain('export const dynamic = "force-dynamic"');
    expect(src).toContain('"Cache-Control": "no-store"');
  });
});

describe("bugfix-currency: PricingPlans keeps both currencies in the DOM but only one visible", () => {
  const src = readFileSync(
    join(process.cwd(), "components/PricingPlans.tsx"),
    "utf8",
  );

  it("renders BOTH currency amounts (cacheability preserved)", () => {
    // Both INR and USD amounts are emitted; the inactive one is `hidden`.
    expect(src).toContain('data-testid={`amount-${c}`}');
    expect(src).toContain("hidden={c !== currency}");
  });

  it("removed the '≈ other currency' converted-amount line (BUG 5)", () => {
    // No rendered "≈ {amount}" node and no "other currency" computation remain.
    expect(src).not.toContain("≈ {");
    expect(src).not.toContain("const other");
    expect(src).not.toContain("PRICE_MINOR[other]");
  });

  it("gates the currency toggle behind the admin flag (BUG 4)", () => {
    expect(src).toContain("canToggle &&");
    expect(src).toContain("setCanToggle(d.canToggleCurrency === true)");
  });
});
