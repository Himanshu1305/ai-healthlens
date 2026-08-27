/**
 * tests/sessionB-pricing-registration.test.ts — Session B, Phase 6.
 *
 * Country-aware currency (header-only), a truthful seat count, and name-at-
 * registration stored ENCRYPTED and never reaching the AI.
 */
import { describe, it, expect } from "vitest";
import { currencyForCountry, countryFromRequest } from "@/lib/region";
import { formatMinor, annualSavingsPercent, PRICE_MINOR } from "@/lib/pricing";
import { encryptName, decryptName } from "@/lib/profile/name";
import { isEncrypted } from "@/lib/crypto/fields";
import { isKnownCountry, countryOptions } from "@/lib/countries";
import { buildSanitizedContext } from "@/lib/pipeline/pii-strip";
import { GET as pricingContext } from "@/app/api/pricing-context/route";

function reqWith(country?: string): Request {
  const headers: Record<string, string> = country ? { "cf-ipcountry": country } : {};
  return new Request("https://example.com/api/pricing-context", { headers });
}

describe("pricing/registration — positive", () => {
  it("an Indian request resolves INR; a US request resolves USD", () => {
    expect(currencyForCountry(countryFromRequest(reqWith("IN")))).toBe("INR");
    expect(currencyForCountry(countryFromRequest(reqWith("US")))).toBe("USD");
  });

  it("prices format correctly per currency", () => {
    expect(formatMinor("INR", PRICE_MINOR.INR.monthly)).toBe("₹299");
    expect(formatMinor("USD", PRICE_MINOR.USD.monthly)).toBe("$7.99");
    expect(annualSavingsPercent("INR")).toBeGreaterThan(0);
  });

  it("registration stores the name ENCRYPTED and round-trips on read", () => {
    const enc = encryptName("Asha Sharma")!;
    expect(isEncrypted(enc)).toBe(true);
    expect(enc).not.toContain("Asha");
    expect(decryptName(enc)).toBe("Asha Sharma");
  });

  it("country is stored as an ISO code (known codes accepted, options always include the selection)", () => {
    expect(isKnownCountry("IN")).toBe(true);
    expect(isKnownCountry("US")).toBe(true);
    expect(isKnownCountry("ZZ")).toBe(false);
    // A detected code not in the curated list is still selectable.
    expect(countryOptions("ZZ").some((c) => c.code === "ZZ")).toBe(true);
  });
});

describe("pricing/registration — negative", () => {
  it("registration rejects an empty name (stored value is null, never blank plaintext)", () => {
    expect(encryptName("")).toBeNull();
    expect(encryptName("   ")).toBeNull();
  });

  it("the name is stored encrypted, not plaintext", () => {
    const enc = encryptName("Priya")!;
    expect(enc.startsWith("v1:")).toBe(true); // encrypted format, not the raw name
    expect(isEncrypted("Priya")).toBe(false); // a raw name is NOT in encrypted form
  });

  it("the name never appears in the AI payload (pii-strip allowlist)", () => {
    const out = buildSanitizedContext(
      [
        {
          rawName: "Rajesh Kumar Hemoglobin",
          rawValue: "14",
          confidence: 1,
          sourceLocation: "x",
          qualityFlags: [],
        },
      ],
      { reportType: "blood", knownConditions: ["Rajesh"], referenceYear: 2026 },
    );
    const json = JSON.stringify(out);
    expect(json).not.toContain("Rajesh");
    expect(json).not.toContain("Kumar");
  });

  it("currencyForCountry(null) is USD and never throws (absent header)", () => {
    expect(currencyForCountry(countryFromRequest(reqWith()))).toBe("USD");
  });
});

describe("pricing/registration — edge", () => {
  it("a non-ASCII (Devanagari) name stores and decrypts correctly", () => {
    const name = "आशा शर्मा";
    const enc = encryptName(name)!;
    expect(isEncrypted(enc)).toBe(true);
    expect(decryptName(enc)).toBe(name);
  });

  it("a legacy plaintext name passes through decryptName unchanged", () => {
    expect(decryptName("Legacy Name")).toBe("Legacy Name");
  });

  it("cf-ipcountry XX/absent → USD; the toggle can still switch (both currencies exist)", () => {
    expect(currencyForCountry(countryFromRequest(reqWith("XX")))).toBe("USD");
    // Both currency price tables exist, so a client toggle always has data.
    expect(PRICE_MINOR.INR.lifetime).toBe(499_900);
    expect(PRICE_MINOR.USD.lifetime).toBe(9_900);
  });
});

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
describe.runIf(hasDb)("pricing-context endpoint (live DB)", () => {
  it("two requests with different cf-ipcountry produce different currencies", async () => {
    const inRes = await pricingContext(reqWith("IN") as never);
    const usRes = await pricingContext(reqWith("US") as never);
    const inBody = await inRes.json();
    const usBody = await usRes.json();
    expect(inBody.currency).toBe("INR");
    expect(usBody.currency).toBe("USD");
    // The seat count is read from lifetime_seats (cap 100), never fabricated.
    expect(inBody.seats?.cap).toBe(100);
    expect(inBody.seats?.remaining).toBeLessThanOrEqual(100);
  }, 30_000);
});
