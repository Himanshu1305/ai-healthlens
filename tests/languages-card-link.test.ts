/**
 * tests/languages-card-link.test.ts — LANG_INDEX Task 3. /languages cards link to
 * the per-language parameter INDEX (/[lang]/parameters), not a specific parameter,
 * and show a "N parameters available →" CTA. No card links to /…/hemoglobin.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = readFileSync(join(root, "app/languages/page.tsx"), "utf8");

describe("LANG_INDEX Task 3 — /languages card links", () => {
  it("cards link to the parameter INDEX, not to hemoglobin", () => {
    expect(page).toMatch(/const indexHref = code === "en" \? "\/parameters" : `\/\$\{code\}\/parameters`/);
    expect(page).toMatch(/href=\{indexHref\}/);
    // No card should target a specific parameter page anymore.
    expect(page).not.toMatch(/\/parameters\/hemoglobin/);
    expect(page).not.toMatch(/hemoglobinHref/);
  });

  it("the subtitle is a clear CTA with the count and an arrow", () => {
    expect(page).toMatch(/\{count\} parameters available →/);
    expect(page).toMatch(/data-testid="language-count"/);
  });

  it("the popular-parameter chip row was removed", () => {
    expect(page).not.toMatch(/topParameterLinksFor/);
    expect(page).not.toMatch(/links\.map/);
  });
});
