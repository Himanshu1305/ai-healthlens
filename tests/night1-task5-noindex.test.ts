import dec27 from "@/content/parameters/facts/dec27-batch.json";
/**
 * tests/night1-task5-noindex.test.ts — NIGHT1 Task 5 (per-page noindex switch).
 * The mechanism ships with ZERO pages flagged, so it must be a no-op today; these
 * tests drive the switch with synthetic pages to prove both states behave.
 */
import { describe, it, expect } from "vitest";
import { robotsFor, isReviewPending } from "@/lib/parameters/review-pending";
import { PARAMETER_PAGES } from "@/content/parameters/data";

describe("Task 5 — noindex per-page mechanism", () => {
  it("POSITIVE: flag OFF (absent/false) → indexed, follow", () => {
    expect(robotsFor({})).toEqual({ index: true, follow: true });
    expect(robotsFor({ reviewPending: false })).toEqual({ index: true, follow: true });
    expect(isReviewPending({})).toBe(false);
  });

  it("NEGATIVE: flag ON → noindex, still follow", () => {
    expect(robotsFor({ reviewPending: true })).toEqual({ index: false, follow: true });
    expect(isReviewPending({ reviewPending: true })).toBe(true);
  });

  it("EDGE: null/undefined page → indexed (fail-open, never accidentally noindex)", () => {
    expect(robotsFor(null)).toEqual({ index: true, follow: true });
    expect(robotsFor(undefined)).toEqual({ index: true, follow: true });
  });

  it("SHIP STATE: every reviewPending page is noindex and clinically-gated (tumour markers + NIGHT5 oncology batch 2)", () => {
    // Night 1 shipped zero flagged; NIGHT23 Group D noindexes the tumour markers;
    // NIGHT5 Group C adds reviewPending oncology/immunology pages (IgG/IgA/IgM, SPEP,
    // Free Light Chains, Beta-2 Microglobulin) that are NOT tumour markers. The real
    // invariant: a flagged page is noindex, and is never a routine indexed parameter.
    const ONCO2 = new Set([
      "igg-immunoglobulin-g", "iga-immunoglobulin-a", "igm-immunoglobulin-m",
      "serum-protein-electrophoresis-spep", "free-light-chains-kappa-lambda",
      "beta-2-microglobulin",
    ]);
    // Dec 2026 guide batch: every new page ships reviewPending until reviewed.
    const DEC27 = new Set((dec27 as { canonical: string }[]).map((f) => f.canonical));
    const flagged = PARAMETER_PAGES.filter((p) => p.reviewPending);
    expect(flagged.length).toBeGreaterThan(0);
    for (const p of flagged) {
      expect(robotsFor(p), p.slug).toEqual({ index: false, follow: true });
      expect(p.isTumourMarker === true || ONCO2.has(p.slug) || DEC27.has(p.canonical), p.slug).toBe(true);
    }
  });

  it("sitemap excludes a reviewPending page while indexed pages remain (pure filter)", () => {
    const pages = [
      { slug: "a", reviewPending: false },
      { slug: "b", reviewPending: true },
      { slug: "c" },
    ];
    const inSitemap = pages.filter((p) => !isReviewPending(p)).map((p) => p.slug);
    expect(inSitemap).toEqual(["a", "c"]); // b excluded
  });
});
