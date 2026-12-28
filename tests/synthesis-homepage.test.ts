/**
 * tests/synthesis-homepage.test.ts — homepage privacy + hero invariants.
 *
 * HOMEPAGE_REDESIGN replaced the homepage. The privacy differentiator is now the
 * trust strip (File deleted / Never trains AI / DPDP & GDPR) with a link to
 * /privacy-first, and the hero H1 is "Understand the report. Not just the numbers."
 * rendered by the HomeHero island. These guard that privacy stays marketed, the
 * page keeps exactly one <h1>, and no banned privacy absolute appears in the
 * visible copy.
 */
import { homepageSource } from "./_homepage";
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const PAGE = homepageSource();
const HERO = read("components/home/HomeHero.tsx");

const BANNED_ABSOLUTES = [
  "never leaves your device",
  "zero-knowledge",
  "fully offline",
  "100% secure",
  "completely safe",
  "end-to-end encrypted",
  "we never see your data",
];

describe("homepage privacy — positive", () => {
  it("the trust strip markets privacy and links to /privacy-first", () => {
    expect(PAGE).toContain('data-testid="privacy-trust-strip"');
    expect(PAGE).toContain('data-testid="privacy-first-link"');
    expect(PAGE).toContain('href="/privacy-first"');
  });
});

describe("homepage hero — negative (single h1, no absolutes)", () => {
  it("the hero renders exactly one <h1> with the redesigned copy", () => {
    // The single <h1> lives in the HomeHero island; the page shell renders none.
    expect((PAGE.match(/<h1/g) ?? []).length).toBe(0);
    expect((HERO.match(/<h1/g) ?? []).length).toBe(1);
    // The H1 copy lives in the hero's i18n table (English + 9 languages).
    const EN_COPY = read("content/home/i18n/en.ts");
    expect(EN_COPY).toContain('"Understand the report.", "Not just the numbers."');
    expect(HERO).toContain("{t.tagline[0]}");
  });

  it("the old 'medical degree' headline is gone from the visible homepage copy", () => {
    expect(PAGE.toLowerCase()).not.toContain("medical degree");
    expect(HERO.toLowerCase()).not.toContain("medical degree");
  });

  it("no banned privacy absolute appears in the visible homepage copy", () => {
    const copy = `${PAGE} ${HERO}`.toLowerCase();
    for (const b of BANNED_ABSOLUTES) expect(copy, b).not.toContain(b);
  });
});
