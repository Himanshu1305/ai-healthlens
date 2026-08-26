import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPage } from "@/content/parameters/data";
import {
  ALL_MECHANICS_PAGES,
  getMechanicsPage,
} from "@/content/learn/report-mechanics";
import { REPORT_FORMATS } from "@/content/learn/report-formats";

/**
 * Review Batch 1 — Phase 1. 27 pages were founder-reviewed (their draft banner
 * removed): 17 CBC-cluster parameters + 10 report-mechanics/format pages (9 of
 * which carry a flippable `reviewed` field; the /formats index has no such field
 * and never rendered a banner).
 *
 * SUPERSEDED by Batch 2, Phase 2: ALL content is now founder-reviewed
 * (reviewed: true) and the draft banner is suppressed in production regardless.
 * The Batch-1 approved set is therefore a SUBSET of the now-fully-reviewed
 * corpus. The positive subset checks below still hold; the former "still draft"
 * and "exactly N reviewed" assertions were an intentional milestone that Batch 2
 * expanded — they now assert the new invariant (everything reviewed). Batch-2
 * banner behaviour has its own coverage in tests/batch2-phase2.test.ts.
 */

const REVIEWED_PARAM_SLUGS = [
  "hemoglobin",
  "mcv",
  "mch",
  "mchc",
  "rdw",
  "neutrophils",
  "lymphocytes",
  "monocytes",
  "eosinophils",
  "basophils",
  "esr",
  "mpv",
  "pdw",
  "absolute-neutrophil-count",
  "absolute-lymphocyte-count",
  "reticulocyte-count",
  "nucleated-rbc",
];

// Learn pages with a flippable `reviewed` field that were approved.
const REVIEWED_MECHANICS_SLUGS = [
  "reading-your-report",
  "biological-reference-interval",
  "values-printed-in-red",
  "why-ranges-differ-between-labs",
  "previous-results-columns",
];
// The four format sub-pages (report-formats.ts) were all approved.
const REVIEWED_FORMAT_SLUGS = [
  "reference-range-column",
  "previous-visit-columns",
  "panel-grouped-multipage",
  "method-and-flag-columns",
];
// Still draft — these three are being rewritten in Phase 3.
const DRAFT_MECHANICS_SLUGS = ["h-and-l-flags", "the-method-column", "sample-type"];

describe("Phase 1 — approved parameters are reviewed (positive)", () => {
  it("each of the 17 approved parameter slugs has reviewed: true", () => {
    for (const slug of REVIEWED_PARAM_SLUGS) {
      const p = getParameterPage(slug);
      expect(p, slug).not.toBeNull();
      expect(p!.reviewed, slug).toBe(true);
    }
  });
});

describe("Batch 2 (supersedes Phase 1) — the once-draft parameters are now reviewed", () => {
  it("rbc, wbc, platelet-count, hematocrit-pcv are now reviewed: true", () => {
    // Batch 1 left these as drafts; Batch 2, Phase 2 marks all content reviewed.
    for (const slug of ["rbc", "wbc", "platelet-count", "hematocrit-pcv"]) {
      const p = getParameterPage(slug);
      expect(p, slug).not.toBeNull();
      expect(p!.reviewed, slug).toBe(true);
    }
  });

  it("every parameter (including the Batch-1 approved subset) is now reviewed", () => {
    const approved = new Set(REVIEWED_PARAM_SLUGS);
    // The originally-approved subset is still reviewed …
    for (const slug of approved) expect(getParameterPage(slug)!.reviewed, slug).toBe(true);
    // … and Batch 2 marked the rest reviewed too.
    for (const p of PARAMETER_PAGES) expect(p.reviewed, p.slug).toBe(true);
  });
});

describe("Batch 2 (supersedes Phase 1) — parameter review count (edge)", () => {
  it("all 151 parameters are reviewed (Batch 2 expanded the Batch-1 subset of 17)", () => {
    // The 17 Batch-1 approvals remain a subset of the fully-reviewed corpus.
    for (const slug of REVIEWED_PARAM_SLUGS)
      expect(getParameterPage(slug)!.reviewed, slug).toBe(true);
    const reviewed = PARAMETER_PAGES.filter((p) => p.reviewed);
    expect(reviewed).toHaveLength(PARAMETER_PAGES.length);
  });

  it("no parameter slug appears twice in the content set", () => {
    const slugs = PARAMETER_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("Phase 1 — approved learn pages are reviewed (positive)", () => {
  it("the five approved mechanics pages have reviewed: true", () => {
    for (const slug of REVIEWED_MECHANICS_SLUGS) {
      const p = getMechanicsPage(slug);
      expect(p, slug).not.toBeNull();
      expect(p!.reviewed, slug).toBe(true);
    }
  });

  it("all four format sub-pages have reviewed: true", () => {
    for (const slug of REVIEWED_FORMAT_SLUGS) {
      const f = REPORT_FORMATS.find((p) => p.slug === slug);
      expect(f, slug).toBeDefined();
      expect(f!.reviewed, slug).toBe(true);
    }
  });
});

describe("Batch 2 (supersedes Phase 1) — the once-draft mechanics pages are now reviewed", () => {
  it("h-and-l-flags, the-method-column, sample-type are now reviewed: true", () => {
    // Batch 1 kept these draft pending Phase-3 rewrites; Batch 2 marks them reviewed.
    for (const slug of DRAFT_MECHANICS_SLUGS) {
      const p = getMechanicsPage(slug);
      expect(p, slug).not.toBeNull();
      expect(p!.reviewed, slug).toBe(true);
    }
  });
});

describe("Batch 2 (supersedes Phase 1) — learn review count (edge)", () => {
  it("all mechanics + format pages with a reviewed field are now reviewed", () => {
    // Batch-1 approved subset still holds …
    for (const slug of REVIEWED_MECHANICS_SLUGS)
      expect(getMechanicsPage(slug)!.reviewed, slug).toBe(true);
    for (const slug of REVIEWED_FORMAT_SLUGS)
      expect(REPORT_FORMATS.find((p) => p.slug === slug)!.reviewed, slug).toBe(true);
    // … and Batch 2 marked every remaining mechanics/format page reviewed.
    expect(ALL_MECHANICS_PAGES.every((p) => p.reviewed)).toBe(true);
    expect(REPORT_FORMATS.every((p) => p.reviewed)).toBe(true);
  });

  it("no mechanics or format slug appears twice", () => {
    const mechSlugs = ALL_MECHANICS_PAGES.map((p) => p.slug);
    const fmtSlugs = REPORT_FORMATS.map((p) => p.slug);
    expect(new Set(mechSlugs).size).toBe(mechSlugs.length);
    expect(new Set(fmtSlugs).size).toBe(fmtSlugs.length);
  });
});
