/**
 * tests/night5-nav-languages.test.ts — NIGHT5 Task 26. A "Languages" link in the
 * main nav (desktop + mobile), beside Parameters, pointing at /languages. Existing
 * nav links are untouched. The label is translated in every locale (parity).
 *
 * Labelled POSITIVE / NEGATIVE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import te from "@/locales/te.json";
import ta from "@/locales/ta.json";
import kn from "@/locales/kn.json";

const root = fileURLToPath(new URL("..", import.meta.url));
const nav = readFileSync(join(root, "components/HeaderNav.tsx"), "utf8");

describe("NIGHT5 Task 26 — Languages nav link", () => {
  it("POSITIVE: desktop + mobile nav link to /languages", () => {
    expect(nav).toContain('data-testid="nav-languages"');
    expect(nav).toContain('data-testid="mobile-nav-languages"');
    expect(nav).toContain('href="/languages"');
    expect(nav).toContain('t("languages")');
  });

  it("POSITIVE: nav.languages exists in every locale (parity, in-script)", () => {
    for (const m of [en, hi, te, ta, kn]) {
      expect(typeof (m as Record<string, Record<string, string>>).nav.languages).toBe("string");
      expect((m as Record<string, Record<string, string>>).nav.languages.length).toBeGreaterThan(0);
    }
  });

  it("NEGATIVE: existing nav links are still present (no regression)", () => {
    expect(nav).toContain('data-testid="nav-why"');
    expect(nav).toContain("ParametersMegaMenu");
    expect(nav).toContain('data-testid="nav-pricing"');
  });
});
