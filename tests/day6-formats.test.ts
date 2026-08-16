import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPORT_FORMATS, getFormatGuide } from "@/content/learn/report-formats";
import { isApprovedBody, BANNED_LAB_BRANDS } from "@/lib/content/citations";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("Phase 5 — format guides (positive)", () => {
  it("renders several generic format guides, each structured + cited", () => {
    expect(REPORT_FORMATS.length).toBeGreaterThanOrEqual(4);
    for (const f of REPORT_FORMATS) {
      expect(f.sections.length, f.slug).toBeGreaterThanOrEqual(3);
      expect(f.faqs.length, f.slug).toBeGreaterThanOrEqual(4);
      expect(f.sources.length, f.slug).toBeGreaterThan(0);
      expect(f.metaDescription.length, f.slug).toBeGreaterThanOrEqual(120);
      expect(f.metaDescription.length, f.slug).toBeLessThanOrEqual(155);
      expect(f.title.length, f.slug).toBeLessThanOrEqual(60);
      for (const s of f.sources) expect(isApprovedBody(s.body)).toBe(true);
    }
  });

  it("the non-affiliation disclaimer is rendered outside any accordion", () => {
    const indexSrc = read("app/learn/reading-your-report/formats/page.tsx");
    const slugSrc = read("app/learn/reading-your-report/formats/[slug]/page.tsx");
    // Rendered as a plain <p data-testid="format-disclaimer">, not a Disclosure.
    expect(indexSrc).toContain('data-testid="format-disclaimer"');
    expect(slugSrc).toContain('data-testid="format-disclaimer"');
    const locale = JSON.parse(read("locales/en.json")).mechanics;
    expect(locale.formatDisclaimer.toLowerCase()).toContain("not affiliated");
  });
});

describe("Phase 5 — format guides (negative)", () => {
  const allText = REPORT_FORMATS.map((f) =>
    JSON.stringify(f),
  ).join(" ").toLowerCase();

  it("no guide uses a real lab's trademark / brand name", () => {
    for (const brand of BANNED_LAB_BRANDS)
      expect(allText).not.toContain(brand.toLowerCase());
  });

  it("no guide links to a lab's booking or appointment flow", () => {
    for (const f of REPORT_FORMATS) {
      const s = JSON.stringify(f).toLowerCase();
      expect(s).not.toContain("book now");
      expect(s).not.toContain("book a test");
      expect(s).not.toContain("appointment");
    }
    // The route only links the mechanics pillar, the formats index, and /upload.
    const slugSrc = read("app/learn/reading-your-report/formats/[slug]/page.tsx");
    expect(slugSrc).not.toMatch(/href="https?:\/\//);
  });
});

describe("Phase 5 — format guides (edge)", () => {
  it("getFormatGuide resolves a guide and rejects an unknown slug", () => {
    expect(getFormatGuide("reference-range-column")?.slug).toBe("reference-range-column");
    expect(getFormatGuide("nope")).toBeNull();
  });
  it("guides are reachable from the mechanics pillar + formats index", () => {
    // The pillar links the formats index (built from ${PATH}/formats).
    expect(read("app/learn/reading-your-report/page.tsx")).toContain('data-testid="pillar-formats-link"');
    expect(read("app/learn/reading-your-report/formats/page.tsx")).toContain('data-testid="formats-list"');
  });
});
