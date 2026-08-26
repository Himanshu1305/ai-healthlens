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
 * and never rendered a banner). These tests assert the exact set was flipped,
 * nothing else changed, and no slug is reviewed twice with conflicting values.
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

describe("Phase 1 — unapproved parameters stay draft (negative)", () => {
  it("rbc, wbc, platelet-count, hematocrit-pcv are still reviewed: false", () => {
    for (const slug of ["rbc", "wbc", "platelet-count", "hematocrit-pcv"]) {
      const p = getParameterPage(slug);
      expect(p, slug).not.toBeNull();
      expect(p!.reviewed, slug).toBe(false);
    }
  });

  it("no parameter outside the approved list is reviewed", () => {
    const approved = new Set(REVIEWED_PARAM_SLUGS);
    for (const p of PARAMETER_PAGES) {
      if (!approved.has(p.slug)) expect(p.reviewed, p.slug).toBe(false);
    }
  });
});

describe("Phase 1 — parameter review count (edge)", () => {
  it("exactly 17 parameters are reviewed (increase from a baseline of 0)", () => {
    const reviewed = PARAMETER_PAGES.filter((p) => p.reviewed).map((p) => p.slug);
    expect(reviewed.sort()).toEqual([...REVIEWED_PARAM_SLUGS].sort());
    expect(reviewed).toHaveLength(17);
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

describe("Phase 1 — pages still being rewritten stay draft (negative)", () => {
  it("h-and-l-flags, the-method-column, sample-type are still reviewed: false", () => {
    for (const slug of DRAFT_MECHANICS_SLUGS) {
      const p = getMechanicsPage(slug);
      expect(p, slug).not.toBeNull();
      expect(p!.reviewed, slug).toBe(false);
    }
  });
});

describe("Phase 1 — learn review count (edge)", () => {
  it("exactly 9 learn pages with a reviewed field are reviewed (5 mechanics + 4 formats)", () => {
    const mech = ALL_MECHANICS_PAGES.filter((p) => p.reviewed).map((p) => p.slug);
    const fmt = REPORT_FORMATS.filter((p) => p.reviewed).map((p) => p.slug);
    expect(mech.sort()).toEqual([...REVIEWED_MECHANICS_SLUGS].sort());
    expect(fmt.sort()).toEqual([...REVIEWED_FORMAT_SLUGS].sort());
    expect(mech.length + fmt.length).toBe(9);
  });

  it("no mechanics or format slug appears twice", () => {
    const mechSlugs = ALL_MECHANICS_PAGES.map((p) => p.slug);
    const fmtSlugs = REPORT_FORMATS.map((p) => p.slug);
    expect(new Set(mechSlugs).size).toBe(mechSlugs.length);
    expect(new Set(fmtSlugs).size).toBe(fmtSlugs.length);
  });
});
