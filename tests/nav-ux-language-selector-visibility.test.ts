/**
 * tests/nav-ux-language-selector-visibility.test.ts — NAV_UX Fix 4. The language
 * selector is shown only on parameter routes (where it navigates to a variant) and
 * hidden everywhere else, via a route predicate. Runtime checks live in
 * e2e/nav-ux-language-selector.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { isLanguageSwitchableRoute } from "@/lib/i18n/equivalent-path";

const root = fileURLToPath(new URL("..", import.meta.url));
const header = readFileSync(join(root, "components/HeaderNav.tsx"), "utf8");

describe("NAV_UX Fix 4 — language selector visibility predicate", () => {
  it("KEEP: true on the parameter index + detail routes (English + prefixed)", () => {
    for (const p of [
      "/parameters",
      "/parameters/hemoglobin",
      "/hi/parameters",
      "/hi/parameters/hemoglobin",
      "/ar/parameters/hemoglobin",
      "/parameters/hemoglobin?ref=x", // query preserved
    ]) {
      expect(isLanguageSwitchableRoute(p), p).toBe(true);
    }
  });

  it("HIDE: false on every non-parameter route in the spec's list", () => {
    for (const p of [
      "/",
      "/languages",
      "/conditions",
      "/conditions/type-2-diabetes",
      "/patterns",
      "/patterns/low-hemoglobin-low-mcv",
      "/systems",
      "/systems/liver",
      "/about",
      "/about/editorial-policy",
      "/pricing",
      "/results/abc123",
      "/share/some-token",
    ]) {
      expect(isLanguageSwitchableRoute(p), p).toBe(false);
    }
  });

  it("the header gates BOTH selector mounts (desktop + mobile row) on the predicate", () => {
    expect(header).toMatch(/isLanguageSwitchableRoute\(pathname\)/);
    expect(header).toMatch(/showLangSelector && <LanguageSelector \/>/);
    expect(header).toMatch(/showLangSelector && \([\s\S]*?data-testid="mobile-language-row"/);
  });
});
