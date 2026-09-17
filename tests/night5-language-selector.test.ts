/**
 * tests/night5-language-selector.test.ts — NIGHT5 Task 3. The language selector's
 * navigation logic is a pure helper; this locks its behaviour plus the wiring into
 * the nav and the /languages hub.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  languageEquivalentPath,
  currentLanguageFromPath,
  LANGUAGE_ORDER,
} from "@/lib/i18n/equivalent-path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("NIGHT5 Task 3 — language equivalent-path helper", () => {
  it("POSITIVE: English parameter page → Hindi equivalent", () => {
    expect(languageEquivalentPath("/parameters/hemoglobin", "hi")).toBe("/hi/parameters/hemoglobin");
    expect(languageEquivalentPath("/parameters/hemoglobin", "te")).toBe("/te/parameters/hemoglobin");
  });

  it("POSITIVE: a language parameter page → another language + back to English", () => {
    expect(languageEquivalentPath("/hi/parameters/tsh", "ta")).toBe("/ta/parameters/tsh");
    expect(languageEquivalentPath("/hi/parameters/tsh", "en")).toBe("/parameters/tsh");
  });

  it("POSITIVE: parameter INDEX pages map across languages", () => {
    expect(languageEquivalentPath("/parameters", "ar")).toBe("/ar/parameters");
    expect(languageEquivalentPath("/ar/parameters", "en")).toBe("/parameters");
  });

  it("NEGATIVE: pages with no language variant (results, home, learn) → null (stay put)", () => {
    expect(languageEquivalentPath("/results/abc-123", "hi")).toBeNull();
    expect(languageEquivalentPath("/", "hi")).toBeNull();
    expect(languageEquivalentPath("/learn/reading-your-report", "hi")).toBeNull();
    expect(languageEquivalentPath("/pricing", "es")).toBeNull();
  });

  it("NEGATIVE: choosing the language you are already on → null (no navigation)", () => {
    expect(languageEquivalentPath("/hi/parameters/tsh", "hi")).toBeNull();
    expect(languageEquivalentPath("/parameters/tsh", "en")).toBeNull();
  });

  it("EDGE: the /parameters/[slug]/languages sub-hub is not treated as a detail page", () => {
    expect(languageEquivalentPath("/parameters/hemoglobin/languages", "hi")).toBeNull();
  });

  it("EDGE: query strings and trailing slashes are tolerated", () => {
    expect(languageEquivalentPath("/parameters/hemoglobin/", "hi")).toBe("/hi/parameters/hemoglobin");
    expect(languageEquivalentPath("/parameters/hemoglobin?x=1", "hi")).toBe("/hi/parameters/hemoglobin");
  });

  it("currentLanguageFromPath reads the prefix (Arabic included, default English)", () => {
    expect(currentLanguageFromPath("/ar/parameters/rbc")).toBe("ar");
    expect(currentLanguageFromPath("/parameters/rbc")).toBe("en");
    expect(currentLanguageFromPath("/")).toBe("en");
  });

  it("all 10 languages are offered in order (English first)", () => {
    expect(LANGUAGE_ORDER).toEqual(["en", "hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"]);
  });
});

describe("NIGHT5 Task 3 — selector wiring", () => {
  it("the selector is a client component using rmr_lang_pref + the pure helper", () => {
    const c = read("components/LanguageSelector.tsx");
    expect(c).toContain('"use client"');
    expect(c).toContain("useLanguagePreference");
    expect(c).toContain("languageEquivalentPath");
    // native names only, no flag emoji
    expect(c).toContain("हिंदी");
    expect(c).toContain("العربية");
  });

  it("the selector is mounted in the header nav (desktop + mobile)", () => {
    const nav = read("components/HeaderNav.tsx");
    expect(nav).toContain("LanguageSelector");
    expect(nav).toContain("mobile-language-row");
  });

  it("NAV_UX Fix 3 — the redundant selector dropdown is removed from the /languages hub", () => {
    // The 9 language cards already select a language; the dropdown did nothing here.
    const hub = read("app/languages/page.tsx");
    expect(hub).not.toContain("LanguageSelector");
    expect(hub).not.toContain("languages-selector-slot");
    // The cards themselves remain.
    expect(hub).toContain('data-testid="language-card"');
  });
});
