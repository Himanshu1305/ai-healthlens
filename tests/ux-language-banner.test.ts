/**
 * tests/ux-language-banner.test.ts — UX FIX 1 (deterministic checks). The
 * "Available in N languages → Browse all languages" banner on every parameter
 * index page. Visual/RTL/interactive checks live in e2e/ux-language-fixes.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { LANG_INDEX_META } from "@/content/i18n/index-meta";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const LANGS = ["hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"];

describe("UX FIX 1 — language availability banner", () => {
  it("the banner component links to /languages and is RTL-aware", () => {
    const c = read("components/LanguageAvailabilityBanner.tsx");
    expect(c).toContain('href="/languages"');
    expect(c).toContain('data-testid="language-availability-banner"');
    expect(c).toMatch(/dir === "rtl" \? "←" : "→"/);
  });

  it("every language index has a native banner text + link label", () => {
    for (const l of LANGS) {
      const m = LANG_INDEX_META[l];
      expect(m.bannerText?.trim().length, `${l} bannerText`).toBeGreaterThan(0);
      expect(m.bannerLink?.trim().length, `${l} bannerLink`).toBeGreaterThan(0);
    }
    // Arabic is RTL.
    expect(LANG_INDEX_META.ar.dir).toBe("rtl");
    // native, not English boilerplate (Hindi/Arabic differ from the English string)
    expect(LANG_INDEX_META.hi.bannerText).not.toBe("Available in 9 languages");
    expect(LANG_INDEX_META.ar.bannerText).not.toBe("Available in 9 languages");
  });

  it("the English index renders the banner and leaves the count line + filter untouched", () => {
    const page = read("app/parameters/page.tsx");
    expect(page).toContain("LanguageAvailabilityBanner");
    expect(page).toContain('text="Available in 9 languages"');
    // NEGATIVE: the "N tests across M panels" line + the browser are unchanged.
    expect(page).toContain("tests across");
    expect(page).toContain("ParametersBrowser");
  });

  it("LangParameterIndex renders the banner after the heading (all 9 langs) without touching the search", () => {
    const c = read("components/LangParameterIndex.tsx");
    expect(c).toContain("LanguageAvailabilityBanner");
    expect(c).toContain('data-testid="lang-index-search"'); // filter intact
    for (const l of LANGS) {
      const page = read(`app/${l}/parameters/page.tsx`);
      expect(page, `${l} page passes bannerText`).toContain("bannerText={meta.bannerText}");
    }
  });
});
