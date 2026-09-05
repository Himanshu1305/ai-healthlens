/**
 * tests/overnight2-pro-upsell.test.ts — OVERNIGHT2 Task 8. The Pro upsell block was
 * reported invisible twice despite the bg-brand/10 tint. The card now uses a FIXED,
 * opaque light green (brand-wash) — not an opacity token that resolves to a faint wash —
 * and the heading carries a testid so the visibility journey can target its text.
 * Real on-screen visibility is asserted in e2e/regressions-pro-journey (toBeVisible).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
// Strip comments so absence-assertions test CODE, not the prose that names the old
// classes to explain why they were removed.
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
const prompt = stripComments(read("components/UpgradePrompt.tsx"));
const en = JSON.parse(read("locales/en.json")) as { gating: Record<string, string> };

describe("OVERNIGHT2 Task 8 — positive", () => {
  it("the card uses a fixed, opaque light green, not the faint bg-brand/10 tint", () => {
    expect(prompt).toMatch(/bg-brand-wash/);
    expect(prompt).toMatch(/border border-brand\b/); // solid border, not /40 alpha
    expect(prompt).toMatch(/border-l-4 border-l-brand/); // solid rail
    expect(prompt).toMatch(/shadow-md/);
  });

  it("the heading is targetable (testid) and the results upsell copy exists", () => {
    expect(prompt).toMatch(/data-testid="upgrade-heading"/);
    expect(en.gating.summaryHeading).toMatch(/understand your whole report/i);
  });
});

describe("OVERNIGHT2 Task 8 — negative", () => {
  it("does not fall back to any faint opacity tint for the background", () => {
    expect(prompt).not.toMatch(/bg-brand\/(5|10)\b/);
    expect(prompt).not.toMatch(/border-brand\/(30|40)\b/);
  });

  it("never uses the critical-red token (red is reserved for out-of-range values)", () => {
    expect(prompt).not.toMatch(/status-critical|bg-red|text-red|-red-|#b91c1c/i);
  });
});
