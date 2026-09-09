/**
 * tests/languages-index.test.ts — Language Hub Task 3. The /languages index:
 * every Indian language shows Live with a correct parameter count, Spanish +
 * Portuguese show Coming soon, no flag emoji, the page is in the sitemap, and the
 * footer carries a Languages link.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parameterCountFor, topParameterLinksFor } from "@/content/i18n/hub";
import { publishedLangPages } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = readFileSync(join(root, "app/languages/page.tsx"), "utf8");
const sitemap = readFileSync(join(root, "app/sitemap.ts"), "utf8");
const footer = readFileSync(join(root, "components/SiteFooter.tsx"), "utf8");
const locale = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
const FLAG_RE = /[\u{1F1E6}-\u{1F1FF}]{2}/u;

describe("Language Hub Task 3 — /languages index", () => {
  it("the five Indian languages have non-zero parameter counts", () => {
    expect(parameterCountFor("hi")).toBe(HINDI_PARAMETERS.length);
    for (const code of ["te", "kn", "ml", "ta"]) {
      expect(parameterCountFor(code)).toBe(publishedLangPages(code).length);
      expect(parameterCountFor(code)).toBeGreaterThan(0);
    }
    expect(parameterCountFor("en")).toBeGreaterThan(0);
  });

  it("coming-soon languages report 0 parameters", () => {
    expect(parameterCountFor("es")).toBe(0);
    expect(parameterCountFor("pt")).toBe(0);
  });

  it("each live language has top-3 popular parameter links", () => {
    for (const code of ["en", "hi", "te", "kn", "ml", "ta"]) {
      const links = topParameterLinksFor(code);
      expect(links.length, `${code} popular links`).toBe(3);
      for (const l of links) expect(l.href).toContain("/parameters/");
    }
    // Hindi links go to /hi/parameters/*, Tamil to /ta/parameters/*.
    expect(topParameterLinksFor("hi").every((l) => l.href.startsWith("/hi/parameters/"))).toBe(true);
    expect(topParameterLinksFor("ta").every((l) => l.href.startsWith("/ta/parameters/"))).toBe(true);
  });

  it("renders the H1, live cards, coming-soon cards, and status badges", () => {
    expect(page).toMatch(/ReadMyReport in your language/);
    expect(page).toMatch(/data-status="live"/);
    expect(page).toMatch(/data-status="coming-soon"/);
    expect(page).toMatch(/Coming soon/);
    expect(page).toMatch(/parameters available/);
  });

  it("language order is English, Hindi, Telugu, Kannada, Malayalam, Tamil", () => {
    expect(page).toMatch(/LIVE_ORDER\s*=\s*\["en",\s*"hi",\s*"te",\s*"kn",\s*"ml",\s*"ta"\]/);
  });

  it("/languages is in the sitemap", () => {
    expect(sitemap).toMatch(/\/languages/);
  });

  it("the footer has a Languages link", () => {
    expect(footer).toMatch(/href:\s*"\/languages"/);
    expect(locale.footer.linkLanguages).toBe("Languages");
  });

  it("no flag emoji anywhere on the index page", () => {
    expect(FLAG_RE.test(page)).toBe(false);
  });
});
