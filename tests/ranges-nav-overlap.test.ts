/**
 * tests/ranges-nav-overlap.test.ts — RANGES Phase 6 (C8, C9). "Why us" enters the
 * nav and /privacy-first moves to the footer; /privacy-first stops duplicating the
 * encryption + certification claims and points to /security instead.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PROMISES, SECURITY_POINTER } from "@/content/privacy/privacy-first";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const header = read("components/HeaderNav.tsx");
const footer = read("components/SiteFooter.tsx");
const privacyPage = read("app/privacy-first/page.tsx");

describe("Phase 6 — C8: Why us in the nav, Privacy in the footer", () => {
  it("Why us (→ /why-readmyreport) is a nav item at both viewports", () => {
    expect(header).toMatch(/data-testid="nav-why"[\s\S]*?href="\/why-readmyreport"|href="\/why-readmyreport"[\s\S]*?data-testid="nav-why"/);
    expect(header).toMatch(/data-testid="mobile-nav-why"/);
  });
  it("Privacy is NO LONGER a nav item (moved to the footer)", () => {
    expect(header).not.toMatch(/data-testid="nav-privacy"/);
    expect(header).not.toMatch(/data-testid="mobile-nav-privacy"/);
    expect(header).not.toMatch(/href="\/privacy-first"/);
  });
  it("/privacy-first is reachable from the footer", () => {
    expect(footer).toMatch(/href: "\/privacy-first"/);
  });
});

describe("Phase 6 — C9: /privacy-first no longer duplicates the technical stack", () => {
  it("the encryption and provider-certification claims are gone from the promises", () => {
    const all = PROMISES.join(" ");
    expect(all).not.toMatch(/encrypted in transit, at rest/i);
    expect(all).not.toMatch(/SOC 2 Type II \/ ISO 27001/i);
  });
  it("it points to /security for the technical detail instead", () => {
    expect(SECURITY_POINTER).toMatch(/see our Security page/i);
    expect(privacyPage).toMatch(/data-testid="security-pointer"/);
    expect(privacyPage).toMatch(/href="\/security"/);
  });
});
