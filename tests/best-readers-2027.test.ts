import { describe, it, expect } from "vitest";
import { seoYear, withGuideYear } from "@/lib/seo/year";
import { READER_TOOLS, BEST_READERS_FAQS, CHECKED_ON } from "@/content/compare/best-readers";
import { readFileSync } from "node:fs";

describe("seoYear", () => {
  it("uses the current year January to November", () => {
    expect(seoYear(new Date("2027-01-05T00:00:00Z"))).toBe(2027);
    expect(seoYear(new Date("2026-11-30T23:00:00Z"))).toBe(2026);
  });
  it("rolls to next year in December", () => {
    expect(seoYear(new Date("2026-12-01T00:00:00Z"))).toBe(2027);
    expect(seoYear(new Date("2026-12-31T23:59:00Z"))).toBe(2027);
  });
  it("formats a guide title", () => {
    expect(withGuideYear("How to Read a Blood Test Report", new Date("2026-12-23T00:00:00Z"))).toBe(
      "How to Read a Blood Test Report (2027 Guide)",
    );
  });
});

describe("best AI medical report readers page", () => {
  it("lists ReadMyReport first and three others", () => {
    expect(READER_TOOLS.map((t) => t.id)).toEqual(["readmyreport", "wizey", "kantesti", "chatgpt-health"]);
  });
  it("never types ReadMyReport's price by hand (read from plans.ts)", () => {
    expect(READER_TOOLS[0].paid).toBe("");
  });
  it("every competitor row names its sources", () => {
    for (const t of READER_TOOLS.slice(1)) {
      expect(t.sources.length, t.id).toBeGreaterThan(0);
      expect(t.sources.every((s) => s.startsWith("https://")), t.id).toBe(true);
    }
  });
  it("states the photo caveat honestly", () => {
    expect(READER_TOOLS[0].summary.join(" ")).toMatch(/whole image goes to the AI/);
  });
  it("has a check date and FAQs", () => {
    expect(CHECKED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(BEST_READERS_FAQS.length).toBeGreaterThanOrEqual(3);
  });
  it("makes no unprovable superlative claim", () => {
    const src = readFileSync("content/compare/best-readers.ts", "utf8") +
      readFileSync("app/best-ai-medical-report-readers/page.tsx", "utf8");
    expect(src).not.toMatch(/best in the world|world'?s best|#1 |number one/i);
  });
  it("is in the sitemap and linked from the homepage hub", () => {
    expect(readFileSync("app/sitemap.ts", "utf8")).toContain("/best-ai-medical-report-readers");
    expect(readFileSync("components/home/ExploreLinks.tsx", "utf8")).toContain("/best-ai-medical-report-readers");
  });
});
