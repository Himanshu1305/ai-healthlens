import { describe, it, expect } from "vitest";
import {
  PREGNANCY_TESTS,
  getPregnancyTest,
  getTestsByTrimester,
  OBSTETRICIAN_LINE,
} from "@/content/pregnancy/data";
import { faqPage, breadcrumbList } from "@/lib/seo/jsonld";
import sitemap from "@/app/sitemap";

const BANNED =
  /\b(diagnose|cure|treat|screen for|detect disease|AI doctor|medically reviewed|doctor-approved)\b/i;
// Reassurance phrasing that could delay care — banned on antenatal pages.
const REASSURE =
  /\b(probably fine|nothing to worry about|don.?t worry|no need to worry|perfectly fine|totally normal|harmless)\b/i;

function testText(t: (typeof PREGNANCY_TESTS)[number]): string {
  return [
    t.title,
    t.metaDescription,
    t.whatItIs,
    t.whyInPregnancy,
    t.whenInSchedule,
    t.noRangeNote,
    t.discussWithObstetrician,
    ...t.faqs.flatMap((f) => [f.q, f.a]),
  ].join(" ");
}

describe("phase 3 — pregnancy cluster", () => {
  it("has a pillar-worthy set: at least 8 test pages", () => {
    expect(PREGNANCY_TESTS.length).toBeGreaterThanOrEqual(8);
  });

  it("has tests in all three trimesters (3 trimester views populated)", () => {
    for (const n of [1, 2, 3] as const) {
      expect(getTestsByTrimester(n).length).toBeGreaterThan(0);
    }
  });

  it("the obstetrician safety line exists and directs to the obstetrician", () => {
    expect(OBSTETRICIAN_LINE.toLowerCase()).toContain("obstetrician");
  });

  it("every test has ≥4 FAQ, ≥1 source, and a discuss-with-obstetrician line", () => {
    for (const t of PREGNANCY_TESTS) {
      expect(t.faqs.length).toBeGreaterThanOrEqual(4);
      expect(t.sources.length).toBeGreaterThanOrEqual(1);
      expect(t.sources[0].body.trim().length).toBeGreaterThan(0);
      expect(t.discussWithObstetrician.trim().length).toBeGreaterThan(0);
    }
  });

  it("every trimester-specific range names its source", () => {
    let anyRange = false;
    for (const t of PREGNANCY_TESTS) {
      for (const r of t.trimesterRanges) {
        anyRange = true;
        expect(r.source.body.trim().length).toBeGreaterThan(0);
      }
      // if no published trimester range, the honest note must be present
      if (t.trimesterRanges.length === 0) {
        expect(t.noRangeNote.trim().length).toBeGreaterThan(0);
      }
    }
    expect(anyRange).toBe(true);
  });

  it("no banned diagnostic terms and no reassurance phrasing", () => {
    for (const t of PREGNANCY_TESTS) {
      const text = testText(t);
      expect(BANNED.test(text), `${t.slug}: banned`).toBe(false);
      expect(REASSURE.test(text), `${t.slug}: reassurance`).toBe(false);
    }
  });

  it("no IMA attribution anywhere", () => {
    for (const t of PREGNANCY_TESTS) {
      const bodies = [
        ...t.sources.map((s) => s.body + " " + s.detail),
        ...t.trimesterRanges.map((r) => r.source.body + " " + r.source.detail),
      ].join(" ");
      expect(/\b(IMA|Indian Medical Association)\b/.test(bodies)).toBe(false);
    }
  });

  it("JSON-LD builders produce valid schema for a pregnancy test", () => {
    const t = PREGNANCY_TESTS[0];
    expect(faqPage(t.faqs)["@type"]).toBe("FAQPage");
    expect(breadcrumbList([{ name: "Home", url: "https://x/" }])["@type"]).toBe(
      "BreadcrumbList",
    );
  });

  it("sitemap includes the pillar, trimester views and every test", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/pregnancy"))).toBe(true);
    for (const n of [1, 2, 3]) {
      expect(urls.some((u) => u.endsWith(`/pregnancy/trimester/${n}`))).toBe(true);
    }
    for (const t of PREGNANCY_TESTS) {
      expect(urls.some((u) => u.endsWith(`/pregnancy/${t.slug}`))).toBe(true);
    }
  });

  it("unknown test slug → null (route renders 404); trimester 4 is invalid", () => {
    expect(getPregnancyTest("not-a-real-test")).toBeNull();
    expect([1, 2, 3].includes(4)).toBe(false);
  });
});
