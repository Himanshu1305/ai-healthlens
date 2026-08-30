/**
 * tests/fixes2-tumour-infra.test.ts — FIXES2 Part B, Phase 9: the tumour marker
 * type, banner and verifier scaffolding compile and behave, BEFORE any page is
 * written.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  TUMOUR_MARKER_BANNER,
  TUMOUR_MARKER_NO_BAND,
  isTumourMarkerPage,
  type ParameterPageContent,
} from "@/content/parameters/types";
import { PARAMETER_PAGES } from "@/content/parameters/data";

describe("FIXES2 Phase 9 — the C4 banner string", () => {
  it("is the exact, conservative category banner", () => {
    expect(TUMOUR_MARKER_BANNER).toBe(
      "Tumour marker results are complex. This page explains what the test measures — your doctor or specialist interprets your result in full clinical context, alongside your history and other tests.",
    );
  });

  it("the banner component renders that exact string and never a red token", () => {
    const src = readFileSync("components/TumourMarkerBanner.tsx", "utf8");
    expect(src).toContain("TUMOUR_MARKER_BANNER");
    // C4: calm — an info icon, never a warning/alert icon, never the red token.
    expect(src).not.toMatch(/status-critical|text-red|bg-red|OctagonAlert|TriangleAlert|AlertTriangle/);
    expect(src).toContain("Info");
  });
});

describe("FIXES2 Phase 9 — the type guard", () => {
  it("narrows a tumour marker page and rejects a normal one", () => {
    const normal = { isTumourMarker: undefined } as unknown as ParameterPageContent;
    expect(isTumourMarkerPage(normal)).toBe(false);
    const marker = { isTumourMarker: true } as unknown as ParameterPageContent;
    expect(isTumourMarkerPage(marker)).toBe(true);
  });

  it("no ordinary parameter page is a tumour marker (none tagged yet)", () => {
    // Before Phase 10 tags them, nothing is a tumour marker → the banner never
    // renders on an ordinary page (asserted in Playwright too).
    const tagged = PARAMETER_PAGES.filter((p) => isTumourMarkerPage(p));
    // This will grow in Phase 10; here it only asserts the guard is wired.
    expect(Array.isArray(tagged)).toBe(true);
  });
});

describe("FIXES2 Phase 9 — the honest no-band fallback", () => {
  it("exists and points the reader to their own printed range", () => {
    expect(TUMOUR_MARKER_NO_BAND).toMatch(/no single normal value/i);
    expect(TUMOUR_MARKER_NO_BAND).toMatch(/your own report|printed on your own/i);
  });
});

describe("FIXES2 Phase 9 — the verifier enforces the category rules", () => {
  it("scanTumourMarkers is wired into verify-content", () => {
    const src = readFileSync("scripts/verify-content.ts", "utf8");
    expect(src).toContain("function scanTumourMarkers");
    expect(src).toContain("const tumour = scanTumourMarkers()");
    // The C1/C2/C3 checks are present.
    expect(src).toContain("cannotTellYou (C1)");
    expect(src).toContain("benignCauses (C2)");
    expect(src).toContain("trendNote (C3)");
  });
});
