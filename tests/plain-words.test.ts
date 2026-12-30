/**
 * tests/plain-words.test.ts — no bookish words in the native homepage, upload,
 * waiting-screen and footer copy (content/i18n/plain-words.ts).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { AVOID_WORDS } from "@/content/i18n/plain-words";
import { HOME_DICTS } from "@/content/home/i18n";
import { HOME_LANGS } from "@/lib/i18n/home-lang";

const NAMESPACES = ["upload", "processing", "review", "footer", "disclaimer", "chrome", "dashboard", "consent"];

function strings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (v && typeof v === "object") return Object.values(v).flatMap(strings);
  return [];
}

/** Latin-script words must match whole words ("renal" is not inside "arrenal"). */
function uses(text: string, word: string): boolean {
  if (!/^[\p{Script=Latin} ]+$/u.test(word)) return text.includes(word);
  return new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, "iu").test(text);
}

describe("plain words", () => {
  it("has a list for every native language", () => {
    for (const lang of HOME_LANGS) expect(AVOID_WORDS[lang]?.length, lang).toBeGreaterThan(0);
  });

  it("the matcher catches a listed word (negative control)", () => {
    expect(uses("La función renal.", "renal")).toBe(true);
    expect(uses("arrenal", "renal")).toBe(false);
    expect(uses("आपका रक्त", "रक्त")).toBe(true);
  });

  it.each(HOME_LANGS)("%s copy uses none of them", (lang) => {
    const locale = JSON.parse(readFileSync(`locales/${lang}.json`, "utf8"));
    const copy = [...strings(HOME_DICTS[lang]), ...NAMESPACES.flatMap((n) => strings(locale[n]))];
    const found = copy.flatMap((s) => AVOID_WORDS[lang].filter((w) => uses(s, w)).map((w) => `${w} ← ${s}`));
    expect(found).toEqual([]);
  });
});
