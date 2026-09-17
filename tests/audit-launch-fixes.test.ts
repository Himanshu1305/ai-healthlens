/**
 * tests/audit-launch-fixes.test.ts — PRELAUNCH AUDIT bugs #2–#4 regression guards.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("AUDIT bug #2 — shared doctor view hides site header/footer chrome", () => {
  it("the share page marks its root data-share-view (both the report and notice)", () => {
    const page = read("app/share/[token]/page.tsx");
    expect((page.match(/data-share-view/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
  it("globals.css hides header + footer when a share view is present", () => {
    const css = read("app/globals.css");
    expect(css).toMatch(/body:has\(\[data-share-view\]\)\s*header/);
    expect(css).toMatch(/body:has\(\[data-share-view\]\)\s*footer/);
    const block = css.slice(css.indexOf("body:has([data-share-view])"));
    expect(block).toContain("display: none");
  });
});

describe("AUDIT bug #3 — system hub pages carry MedicalWebPage schema", () => {
  it("the system route emits a medicalWebPage JSON-LD node", () => {
    const route = read("app/systems/[slug]/page.tsx");
    expect(route).toContain("medicalWebPage(");
    expect(route).toMatch(/import\s*\{[^}]*medicalWebPage[^}]*\}\s*from\s*"@\/lib\/seo\/jsonld"/);
  });
});

describe("AUDIT bug #4 — /security states the file is never stored", () => {
  it("the security page carries the never-stored + no-training + DPDP claims", () => {
    const page = read("app/(marketing)/security/page.tsx");
    expect(page).toMatch(/never stored/i);
    expect(page).toMatch(/train AI models|not used to train/i);
    expect(page).toMatch(/DPDP/);
  });
});
