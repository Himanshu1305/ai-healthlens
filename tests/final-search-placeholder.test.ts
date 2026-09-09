/**
 * tests/final-search-placeholder.test.ts — FINAL task-1. The English /parameters
 * filter says "parameters", not "tests". Other-language placeholders (in
 * content/i18n/index-meta.ts) are untouched.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { LANG_INDEX_META } from "@/content/i18n/index-meta";

const root = fileURLToPath(new URL("..", import.meta.url));
const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));

describe("FINAL task-1 — English parameter filter placeholder", () => {
  it("the filter placeholder says 'parameters' not 'tests'", () => {
    expect(en.parameters.indexFilterPlaceholder).toBe(
      "Filter parameters by name or abbreviation…",
    );
    expect(en.parameters.indexFilterPlaceholder).not.toMatch(/\btests\b/);
  });

  it("the no-match message says 'parameters' not 'tests'", () => {
    expect(en.parameters.indexNoMatch).toBe(
      "No parameters match. Try a name or abbreviation.",
    );
    expect(en.parameters.indexNoMatch).not.toMatch(/\btests\b/);
  });

  it("the aria label is unchanged (already 'Filter parameters')", () => {
    expect(en.parameters.indexFilterLabel).toBe("Filter parameters");
  });

  it("pregnancy 'Tests by trimester' content is NOT changed (not a filter label)", () => {
    expect(en.pregnancy.byTrimesterTitle).toBe("Tests by trimester");
  });

  it("other languages' placeholders (index-meta) are unaffected", () => {
    // These live in a separate module and are native-language strings.
    expect(LANG_INDEX_META.hi.searchPlaceholder).toMatch(/[ऀ-ॿ]/);
    expect(LANG_INDEX_META.ar.searchPlaceholder).toMatch(/[؀-ۿ]/);
    expect(LANG_INDEX_META.es.searchPlaceholder).toBe("Buscar...");
  });
});
