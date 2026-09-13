import { describe, it, expect } from "vitest";
import {
  PARAMETER_PAGES,
  getParameterPage,
} from "@/content/parameters/data";
import {
  PARAMETER_CANONICALS,
  slugifyParameter,
} from "@/lib/parameters/catalog";
import sitemap from "@/app/sitemap";

const CITATION_RE = /\[[^\]]+,\s*\d{4}\]/;
const DIAGNOSTIC_RE = /\b(diagnose|cure|treat)\b/i;

function allText(p: (typeof PARAMETER_PAGES)[number]): string {
  return [
    p.title,
    p.metaDescription,
    p.whatItIs,
    p.whyItMatters,
    p.normalRange.india,
    p.normalRange.global,
    p.normalRange.note,
    p.highMeans,
    p.lowMeans,
    ...p.questionGroups.flatMap((g) => g.questions),
  ].join(" ");
}

describe("parameter pages — data", () => {
  it("covers every pipeline canonical and is expanded to the full catalog (Day 5: 22 → 150+)", () => {
    // The parameter library was expanded from the 22 pipeline canonicals to the
    // full ~150-parameter clustered catalog. Every pipeline canonical must still
    // have a page (results → parameter links depend on it), and there are now
    // many more pages than the frozen pipeline allowlist.
    expect(PARAMETER_PAGES.length).toBeGreaterThanOrEqual(150);
    const canon = new Set(PARAMETER_PAGES.map((p) => p.canonical));
    for (const c of PARAMETER_CANONICALS) expect(canon.has(c)).toBe(true);
  });

  it("every slug matches the catalog slugifier", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.slug).toBe(slugifyParameter(p.canonical));
    }
  });

  it("special-character canonicals produce clean slugs", () => {
    expect(getParameterPage("alt-sgpt")?.canonical).toBe("ALT (SGPT)");
    expect(getParameterPage("vitamin-d-25-oh")?.canonical).toBe("Vitamin D (25-OH)");
  });

  it("lookups: valid → page, invalid → null", () => {
    expect(getParameterPage("hemoglobin")?.canonical).toBe("Hemoglobin");
    expect(getParameterPage("ldl-cholesterol")?.canonical).toBe("LDL Cholesterol");
    expect(getParameterPage("invalid-parameter")).toBeNull();
  });

  it("every page has a unique meta description", () => {
    const descs = PARAMETER_PAGES.map((p) => p.metaDescription);
    expect(new Set(descs).size).toBe(PARAMETER_PAGES.length);
  });
});

describe("parameter pages — content quality", () => {
  for (const p of PARAMETER_PAGES) {
    it(`${p.slug}: has grouped doctor questions + a range citation`, () => {
      // Day 7: the hard cap of 3 is removed; questions are grouped and uncapped.
      // Every page must still carry at least the migrated baseline (≥3), grouped.
      const flat = p.questionGroups.flatMap((g) => g.questions);
      expect(flat.length).toBeGreaterThanOrEqual(3);
      expect(p.questionGroups.every((g) => g.questions.length > 0)).toBe(true);
      expect(CITATION_RE.test(p.citation)).toBe(true);
    });
    it(`${p.slug}: no diagnostic language, no hardcoded brand`, () => {
      const text = allText(p);
      expect(DIAGNOSTIC_RE.test(text)).toBe(false);
      expect(text).not.toContain("screen for");
      expect(text).not.toContain("AI HealthLens");
    });
  }
});

describe("sitemap includes all indexable parameter pages", () => {
  const urls = sitemap().map((e) => e.url);
  // NIGHT23 Group D — reviewPending pages (the tumour/oncology markers) are
  // noindex and deliberately excluded from the sitemap. Every OTHER parameter
  // page must still appear.
  for (const p of PARAMETER_PAGES.filter((p) => !p.reviewPending)) {
    it(`sitemap has /parameters/${p.slug}`, () => {
      expect(urls.some((u) => u.endsWith(`/parameters/${p.slug}`))).toBe(true);
    });
  }
  it("excludes every reviewPending (noindex) parameter page", () => {
    const flagged = PARAMETER_PAGES.filter((p) => p.reviewPending);
    expect(flagged.length).toBeGreaterThan(0); // tumour markers are flagged
    for (const p of flagged) {
      expect(urls.some((u) => u.endsWith(`/parameters/${p.slug}`)), p.slug).toBe(false);
    }
  });
});
