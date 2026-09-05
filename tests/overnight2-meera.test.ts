/**
 * tests/overnight2-meera.test.ts — OVERNIGHT2 Task 24. The /meera Pro callout is in
 * the hero (above the fold at 390px), uses the visible brand-wash surface (not the
 * faint bg-brand/5 that read as invisible — the Task-8 lesson), links to /pricing,
 * and keeps the corrected copy. Above-the-fold + free/Pro behaviour is asserted live
 * in e2e/nav-meera-journey (toBeInViewport, both viewports).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = readFileSync(join(root, "app/(marketing)/meera/page.tsx"), "utf8");
const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8")) as { meera: Record<string, string> };

describe("OVERNIGHT2 Task 24 — positive", () => {
  it("the Pro callout uses the visible brand-wash surface, not a faint tint", () => {
    expect(page).toMatch(/data-testid="meera-upsell"[\s\S]*?bg-brand-wash/);
    expect(page).not.toMatch(/data-testid="meera-upsell"[^/]*bg-brand\/5/);
  });

  it("the callout CTA links to /pricing and the 3-step Start here flow is present", () => {
    expect(page).toMatch(/data-testid="meera-upsell-cta"[\s\S]*?href="\/pricing"|href="\/pricing"[\s\S]*?meera-upsell-cta/);
    expect(page).toMatch(/data-testid="meera-start-here"/);
  });

  it("the copy is the clear, corrected version", () => {
    expect(en.meera.upsellTitle).toMatch(/Meera is available on the Pro plan/);
    expect(en.meera.upsellBody).toMatch(/upgrade to Pro/i);
  });
});

describe("OVERNIGHT2 Task 24 — negative", () => {
  it("the old confusing 'Meera is a Pro feature' copy is gone", () => {
    expect(page).not.toMatch(/Meera is a Pro feature/);
    for (const v of Object.values(en.meera)) expect(v).not.toMatch(/Meera is a Pro feature/);
  });
});
