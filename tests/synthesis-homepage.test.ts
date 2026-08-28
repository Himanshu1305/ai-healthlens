/**
 * tests/synthesis-homepage.test.ts — homepage privacy declaration (Phase 4).
 *
 * A section only: the hero H1 must be unchanged and no banned absolute may
 * appear. (Page rendering + navigation are asserted in e2e; .tsx can't import
 * into vitest — lesson #10.)
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import en from "@/locales/en.json";

const ROOT = process.cwd();
const PAGE = readFileSync(join(ROOT, "app/(marketing)/page.tsx"), "utf8");

const BANNED_ABSOLUTES = [
  "never leaves your device",
  "zero-knowledge",
  "fully offline",
  "100% secure",
  "completely safe",
  "end-to-end encrypted",
  "we never see your data",
];

describe("homepage privacy declaration — positive", () => {
  it("the privacy keys exist and the safety line is the exact promised copy", () => {
    const L = en.landing as Record<string, string>;
    expect(L.privacyTitle).toBeTruthy();
    expect(L.privacyLede).toBeTruthy();
    expect(L.privacySafety).toBe("Safety information is never behind a paywall.");
    for (const k of ["privacyPoint1", "privacyPoint2", "privacyPoint3", "privacyPoint4"])
      expect(L[k]).toBeTruthy();
  });

  it("the section is added and links to /privacy-first", () => {
    expect(PAGE).toContain('data-testid="privacy-declaration"');
    expect(PAGE).toContain('href="/privacy-first"');
  });
});

describe("homepage privacy declaration — negative (no restructuring, no absolutes)", () => {
  it("the hero H1 is unchanged (exact string) and there is exactly one <h1", () => {
    expect((en.landing as Record<string, string>).heroTitle).toBe(
      "Your lab report shouldn't require a medical degree to understand.",
    );
    // The page renders a single <h1> (the hero) — a section only, not a restructure.
    const h1Count = (PAGE.match(/<h1/g) ?? []).length;
    expect(h1Count).toBe(1);
    expect(PAGE).toContain('{t("heroTitle")}');
  });

  it("no banned privacy absolute appears in the new copy", () => {
    const L = en.landing as Record<string, string>;
    const copy = [L.privacyTitle, L.privacyLede, L.privacyPoint1, L.privacyPoint2, L.privacyPoint3, L.privacyPoint4, L.privacySafety]
      .join(" ")
      .toLowerCase();
    for (const b of BANNED_ABSOLUTES) expect(copy).not.toContain(b);
  });
});
