/**
 * tests/sidebar-pricing-fix3.test.ts — SIDEBAR_PRICING Fix 3. Pricing currency by
 * user location (INR for India via cf-ipcountry, USD for everyone else). The
 * detection already ships (lib/region.ts + /api/pricing-context + PricingPlans);
 * these assert the spec's guarantees. Runtime rendering lives in
 * e2e/sidebar-pricing-currency.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { countryFromRequest, currencyForCountry } from "@/lib/region";
import { PRICE_MINOR, currencySymbol, formatMinor } from "@/lib/pricing";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("SIDEBAR_PRICING Fix 3 — currency detection from cf-ipcountry", () => {
  it("India → INR; US / absent / unknown → USD", () => {
    expect(currencyForCountry("IN")).toBe("INR");
    expect(currencyForCountry("US")).toBe("USD");
    expect(currencyForCountry("GB")).toBe("USD");
    expect(currencyForCountry(null)).toBe("USD");
  });

  it("EDGE: an unexpected header value (e.g. XX / T1) resolves to USD", () => {
    const mk = (v: string | null) =>
      countryFromRequest(new Request("https://x", { headers: v === null ? {} : { "cf-ipcountry": v } }));
    expect(currencyForCountry(mk("XX"))).toBe("USD");
    expect(currencyForCountry(mk("T1"))).toBe("USD");
    expect(currencyForCountry(mk("zz"))).toBe("USD"); // any non-IN
    expect(currencyForCountry(mk(null))).toBe("USD"); // absent header
    // and a real India header still resolves to INR through the same path.
    expect(currencyForCountry(mk("in"))).toBe("INR"); // case-insensitive
  });
});

describe("SIDEBAR_PRICING Fix 3 — INR prices + symbols", () => {
  it("INR uses the ₹ symbol, USD uses $", () => {
    expect(currencySymbol("INR")).toBe("₹");
    expect(currencySymbol("USD")).toBe("$");
    expect(formatMinor("INR", PRICE_MINOR.INR.monthly)).toContain("₹");
    expect(formatMinor("USD", PRICE_MINOR.USD.monthly)).toContain("$");
  });

  it("INR prices are natural round numbers ending in 9 or 99", () => {
    for (const interval of ["monthly", "annual", "lifetime"] as const) {
      const rupees = PRICE_MINOR.INR[interval] / 100; // paise → rupees
      expect(Number.isInteger(rupees), `${interval} whole rupees`).toBe(true);
      expect(rupees % 100 === 99 || rupees % 10 === 9, `${interval}=${rupees} ends in 9/99`).toBe(true);
    }
    // The specific, documented values.
    expect(PRICE_MINOR.INR.monthly).toBe(29_900); // ₹299
    expect(PRICE_MINOR.INR.annual).toBe(249_900); // ₹2,499
    expect(PRICE_MINOR.INR.lifetime).toBe(499_900); // ₹4,999
  });

  it("formatMinor renders INR with Indian digit grouping and no decimals", () => {
    expect(formatMinor("INR", 249_900)).toBe("₹2,499");
    expect(formatMinor("INR", 29_900)).toBe("₹299");
  });
});

describe("SIDEBAR_PRICING Fix 3 — cacheable design + privacy (verify:pii)", () => {
  it("the pricing PAGE ships both currencies (static/cacheable), not one per country", () => {
    const plans = read("components/PricingPlans.tsx");
    expect(plans).toMatch(/CURRENCIES: Currency\[\] = \["INR", "USD"\]/);
    expect(plans).toContain('data-testid={`amount-${c}`}');
    // The inactive currency is `hidden`, not removed.
    expect(plans).toMatch(/hidden=\{c !== currency\}/);
  });

  it("the per-request endpoint reads the header and is never cached", () => {
    const route = read("app/api/pricing-context/route.ts");
    expect(route).toMatch(/countryFromRequest\(req\)/);
    expect(route).toMatch(/currencyForCountry\(country\)/);
    expect(route).toMatch(/export const dynamic = "force-dynamic"/);
    expect(route).toMatch(/"Cache-Control": "no-store"/);
  });

  it("cf-ipcountry is read + discarded — never logged or stored", () => {
    const region = read("lib/region.ts");
    const route = read("app/api/pricing-context/route.ts");
    // region.ts only reads the header and returns a code; no logging/persistence.
    expect(region).not.toMatch(/console\.|fetch\(|insert|upsert|\.from\(/);
    // the route does not log or persist the country (it returns it in the response
    // body for the client to pick a currency; it is not written anywhere).
    expect(route).not.toMatch(/console\.(log|info|warn|error)\([^)]*country/);
    expect(route).not.toMatch(/insert\([^)]*country|update\([^)]*country/);
  });

  it("the currency approach is documented for future changes", () => {
    const notes = read("NOTES_PRICING_CURRENCY.md");
    expect(notes).toMatch(/cf-ipcountry/);
    expect(notes).toMatch(/₹299/);
    expect(notes).toMatch(/₹2,499/);
    expect(notes).toMatch(/₹4,999/);
    expect(notes).toMatch(/verify:pii/i);
  });
});
