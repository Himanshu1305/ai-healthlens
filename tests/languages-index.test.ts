/**
 * tests/languages-index.test.ts — the /languages index (Language Hub + LANG_EXPAND).
 * Every language shows Live with a correct parameter count (es/pt/bn/ar now shipped,
 * so no coming-soon remains), no flag emoji, the page is in the sitemap, and the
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

  it("es/pt/bn/ar are now LIVE with 15 parameters each (LANG_EXPAND)", () => {
    for (const code of ["es", "pt", "bn", "ar"]) {
      expect(parameterCountFor(code), code).toBe(publishedLangPages(code).length);
      expect(parameterCountFor(code), code).toBeGreaterThanOrEqual(44);
    }
  });

  it("each live language has top-3 popular parameter links", () => {
    for (const code of ["en", "hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"]) {
      const links = topParameterLinksFor(code);
      expect(links.length, `${code} popular links`).toBe(3);
      for (const l of links) expect(l.href).toContain("/parameters/");
    }
    // Native links route under their own prefix.
    expect(topParameterLinksFor("hi").every((l) => l.href.startsWith("/hi/parameters/"))).toBe(true);
    expect(topParameterLinksFor("ar").every((l) => l.href.startsWith("/ar/parameters/"))).toBe(true);
  });

  it("renders the H1, live cards and status badges (no coming-soon remaining)", () => {
    expect(page).toMatch(/ReadMyReport in your language/);
    expect(page).toMatch(/data-status="live"/);
    expect(page).not.toMatch(/data-status="coming-soon"/);
    expect(page).toMatch(/parameters available/);
  });

  it("language order lists all 10 live languages, English first", () => {
    expect(page).toMatch(/LIVE_ORDER\s*=\s*\["en",\s*"hi",\s*"te",\s*"kn",\s*"ml",\s*"ta",\s*"es",\s*"pt",\s*"bn",\s*"ar"\]/);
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
