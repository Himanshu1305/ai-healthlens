/**
 * tests/final-hindi-count.test.ts — FINAL task-3. Hindi lives in content/hi (a
 * separate module), so publishedLangPages("hi") is 0. The /languages card count
 * and the per-parameter hub must use the canonical HINDI_PARAMETERS length (15),
 * NOT publishedLangPages. This regression-locks the fix made in the LANGUAGE HUB
 * session (parameterCountFor special-cases "hi").
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parameterCountFor, liveLanguagesFor, languageCountFor } from "@/content/i18n/hub";
import { publishedLangPages } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";

const root = fileURLToPath(new URL("..", import.meta.url));
const languagesPage = readFileSync(join(root, "app/languages/page.tsx"), "utf8");

describe("FINAL task-3 — Hindi parameter count", () => {
  it("publishedLangPages('hi') is 0 (Hindi is a separate module) — the trap", () => {
    expect(publishedLangPages("hi").length).toBe(0);
  });

  it("/languages Hindi count uses the canonical HINDI_PARAMETERS length (15)", () => {
    // NIGHT4 — Hindi expanded beyond the original 44; the count is derived from
    // the canonical HINDI_PARAMETERS length (the invariant), not a frozen literal.
    expect(parameterCountFor("hi")).toBe(HINDI_PARAMETERS.length);
  });

  it("the /languages page derives every count via parameterCountFor (not publishedLangPages)", () => {
    expect(languagesPage).toMatch(/parameterCountFor\(code\)/);
    expect(languagesPage).not.toMatch(/publishedLangPages\("hi"\)/);
  });

  it("the per-parameter hub counts Hindi as a live language", () => {
    const codes = liveLanguagesFor("hemoglobin").map((l) => l.code);
    expect(codes).toContain("hi");
    // hemoglobin exists in all 10 languages (en + hi + 8 LANG_CODES).
    expect(languageCountFor("hemoglobin")).toBe(10);
  });

  it("no other language's count is affected", () => {
    for (const code of ["te", "kn", "ml", "ta", "es", "pt", "bn", "ar"]) {
      expect(parameterCountFor(code)).toBe(publishedLangPages(code).length);
      expect(parameterCountFor(code)).toBeGreaterThanOrEqual(44);
    }
  });
});
