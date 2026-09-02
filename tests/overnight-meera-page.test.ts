/**
 * tests/overnight-meera-page.test.ts — OVERNIGHT Phase 2: the dedicated /meera
 * page. vitest is node-env, so the 200/visibility checks live in the nav journey
 * spec; here we lock the SEO treatment, the honest "won't do" section, the free
 * upsell to /pricing, sitemap inclusion and the absence of a noindex tag.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const meera = read("app/(marketing)/meera/page.tsx");
const sitemap = read("app/sitemap.ts");
const footer = read("components/SiteFooter.tsx");
const locales = JSON.parse(read("locales/en.json")) as Record<string, Record<string, string>>;

describe("Phase 2 — positive: SEO + structure", () => {
  it("exports generateMetadata with title, description, canonical and OG", () => {
    expect(meera).toMatch(/export async function generateMetadata/);
    expect(meera).toMatch(/alternates: \{ canonical: `\$\{base\}\/meera` \}/);
    expect(meera).toMatch(/openGraph:/);
    expect(meera).toMatch(/title,\s*\n\s*description,/);
  });
  it("the meta title and description follow the spec copy", () => {
    expect(locales.meera.metaTitle).toBe("Ask Meera — Your AI Health Guide");
    expect(locales.meera.metaDescription).toMatch(/knows your actual lab results/);
  });
  it("links to /pricing for the free-user upsell", () => {
    expect(meera).toMatch(/data-testid="meera-upsell"/);
    expect(meera).toMatch(/href="\/pricing"/);
  });
  it("appears in the sitemap and the footer Product column", () => {
    expect(sitemap).toMatch(/\$\{base\}\/meera`/);
    expect(footer).toMatch(/href: "\/meera", label: t\("linkMeera"\)/);
  });
  it("carries WebPage structured data", () => {
    expect(meera).toMatch(/application\/ld\+json/);
    expect(meera).toMatch(/"@type": "WebPage"/);
  });
});

describe("Phase 2 — negative: honesty + no banned claims", () => {
  it("states plainly that Meera does NOT diagnose or discuss medications", () => {
    expect(locales.meera.wont1).toMatch(/won't name, recommend or discuss medications/i);
    expect(locales.meera.wont2).toMatch(/won't give you a diagnosis/i);
  });
  it("never claims Meera diagnoses or recommends a medication/treatment", () => {
    const copy = Object.values(locales.meera).join(" ");
    // No affirmative claim that she diagnoses or prescribes.
    expect(copy).not.toMatch(/Meera (?:can |will )?(?:diagnose|prescribe)/i);
    expect(copy).not.toMatch(/recommends? (?:a )?(?:medication|drug|dose)/i);
  });
});

describe("Phase 2 — edge: indexable + accessible", () => {
  it("is INDEXED — no noindex/robots-false anywhere on the page (N6)", () => {
    expect(meera).not.toMatch(/noindex/i);
    expect(meera).not.toMatch(/robots:\s*\{[^}]*index:\s*false/);
  });
  it("has a single h1 then h2 sections (heading order)", () => {
    expect(meera.match(/<h1/g) ?? []).toHaveLength(1);
    expect((meera.match(/<h2/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
});
