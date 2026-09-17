/**
 * tests/night5-print.test.ts — NIGHT5 Task 22. Print-optimised results layout: an
 * @media print block hides site chrome + account/promo controls and prints the
 * deterministic results content; a Print button sits alongside the Doctor PDF.
 * (The rendered-behaviour assertion via emulateMedia lives in the E2E spec.)
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("NIGHT5 Task 22 — print layout", () => {
  it("POSITIVE: globals.css hides chrome + data-print-hide in @media print", () => {
    const css = read("app/globals.css");
    expect(css).toContain("@media print");
    const block = css.slice(css.indexOf("@media print"));
    expect(block).toContain("header");
    expect(block).toContain("footer");
    expect(block).toContain("[data-print-hide]");
    expect(block).toContain("display: none");
  });

  it("POSITIVE: the results page marks account/promo chrome data-print-hide + adds a Print button", () => {
    const page = read("app/(app)/results/[id]/page.tsx");
    expect(page).toContain("PrintButton");
    // the Tabs (Ask Meera / upsell / PDF), save banner, and back link are hidden in print
    expect((page.match(/data-print-hide/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it("NEGATIVE: the Doctor PDF button still renders (no regression) alongside Print", () => {
    const page = read("app/(app)/results/[id]/page.tsx");
    expect(page).toContain("DoctorSummaryButton");
    expect(page).toContain("ShareWithDoctorButton");
    expect(page).toContain("PrintButton");
  });

  it("EDGE: collapsed panels expand in print so nothing is cut off", () => {
    const css = read("app/globals.css");
    const block = css.slice(css.indexOf("@media print"));
    expect(block).toMatch(/details\s*\{[^}]*display:\s*block/);
  });
});
