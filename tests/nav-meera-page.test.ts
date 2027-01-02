/**
 * tests/nav-meera-page.test.ts — NAV Phase 4 (N6/N8): the /meera Pro callout sits in
 * the hero (above the feature list), the confusing copy is replaced with the clear
 * N8 wording, and a 3-step "Start here" flow is present. Above-the-fold / 390px
 * visibility is asserted in the nav journey specs.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const meera = read("app/(marketing)/meera/page.tsx");
const enRaw = read("locales/en.json");
const en = JSON.parse(enRaw) as { meera: Record<string, string> };

describe("NAV Phase 4 — positive", () => {
  it("the Pro callout is in the hero — right after the title, before the feature list (N6.2)", () => {
    const iTitle = meera.indexOf('t("heroTitle")');
    const iCallout = meera.indexOf('data-testid="meera-upsell"');
    const iStartHere = meera.indexOf('data-testid="meera-start-here"');
    const iCanHelp = meera.indexOf('t("canHelpTitle")');
    expect(iTitle).toBeGreaterThan(-1);
    expect(iCallout).toBeGreaterThan(iTitle);
    expect(iCallout).toBeLessThan(iStartHere);
    expect(iCallout).toBeLessThan(iCanHelp);
  });

  it("the corrected N8 copy renders", () => {
    expect(en.meera.upsellTitle).toBe("Meera is available on the Pro plan");
    expect(en.meera.upsellBody).toBe(
      "One report a month is free to upload and read, with a doctor-visit PDF. To ask Meera about your results, upgrade to Pro.",
    );
    // The callout links to /pricing.
    expect(meera).toMatch(/data-testid="meera-upsell-cta"[\s\S]*?href="\/pricing"|href="\/pricing"[\s\S]*?data-testid="meera-upsell-cta"/);
  });

  it("the 3-step Start-here flow is present (upload → upgrade → ask)", () => {
    expect(meera).toMatch(/data-testid="meera-start-here"/);
    expect(en.meera.how1).toMatch(/upload/i);
    expect(en.meera.how2).toMatch(/pro/i);
    expect(en.meera.how3).toMatch(/ask meera/i);
  });
});

describe("NAV Phase 4 — negative (critical)", () => {
  it("the old confusing copy appears nowhere (en.json or the page)", () => {
    expect(enRaw).not.toMatch(/Meera is a Pro feature/);
    expect(enRaw).not.toMatch(/upgrade to ask Meera about them/);
    expect(meera).not.toMatch(/Meera is a Pro feature/);
  });

  it("the copy does not imply Meera is free just because reports are free", () => {
    // The N8 fix states availability plainly, and separates the free part (reports)
    // from the paid part (asking Meera).
    expect(en.meera.upsellBody).toMatch(/upgrade to Pro/i);
    expect(en.meera.upsellBody).not.toMatch(/free to ask Meera|Meera is free/i);
  });
});

describe("NAV Phase 4 — edge", () => {
  it("the hero is tightened (smaller vertical padding than the old py-20)", () => {
    expect(meera).toMatch(/py-8 sm:py-12/);
    expect(meera).not.toMatch(/py-14 sm:py-20/);
  });

  it("the page is server-rendered (public, indexed) — no client-only body", () => {
    expect(meera.trimStart().startsWith('"use client"')).toBe(false);
  });
});
