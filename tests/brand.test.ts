import { describe, it, expect, afterEach } from "vitest";
import { brand } from "@/lib/brand";

/**
 * Phase 1 (rebrand) — lib/brand.ts is the single source of truth for identity.
 * These lock the ReadMyReport values and the deployedUrl env fallback chain.
 */
describe("brand — positive", () => {
  it("name is ReadMyReport", () => {
    expect(brand.name).toBe("ReadMyReport");
  });

  it("emailSender starts with ReadMyReport", () => {
    expect(brand.emailSender.startsWith("ReadMyReport")).toBe(true);
  });
});

describe("brand.deployedUrl — env fallback chain", () => {
  const original = process.env.NEXT_PUBLIC_APP_URL;
  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = original;
  });

  it("returns the staging URL when NEXT_PUBLIC_APP_URL is not set", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(brand.deployedUrl).toBe(brand.stagingUrl);
  });

  it("returns the production URL when NEXT_PUBLIC_APP_URL is set to it", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://readmyreport.com";
    expect(brand.deployedUrl).toBe("https://readmyreport.com");
  });

  it("falls back to stagingUrl when the env var is an empty string", () => {
    // `??` treats "" as defined, so guard: empty string must NOT be returned.
    process.env.NEXT_PUBLIC_APP_URL = "";
    expect(brand.deployedUrl).not.toBe("");
    expect(brand.deployedUrl).toBe(brand.stagingUrl);
  });
});

describe("brand — negative", () => {
  it("name does not contain the old brand", () => {
    expect(brand.name).not.toContain("AI HealthLens");
    expect(brand.name).not.toContain("HealthLens");
  });
});

describe("brand — edge", () => {
  it("productionUrl and stagingUrl are valid HTTPS URLs", () => {
    for (const url of [brand.productionUrl, brand.stagingUrl]) {
      expect(url).toMatch(/^https:\/\//);
      expect(() => new URL(url)).not.toThrow();
    }
  });
});
