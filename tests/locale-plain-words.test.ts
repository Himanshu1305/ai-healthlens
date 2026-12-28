/**
 * tests/locale-plain-words.test.ts — no bookish word
 * (content/i18n/plain-words.ts) in ANY string of the 9 native locale files.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { AVOID_WORDS } from "@/content/i18n/plain-words";
import { avoidWordsIn, LOCALIZE_LANGS } from "@/lib/ai/localize-analysis";

/**
 * "locale:key" entries allowed to keep a listed word because it is part of a
 * legal or official name. Say which name. Empty today.
 */
const EXCEPTIONS: ReadonlySet<string> = new Set<string>([]);

function strings(v: unknown, path = ""): [string, string][] {
  if (typeof v === "string") return [[path, v]];
  if (!v || typeof v !== "object") return [];
  return Object.entries(v).flatMap(([k, x]) => strings(x, path ? `${path}.${k}` : k));
}

describe("plain words in the locale files", () => {
  it("covers the 9 native locales", () => {
    expect([...LOCALIZE_LANGS].sort()).toEqual(Object.keys(AVOID_WORDS).sort());
    expect(LOCALIZE_LANGS).toHaveLength(9);
  });

  it("catches a listed word (negative control)", () => {
    expect(avoidWordsIn("Usted tiene un informe.", "es", AVOID_WORDS)).toContain("usted");
    expect(avoidWordsIn("आपका परिणाम", "hi", AVOID_WORDS)).toContain("परिणाम");
  });

  it.each(LOCALIZE_LANGS)("%s uses none of them", (lang) => {
    const found = strings(JSON.parse(readFileSync(`locales/${lang}.json`, "utf8")))
      .filter(([key]) => !EXCEPTIONS.has(`${lang}:${key}`))
      .flatMap(([key, value]) => avoidWordsIn(value, lang, AVOID_WORDS).map((w) => `${w} ← ${key}: ${value}`));
    expect(found).toEqual([]);
  });
});
