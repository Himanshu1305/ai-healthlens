import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ALL_MECHANICS_PAGES,
  REPORT_MECHANICS_PILLAR,
  REPORT_MECHANICS_PAGES,
  getMechanicsPage,
} from "@/content/learn/report-mechanics";
import { isApprovedBody, BANNED_LAB_BRANDS } from "@/lib/content/citations";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

function significantTokens(phrase: string): string[] {
  return Array.from(
    new Set(
      phrase.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ")
        .filter((w) => w.length >= 3 && !["the", "and", "test", "your", "for"].includes(w)),
    ),
  );
}

describe("Phase 4 — report-mechanics structure (positive)", () => {
  it("there is a pillar plus seven sub-pages", () => {
    expect(REPORT_MECHANICS_PILLAR.isPillar).toBe(true);
    expect(REPORT_MECHANICS_PAGES).toHaveLength(7);
    expect(ALL_MECHANICS_PAGES).toHaveLength(8);
  });

  it("every page is answer-first, structured, cited and dated", () => {
    for (const p of ALL_MECHANICS_PAGES) {
      expect(p.h1.length, p.slug).toBeGreaterThan(0);
      expect(p.answer.split(/[.!?]/).filter((s) => s.trim()).length, p.slug).toBeGreaterThanOrEqual(2);
      expect(p.sections.length, p.slug).toBeGreaterThanOrEqual(3);
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(4);
      expect(p.sources.length, p.slug).toBeGreaterThan(0);
      expect(p.lastReviewed, p.slug).toBeTruthy();
      expect(typeof p.reviewed, p.slug).toBe("boolean");
    }
  });

  // Review Batch 1 — five mechanics pages were founder-reviewed; the three still
  // being rewritten (h-and-l-flags, the-method-column, sample-type) stay draft.
  it("only the founder-reviewed mechanics pages have reviewed: true", () => {
    const REVIEWED = new Set([
      "reading-your-report",
      "biological-reference-interval",
      "values-printed-in-red",
      "why-ranges-differ-between-labs",
      "previous-results-columns",
    ]);
    for (const p of ALL_MECHANICS_PAGES) {
      expect(p.reviewed, p.slug).toBe(REVIEWED.has(p.slug));
    }
  });

  it("meta is 120–155 and title ≤60 for every page", () => {
    for (const p of ALL_MECHANICS_PAGES) {
      expect(p.metaDescription.length, `${p.slug} meta`).toBeGreaterThanOrEqual(120);
      expect(p.metaDescription.length, `${p.slug} meta`).toBeLessThanOrEqual(155);
      expect(p.title.length, `${p.slug} title`).toBeLessThanOrEqual(60);
    }
  });

  it("each page has ≥2 question-form H2/FAQ headings", () => {
    for (const p of ALL_MECHANICS_PAGES) {
      const qs = [...p.sections.map((s) => s.h2), ...p.faqs.map((f) => f.q)].filter((h) =>
        h.trim().endsWith("?"),
      );
      expect(qs.length, p.slug).toBeGreaterThanOrEqual(2);
    }
  });

  it("the primary keyword appears in the H1 and meta of every page", () => {
    for (const p of ALL_MECHANICS_PAGES) {
      const h1 = p.h1.toLowerCase();
      const meta = p.metaDescription.toLowerCase();
      for (const tok of significantTokens(p.primaryKeyword)) {
        expect(h1.includes(tok), `${p.slug}: '${tok}' in H1`).toBe(true);
        expect(meta.includes(tok), `${p.slug}: '${tok}' in meta`).toBe(true);
      }
    }
  });

  it("every source resolves to a recognised body", () => {
    for (const p of ALL_MECHANICS_PAGES)
      for (const s of p.sources) expect(isApprovedBody(s.body), `${p.slug}: ${s.body}`).toBe(true);
  });
});

describe("Phase 4 — dummy report is synthetic (negative)", () => {
  const dummy = read("components/DummyReport.tsx");
  const locale = JSON.parse(read("locales/en.json")).mechanics;
  const localeText = JSON.stringify(locale);

  it("uses no real laboratory brand name", () => {
    for (const brand of BANNED_LAB_BRANDS) {
      expect(dummy.toLowerCase()).not.toContain(brand.toLowerCase());
      expect(localeText.toLowerCase()).not.toContain(brand.toLowerCase());
    }
  });

  it("marks itself as an illustration (no real patient data)", () => {
    expect(localeText.toLowerCase()).toContain("illustration");
  });

  it("every callout has a non-empty accessible text label", () => {
    for (const key of [
      "calloutTest", "calloutResult", "calloutUnit",
      "calloutInterval", "calloutMethod", "calloutFlag",
    ]) {
      expect(locale[key], key).toBeTruthy();
      expect(locale[key].length).toBeGreaterThan(5);
    }
  });
});

describe("Phase 4 — cluster linking (edge)", () => {
  it("parameter pages link to the mechanics pillar", () => {
    expect(read("app/parameters/[slug]/page.tsx")).toContain("/learn/reading-your-report");
  });
  it("the nav and footer link the mechanics pillar", () => {
    expect(read("components/HeaderNav.tsx")).toContain("/learn/reading-your-report");
    expect(read("components/SiteFooter.tsx")).toContain("/learn/reading-your-report");
  });
  it("the upload page links the mechanics pillar", () => {
    expect(read("app/(app)/upload/page.tsx")).toContain("/learn/reading-your-report");
  });
  it("getMechanicsPage resolves the pillar and a sub-page, and rejects unknown", () => {
    expect(getMechanicsPage("reading-your-report")?.isPillar).toBe(true);
    expect(getMechanicsPage("h-and-l-flags")?.isPillar).toBeUndefined();
    expect(getMechanicsPage("nope")).toBeNull();
  });
});
