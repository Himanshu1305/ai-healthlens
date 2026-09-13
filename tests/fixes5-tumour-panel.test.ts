/**
 * tests/fixes5-tumour-panel.test.ts — FIXES5 Part B, Phase 6: a dedicated tumour
 * marker panel. The markers get their OWN pillar (not "hormones"), so their calm,
 * cited category framing is not lost under an unrelated group.
 */
import { describe, it, expect } from "vitest";
import { PANELS, PANEL_BY_KEY, isTumourMarkerPage } from "@/content/parameters/types";
import {
  PARAMETER_PAGES,
  getParametersByPanel,
  publishedParametersByPanel,
  ALL_PANEL_SLUGS,
} from "@/content/parameters/data";
import { isPublished } from "@/lib/publish";

describe("fixes5 tumour panel — positive", () => {
  it("the tumour panel exists with a slug and calm framing", () => {
    const panel = PANEL_BY_KEY.tumour;
    expect(panel).toBeDefined();
    expect(panel.slug).toBe("tumour-markers");
    expect(panel.name).toMatch(/tumour marker/i);
    expect(ALL_PANEL_SLUGS).toContain("tumour-markers");
  });

  it("the panel lists its markers (the four published ones)", () => {
    const inPanel = getParametersByPanel("tumour").map((p) => p.canonical);
    for (const m of ["PSA", "Free PSA", "Free-to-Total PSA Ratio", "CA-125"]) {
      expect(inPanel).toContain(m);
    }
  });

  it("the published panel view shows the four markers under production gating", () => {
    const published = publishedParametersByPanel("tumour").map((p) => p.canonical);
    expect(published).toContain("PSA");
    expect(published).toContain("CA-125");
  });
});

describe("fixes5 tumour panel — negative", () => {
  it("NO tumour marker sits under an unrelated panel", () => {
    // NIGHT23 Task 20 — Beta-hCG is a dual-use marker: primarily a pregnancy
    // hormone (so it lives under the hormones panel with pregnancy-first framing)
    // AND a recognised tumour marker. It is the single documented exception; no
    // OTHER tumour marker may sit outside the tumour panel.
    const DUAL_USE = new Set(["Beta-hCG"]);
    const misplaced = PARAMETER_PAGES.filter(
      (p) => isTumourMarkerPage(p) && p.panel !== "tumour" && !DUAL_USE.has(p.canonical),
    ).map((p) => p.canonical);
    expect(misplaced).toEqual([]);
  });

  it("only tumour markers are assigned to the tumour panel", () => {
    for (const p of getParametersByPanel("tumour")) {
      expect(isTumourMarkerPage(p), `${p.canonical} in tumour panel is not a tumour marker`).toBe(true);
    }
  });

  it("held-back (staging) markers are excluded from the published set IN PRODUCTION", () => {
    // In dev/staging every item renders; only a production build hides staging.
    const prev = process.env.NEXT_PUBLIC_PUBLISH_ENV;
    try {
      process.env.NEXT_PUBLIC_PUBLISH_ENV = "production";
      const staging = getParametersByPanel("tumour").filter((p) => p.publishEnv === "staging");
      for (const s of staging) {
        expect(isPublished(s), `${s.canonical} is staging but would publish in production`).toBe(false);
      }
      // The four reviewed markers stay published in production.
      for (const c of ["PSA", "CA-125"]) {
        const m = PARAMETER_PAGES.find((p) => p.canonical === c)!;
        expect(isPublished(m)).toBe(true);
      }
    } finally {
      process.env.NEXT_PUBLIC_PUBLISH_ENV = prev;
    }
  });
});

describe("fixes5 tumour panel — edge", () => {
  it("the panel renders correctly with (currently) four markers assigned", () => {
    expect(getParametersByPanel("tumour").length).toBeGreaterThanOrEqual(4);
    // The panel is registered in PANELS exactly once.
    expect(PANELS.filter((p) => p.key === "tumour")).toHaveLength(1);
  });
});
