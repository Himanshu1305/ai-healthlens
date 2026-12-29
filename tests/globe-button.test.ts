/**
 * tests/globe-button.test.ts — Language Hub Task 2, updated by UX FIX 2.
 *
 * The old inline "globe" link ([data-testid=globe-languages] "Available in N
 * languages →") that sat just below the H1 has been REMOVED and consolidated
 * into components/ParameterShareLanguageBar (the share + language bar below the
 * answer-first block). Language discovery on the English page now happens via the
 * bar's pills, which are gated on languages.length > 1 and sourced from
 * liveLanguagesFor(slug) so they never 404. The per-parameter /languages hub
 * route still exists and the English page's x-default hreflang still points to it.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { languageCountFor, liveLanguagesFor } from "@/content/i18n/hub";
import { publishedParameterPages } from "@/content/parameters/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const enRoute = readFileSync(join(root, "app/parameters/[slug]/page.tsx"), "utf8");
const bar = readFileSync(join(root, "components/ParameterShareLanguageBar.tsx"), "utf8");
const FLAG_RE = /[\u{1F1E6}-\u{1F1FF}]{2}/u;

describe("Language Hub Task 2 — language discovery on the English parameter page", () => {
  it("hemoglobin has 10 language versions (count for the hub)", () => {
    // LANG_EXPAND added es/pt/bn/ar to hi/te/kn/ml/ta + en → 10 total.
    expect(languageCountFor("hemoglobin")).toBe(10);
  });

  it("UX FIX 2 — language discovery is the share/language bar, gated on >1 version", () => {
    // The English page renders the bar with pills sourced from liveLanguagesFor.
    expect(enRoute).toMatch(/ParameterShareLanguageBar/);
    expect(enRoute).toMatch(/languages=\{liveLanguagesFor\(p\.slug\)/);
    // The bar only renders the language row when more than one version exists.
    expect(bar).toMatch(/languages\.length\s*>\s*1\s*&&/);
  });

  // Dec 2026: every published test now has native versions, so the two cases
  // below no longer pick a real "English only" / "exactly 2" parameter.
  it("a slug with NO native version shows no language row", () => {
    // liveLanguagesFor returns only English → the bar's >1 gate hides the row.
    expect(liveLanguagesFor("no-such-parameter").length).toBe(1);
  });

  it("every pill of every parameter has a link, one per language (no 404)", () => {
    for (const p of publishedParameterPages()) {
      const live = liveLanguagesFor(p.slug);
      expect(live.length, p.slug).toBe(languageCountFor(p.slug));
      expect(new Set(live.map((l) => l.code)).size, p.slug).toBe(live.length);
      expect(live.every((l) => l.href.length > 0), p.slug).toBe(true);
    }
  });

  it("x-default on the English page points to the hub, not the English URL", () => {
    expect(enRoute).toMatch(/"x-default":\s*`\$\{baseUrl\(\)\}\/parameters\/\$\{p\.slug\}\/languages`/);
  });

  it("no flag emoji in the English parameter route or the bar", () => {
    expect(FLAG_RE.test(enRoute)).toBe(false);
    expect(FLAG_RE.test(bar)).toBe(false);
  });

  it("the buried inline globe link is gone (consolidated into the bar)", () => {
    expect(enRoute).not.toMatch(/data-testid="globe-languages"/);
  });
});
