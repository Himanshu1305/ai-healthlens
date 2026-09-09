/**
 * tests/final-fonts.test.ts — FINAL task-4. Per-language Noto web fonts are wired
 * on the index + parameter pages, with display:swap, and English is untouched.
 * Source-based (no next/font execution) so it runs under vitest.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const fonts = read("content/i18n/fonts.ts");
const view = read("components/LangParameterView.tsx");
const index = read("components/LangParameterIndex.tsx");
const hiRoute = read("app/hi/parameters/[slug]/page.tsx");
const layout = read("app/layout.tsx");

describe("FINAL task-4 — Noto fonts", () => {
  it("fonts.ts imports the seven Noto script families with display:swap", () => {
    for (const fam of [
      "Noto_Sans_Devanagari", "Noto_Sans_Telugu", "Noto_Sans_Kannada",
      "Noto_Sans_Malayalam", "Noto_Sans_Tamil", "Noto_Sans_Bengali", "Noto_Naskh_Arabic",
    ]) {
      expect(fonts, fam).toMatch(new RegExp(fam));
    }
    // display: swap on every family (non-blocking render). ≥7 (the doc comment
    // also mentions swap, so count is 7 font calls + prose).
    expect(fonts.match(/display:\s*"swap"/g)?.length ?? 0).toBeGreaterThanOrEqual(7);
  });

  it("fonts.ts maps every non-English language code to a font class", () => {
    for (const code of ["hi", "te", "kn", "ml", "ta", "bn", "ar"]) {
      expect(fonts).toMatch(new RegExp(`\\b${code}:\\s`));
    }
    expect(fonts).toMatch(/langFontClass/);
  });

  it("LangParameterView applies the per-language font on its wrapper", () => {
    expect(view).toMatch(/langFontClass\(config\.code\)/);
  });

  it("LangParameterIndex accepts + applies a fontClassName prop", () => {
    expect(index).toMatch(/fontClassName/);
    expect(index).toMatch(/\$\{fontClassName\}/);
  });

  it("every index route passes langFontClass(LANG) to the index component", () => {
    for (const code of ["hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"]) {
      const r = read(`app/${code}/parameters/page.tsx`);
      expect(r, code).toMatch(/fontClassName=\{langFontClass\(LANG\)\}/);
    }
  });

  it("the Hindi parameter page applies the Devanagari font", () => {
    expect(hiRoute).toMatch(/langFontClass\("hi"\)/);
  });

  it("English is untouched — the root layout loads no Noto font", () => {
    expect(layout).not.toMatch(/Noto/);
  });
});
