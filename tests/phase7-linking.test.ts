import { describe, it, expect } from "vitest";
import { getArticlesForParameter } from "@/lib/results/article-links";
import { getParameterPageUrl } from "@/lib/results/parameter-page-links";

describe("getArticlesForParameter — positive", () => {
  it("returns the LDL article for a high LDL flag", () => {
    const links = getArticlesForParameter("LDL Cholesterol", "borderline_high");
    expect(links.length).toBeGreaterThanOrEqual(1);
    expect(links[0].slug).toBe("what-does-ldl-cholesterol-mean");
  });
  it("returns the Vitamin D article for a low flag", () => {
    const links = getArticlesForParameter("Vitamin D (25-OH)", "low");
    expect(links.some((l) => l.slug === "why-is-vitamin-d-low-in-indians")).toBe(true);
  });
  it("returns at most 2 articles", () => {
    expect(getArticlesForParameter("LDL Cholesterol", "high").length).toBeLessThanOrEqual(2);
  });
  it("article links carry no query parameters (no identifiers)", () => {
    for (const l of getArticlesForParameter("LDL Cholesterol", "high")) {
      const url = `/learn/${l.category}/${l.slug}`;
      expect(url).not.toContain("?");
    }
  });
});

describe("getParameterPageUrl", () => {
  it("maps known canonicals to their page", () => {
    expect(getParameterPageUrl("Hemoglobin")).toBe("/parameters/hemoglobin");
    expect(getParameterPageUrl("LDL Cholesterol")).toBe("/parameters/ldl-cholesterol");
    expect(getParameterPageUrl("ALT (SGPT)")).toBe("/parameters/alt-sgpt");
  });
  it("returns null for an unknown parameter", () => {
    expect(getParameterPageUrl("Unknown Parameter")).toBeNull();
  });
});

describe("interlinking — negative", () => {
  it("no article links for a normal value", () => {
    expect(getArticlesForParameter("Hemoglobin", "normal")).toEqual([]);
    expect(getArticlesForParameter("Vitamin D (25-OH)", "normal")).toEqual([]);
  });
  it("unknown parameter → empty array, no crash", () => {
    expect(getArticlesForParameter("Unknown", "high")).toEqual([]);
  });
});

describe("interlinking — edge", () => {
  it("critical flags still return educational articles", () => {
    const links = getArticlesForParameter("LDL Cholesterol", "critical_high");
    expect(links.length).toBeGreaterThanOrEqual(1);
  });
  it("a parameter with no related articles → empty, but still has a parameter page", () => {
    // Basophils is not referenced by any article's relatedParameters (Sodium now
    // links to the CONTENT_NIGHT summer-dehydration article, so it is no longer a
    // good example — as Creatinine stopped being one before it).
    expect(getArticlesForParameter("Basophils", "low")).toEqual([]);
    expect(getParameterPageUrl("Basophils")).toBe("/parameters/basophils");
  });
});
