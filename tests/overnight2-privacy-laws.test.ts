/**
 * tests/overnight2-privacy-laws.test.ts — OVERNIGHT2 Task 17: the confident
 * compliance section on /privacy-first. "Which privacy laws apply to ReadMyReport?"
 * is now its own prominent section (DPDP primary + GDPR apply; HIPAA does not, stated
 * plainly). The deletion callout is bolder (brand-wash). No false HIPAA-compliant
 * claim, and no "Is this HIPAA compliant" framing.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PRIVACY_LAWS, PRIVACY_LAWS_TITLE } from "@/content/privacy/privacy-first";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = readFileSync(join(root, "app/privacy-first/page.tsx"), "utf8");

describe("OVERNIGHT2 Task 17 — positive", () => {
  it("the laws section is a prominent heading, not buried", () => {
    expect(page).toMatch(/data-testid="privacy-laws"/);
    expect(page).toMatch(/<h2[^>]*>\{PRIVACY_LAWS_TITLE\}<\/h2>/);
    expect(PRIVACY_LAWS_TITLE).toMatch(/which privacy laws apply/i);
  });

  it("covers DPDP (primary) + GDPR as applicable, and HIPAA as not applicable", () => {
    const byFw = Object.fromEntries(PRIVACY_LAWS.map((l) => [l.framework, l]));
    const dpdp = PRIVACY_LAWS.find((l) => /DPDP/.test(l.framework))!;
    const gdpr = PRIVACY_LAWS.find((l) => /GDPR/.test(l.framework))!;
    const hipaa = PRIVACY_LAWS.find((l) => /HIPAA/.test(l.framework))!;
    expect(dpdp.status).toBe("applies");
    expect(dpdp.body).toMatch(/primary framework/i);
    expect(gdpr.status).toBe("applies");
    expect(hipaa.status).toBe("not-applicable");
    expect(hipaa.body).toMatch(/does not apply/i);
    void byFw;
  });

  it("the deletion callout is present and bolder (brand-wash, not a faint tint)", () => {
    expect(page).toMatch(/data-testid="deletion-callout"[\s\S]*?bg-brand-wash/);
    expect(page).not.toMatch(/data-testid="deletion-callout"[\s\S]*?bg-brand\/5/);
  });
});

describe("OVERNIGHT2 Task 17 — negative", () => {
  it("never asserts it IS HIPAA compliant, and avoids the 'Is this HIPAA compliant' framing", () => {
    for (const l of PRIVACY_LAWS) {
      expect(/\bis\s+HIPAA[- ]compliant/i.test(l.body), l.framework).toBe(false);
    }
    // The HIPAA point states the frameworks that DO apply are concrete controls.
    const hipaa = PRIVACY_LAWS.find((l) => /HIPAA/.test(l.framework))!;
    expect(hipaa.body).toMatch(/de-identification|deletion by default|encryption/i);
  });
});
