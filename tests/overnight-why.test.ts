/**
 * tests/overnight-why.test.ts — OVERNIGHT Phase 8: the /why-readmyreport page.
 * Names ChatGPT and Gemini explicitly (N3/N4); the training claim links to
 * Google's published API terms; the honest section is present; no fabricated
 * claim. vitest is node-env, so 200/visibility live in the nav journey spec.
 */
import { homepageSource } from "./_homepage";
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const page = read("app/(marketing)/why-readmyreport/page.tsx");
const sitemap = read("app/sitemap.ts");
const footer = read("components/SiteFooter.tsx");
const home = homepageSource();
const privacy = read("app/privacy-first/page.tsx");
const proEmail = read("lib/email/templates/pro-welcome.ts");

describe("Phase 8 — positive: comparison, names, SEO, links", () => {
  it("full SEO with the exact title + meta description, canonical, OG, indexed", () => {
    expect(page).toMatch(/Why ReadMyReport beats ChatGPT and Gemini for lab results/);
    expect(page).toMatch(/ChatGPT sees your name and doctor\. Gemini may/);
    expect(page).toMatch(/alternates: \{ canonical: `\$\{base\}\/why-readmyreport` \}/);
    expect(page).toMatch(/openGraph:/);
    expect(page).not.toMatch(/noindex/i);
  });
  it("names ChatGPT and Gemini explicitly and renders a real comparison table + mobile cards", () => {
    expect(page).toContain("ChatGPT");
    expect(page).toContain("Gemini");
    expect(page).toMatch(/data-testid="why-table"/);
    expect(page).toMatch(/data-testid="why-cards"/);
    expect(page).toMatch(/<table/);
  });
  it("the training claim links to Google's published API terms (a real external URL)", () => {
    expect(page).toContain("https://ai.google.dev/gemini-api/terms");
    expect(page).toMatch(/data-testid="gemini-terms-link"/);
  });
  it("is in the sitemap, the footer, the homepage, /privacy-first and the Pro email", () => {
    expect(sitemap).toMatch(/\/why-readmyreport`/);
    expect(footer).toMatch(/href: "\/why-readmyreport"/);
    expect(home).toMatch(/href="\/why-readmyreport"/);
    expect(privacy).toMatch(/href="\/why-readmyreport"/);
    expect(proEmail).toMatch(/why-readmyreport[\s\S]*?safer than a chatbot/);
  });
});

describe("Phase 8 — negative (critical): no fabricated claim, honest section present", () => {
  it("carries the honest 'what we won't claim' section", () => {
    expect(page).toMatch(/data-testid="why-honest"/);
    expect(page).toMatch(/won't say we're HIPAA compliant/);
    expect(page).toMatch(/won't claim ChatGPT or Gemini are unsafe/);
    expect(page).toMatch(/won't claim perfect security/);
  });
  it("makes no banned fabricated claim about ChatGPT/Gemini and no diagnosis language", () => {
    // A few fabrications the page must NOT make (it only makes the spec's claims).
    expect(page).not.toMatch(/ChatGPT (?:steals|sells) your data/i);
    expect(page).not.toMatch(/Gemini is illegal/i);
    expect(page).not.toMatch(/\bdiagnose\b/i);
  });
});
