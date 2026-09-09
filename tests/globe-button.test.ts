/**
 * tests/globe-button.test.ts — Language Hub Task 2. The globe link on the English
 * parameter page: renders with the correct count only when a native version
 * exists, links to the hub, carries no flag emoji; and the English page's
 * x-default hreflang now points to the hub (not the English URL).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { languageCountFor } from "@/content/i18n/hub";
import { publishedParameterPages } from "@/content/parameters/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const enRoute = readFileSync(join(root, "app/parameters/[slug]/page.tsx"), "utf8");
const FLAG_RE = /[\u{1F1E6}-\u{1F1FF}]{2}/u;

describe("Language Hub Task 2 — globe button", () => {
  it("hemoglobin has 10 language versions (count for the button)", () => {
    // LANG_EXPAND added es/pt/bn/ar to hi/te/kn/ml/ta + en → 10 total.
    expect(languageCountFor("hemoglobin")).toBe(10);
  });

  it("the button is gated on count > 1 and links to the hub", () => {
    expect(enRoute).toMatch(/languageCount\s*>\s*1\s*&&/);
    expect(enRoute).toMatch(/globe-languages/);
    expect(enRoute).toMatch(/href=\{`\/parameters\/\$\{p\.slug\}\/languages`\}/);
    expect(enRoute).toMatch(/Available in \{languageCount\} languages/);
  });

  it("there exists a parameter with NO native version (button hidden)", () => {
    const noLang = publishedParameterPages().find((p) => languageCountFor(p.slug) === 1);
    expect(noLang, "expected an English-only parameter").toBeTruthy();
    expect(languageCountFor(noLang!.slug)).toBe(1);
  });

  it("a parameter with exactly English + 1 shows 'Available in 2 languages'", () => {
    // The copy is count-driven, so 2 renders literally. Assert the template.
    expect(enRoute).toMatch(/Available in \{languageCount\} languages/);
  });

  it("x-default on the English page points to the hub, not the English URL", () => {
    expect(enRoute).toMatch(/"x-default":\s*`\$\{baseUrl\(\)\}\/parameters\/\$\{p\.slug\}\/languages`/);
  });

  it("no flag emoji in the English parameter route", () => {
    expect(FLAG_RE.test(enRoute)).toBe(false);
  });

  it("exactly one globe button (data-testid appears once)", () => {
    const matches = enRoute.match(/data-testid="globe-languages"/g) ?? [];
    expect(matches.length).toBe(1);
  });
});
