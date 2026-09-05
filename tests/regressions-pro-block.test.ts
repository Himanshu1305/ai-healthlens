/**
 * tests/regressions-pro-block.test.ts — REGRESSIONS finding C: the Pro upsell was
 * invisible ("very faded, only some faded lines"). FIXES4 finding K nudged
 * opacities (bg-brand/5, border-brand/30, overlay bg-paper/95) — still invisible,
 * because a 5% tint on #faf7f2 paper is not a visible card.
 *
 * vitest runs in the node env (no DOM), so real contrast/visibility is asserted
 * in the Playwright pro-journey (toBeVisible + actual text). Here we lock the
 * STYLING regression: the card must use the strengthened, legible tokens and must
 * NOT revert to the faded ones or reach for the critical-red token (R3).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
// Strip comments so absence-assertions test CODE, not the explanatory prose that
// names the old classes to say why they were removed.
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
const prompt = stripComments(read("components/UpgradePrompt.tsx"));
const locked = stripComments(read("components/LockedSection.tsx"));

describe("finding C — positive: the Pro block is legible against paper", () => {
  it("the card has real definition — a brand rail, a legible border, a tint and a shadow", () => {
    expect(prompt).toMatch(/border-l-4 border-l-brand/); // solid green rail
    expect(prompt).toMatch(/border border-brand\b/); // solid brand border (OVERNIGHT2 T8, was /40)
    expect(prompt).toMatch(/bg-\[#E8F5F0\]/); // fixed, opaque light green (OVERNIGHT2 T8, was bg-brand/10)
    expect(prompt).toMatch(/shadow-md/); // proper lift (was shadow-sm)
  });

  it("the Pro chip is a solid brand chip, not a faint tint", () => {
    expect(prompt).toMatch(/bg-brand px-2\.5 py-1 text-xs font-semibold text-brand-foreground/);
  });

  it("the unlock overlay is fully opaque — the blurred bars never bleed through", () => {
    expect(locked).toMatch(/rounded-xl bg-paper p-4/);
    expect(locked).not.toMatch(/bg-paper\/95/);
  });
});

describe("finding C — negative (critical)", () => {
  it("it does NOT revert to the faded finding-K styling", () => {
    expect(prompt).not.toMatch(/bg-brand\/5\b/);
    expect(prompt).not.toMatch(/border-brand\/30\b/);
  });

  it("it does NOT use the critical-red token (R3 — red is for critical medical values)", () => {
    for (const src of [prompt, locked]) {
      expect(src).not.toMatch(/status-critical/);
      expect(src).not.toMatch(/\bred-\d/);
      expect(src).not.toMatch(/#b91c1c/i);
    }
  });

  it("free users are never shown blurred OWN data — locked never renders children into the DOM", () => {
    // Security + the finding: when unlocked, children render; when locked, the
    // real children are NOT in the DOM (only inert placeholder shapes). The user's
    // own values/units/ranges/flags live OUTSIDE LockedSection and are always shown.
    expect(locked).toMatch(/if \(!locked\)[\s\S]*?return <div[^>]*>\{children\}<\/div>/);
    // {children} appears exactly once — only on the unlocked path.
    expect((locked.match(/\{children\}/g) ?? []).length).toBe(1);
  });
});

describe("finding C — edge", () => {
  it("compact mode keeps the strengthened card (used inside LockedSection at 390px)", () => {
    expect(prompt).toMatch(/compact \? "p-4" : "p-6"/);
    // The strengthened classes are on the container regardless of compact.
    expect(prompt).toMatch(/border-l-4 border-l-brand bg-\[#E8F5F0\] text-ink shadow-md/);
  });

  it("the CTA is a real, reachable link with a ≥44px target", () => {
    expect(prompt).toMatch(/min-h-11/);
    expect(prompt).toMatch(/href=\{ctaHref\}/);
  });
});
