/**
 * tests/overnight-security-strip.test.ts — OVERNIGHT Phase 7: the bold homepage
 * security trust strip. Every claim true + verifiable (N2/N4); SOC 2 attributed
 * to the infrastructure providers, never to ReadMyReport.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const page = read("app/(marketing)/page.tsx");
const locales = JSON.parse(read("locales/en.json")) as Record<string, Record<string, string>>;
const L = locales.landing;

describe("Phase 7 — positive: the six claims + links", () => {
  it("renders a distinct security-strip section with all six claims", () => {
    expect(page).toMatch(/data-testid="security-strip"/);
    for (let i = 1; i <= 6; i++) {
      expect(page).toContain(`sec${i}Term`);
      expect(page).toContain(`sec${i}Detail`);
    }
  });
  it("the six claims read exactly as specified", () => {
    expect(L.sec1Term).toBe("AES-256 encryption");
    expect(L.sec2Term).toBe("Deleted within seconds");
    expect(L.sec3Term).toBe("Your name never reaches the AI");
    expect(L.sec4Term).toBe("Google cannot train on your data");
    expect(L.sec5Term).toBe("SOC 2 certified infrastructure");
    expect(L.sec6Term).toBe("No ads, ever");
    expect(L.sec1Detail).toMatch(/in transit and at rest/);
    expect(L.sec4Detail).toMatch(/contractually prohibited on the paid API/);
  });
  it("links to both /security and /privacy-first", () => {
    const links = page.slice(page.indexOf('data-testid="security-strip-links"'), page.indexOf('data-testid="security-strip-links"') + 400);
    expect(links).toMatch(/href="\/security"/);
    expect(links).toMatch(/href="\/privacy-first"/);
  });
  it("keeps the existing three hero trust bullets (adds, not replaces — 7.3)", () => {
    expect(page).toMatch(/trust\.map/);
    expect(L.trust1).toBeTruthy();
    expect(L.trust2).toBeTruthy();
    expect(L.trust3).toBeTruthy();
  });
});

describe("Phase 7 — negative: no over-claim (N2)", () => {
  it("SOC 2 is attributed to the infrastructure providers, not ReadMyReport itself", () => {
    expect(L.sec5Term).toMatch(/infrastructure/i);
    expect(L.sec5Detail).toMatch(/Supabase and Cloudflare/);
    // Never a bare "ReadMyReport is SOC 2 certified" claim.
    const all = Object.values(L).join(" ");
    expect(all).not.toMatch(/ReadMyReport is SOC 2/i);
    expect(all).not.toMatch(/we are SOC 2 certified/i);
  });
});
