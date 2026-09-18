/**
 * tests/night6-print-parameters.test.ts — NIGHT6 Task 9. Parameter pages get a
 * scoped @media print stylesheet (CSS only — no print route). POSITIVE / NEGATIVE.
 * The rendered behaviour is covered by e2e/night6-print-parameters.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const css = read("app/globals.css");
const block = css.slice(css.indexOf("NIGHT6 Task 9"));

describe("NIGHT6 Task 9 — POSITIVE", () => {
  it("every parameter page root carries data-param-page (English, Hindi, shared languages)", () => {
    expect(read("app/parameters/[slug]/page.tsx")).toMatch(/<div className="mx-auto max-w-3xl[^"]*" data-param-page>/);
    expect(read("app/hi/parameters/[slug]/page.tsx")).toContain("<div data-param-page lang=\"hi\"");
    expect(read("components/LangParameterView.tsx")).toContain("data-param-page");
  });

  it("the print block hides share, language pills, banners, cross-links, related links and the CTA", () => {
    expect(block).toMatch(/@media print/);
    for (const id of ["param-share-lang-bar", "whatsapp-share", "lang-row", "lang-pref-banner", "reading-report-link", "related-content", "parameter-cta"]) {
      expect(block, id).toContain(`[data-param-page] [data-testid="${id}"]`);
    }
    expect(block).toMatch(/display: none !important/);
  });

  it("disclosures (FAQ, sources) are forced open and the mobile toggle hidden in print", () => {
    expect(block).toContain("[data-param-page] [data-disclosure-body]");
    expect(block).toContain("[data-param-page] [data-disclosure] > button");
  });

  it("long pages break between blocks; tables fit the printable width", () => {
    expect(block).toMatch(/break-inside: avoid/);
    expect(block).toContain("[data-param-page] .overflow-x-auto");
    expect(block).toMatch(/table \{\s*width: 100% !important/);
  });

  it("the global print block still hides site chrome (header / footer) and the visual band slider", () => {
    const global = css.slice(css.indexOf("@media print"), css.indexOf("AUDIT bug #2"));
    expect(global).toMatch(/header,\s*footer,/);
    expect(global).toContain('[data-testid="banded-scale"]');
  });
});

describe("NIGHT6 Task 9 — NEGATIVE", () => {
  it("CSS only: no separate print route was added", () => {
    for (const p of ["app/parameters/[slug]/print", "app/print", "app/parameters/print"]) {
      expect(existsSync(join(root, p)), p).toBe(false);
    }
  });

  it("every Task 9 rule is inside @media print (screen layout untouched)", () => {
    const outside = block.slice(0, block.indexOf("@media print"));
    expect(outside).not.toMatch(/\[data-param-page\][^{]*\{/);
  });
});
