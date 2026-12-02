/**
 * tests/seo-sprint1-calculators.test.ts — SEO Sprint 1 (Phase B). The eGFR and
 * cholesterol-ratio maths, plus the page-level contracts (disclaimer, schema,
 * registration on the index and in the sitemap).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ckdEpi2021, egfrStage, creatinineToMgDl } from "@/lib/calculators/egfr";
import { lipidRatios, tcHdlBand, ldlHdlBand } from "@/lib/calculators/cholesterol";

// Collapse whitespace so JSX line wraps never split an asserted sentence.
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\s+/g, " ");

describe("CKD-EPI 2021 eGFR", () => {
  it("matches published reference values", () => {
    // 50-year-old female, creatinine 1.0 mg/dL → ~69 (hand-computed from the equation).
    expect(Math.round(ckdEpi2021(1.0, 50, "female"))).toBe(69);
    // 40-year-old male, creatinine 1.0 mg/dL → ~98 (97.6).
    expect(Math.round(ckdEpi2021(1.0, 40, "male"))).toBe(98);
  });
  it("is lower for a higher creatinine and for older age", () => {
    expect(ckdEpi2021(2.0, 50, "male")).toBeLessThan(ckdEpi2021(1.0, 50, "male"));
    expect(ckdEpi2021(1.0, 80, "female")).toBeLessThan(ckdEpi2021(1.0, 30, "female"));
  });
  it("converts µmol/L to mg/dL", () => {
    expect(creatinineToMgDl(88.4, "umol")).toBeCloseTo(1.0, 5);
    expect(creatinineToMgDl(1.2, "mgdl")).toBe(1.2);
  });
  it("returns NaN for invalid input", () => {
    expect(ckdEpi2021(0, 40, "male")).toBeNaN();
  });
  it("assigns KDIGO stages at the boundaries", () => {
    expect(egfrStage(90).stage).toBe("G1");
    expect(egfrStage(89.9).stage).toBe("G2");
    expect(egfrStage(60).stage).toBe("G2");
    expect(egfrStage(59).stage).toBe("G3a");
    expect(egfrStage(45).stage).toBe("G3a");
    expect(egfrStage(44).stage).toBe("G3b");
    expect(egfrStage(30).stage).toBe("G3b");
    expect(egfrStage(29).stage).toBe("G4");
    expect(egfrStage(15).stage).toBe("G4");
    expect(egfrStage(14).stage).toBe("G5");
  });
});

describe("cholesterol ratios", () => {
  it("bands the TC/HDL ratio", () => {
    expect(tcHdlBand(3.4)).toBe("optimal");
    expect(tcHdlBand(3.5)).toBe("borderline");
    expect(tcHdlBand(5.0)).toBe("borderline");
    expect(tcHdlBand(5.1)).toBe("high");
  });
  it("bands the LDL/HDL ratio", () => {
    expect(ldlHdlBand(1.9)).toBe("optimal");
    expect(ldlHdlBand(2.0)).toBe("borderline");
    expect(ldlHdlBand(3.0)).toBe("borderline");
    expect(ldlHdlBand(3.1)).toBe("high");
  });
  it("computes ratios and non-HDL (only when triglycerides are entered)", () => {
    const r = lipidRatios({ total: 200, hdl: 50, ldl: 120, triglycerides: 150 });
    expect(r.tcHdl).toBe(4);
    expect(r.ldlHdl).toBe(2.4);
    expect(r.nonHdl).toBe(150);
    expect(lipidRatios({ total: 200, hdl: 50, ldl: 120 }).nonHdl).toBeNull();
  });
  it("returns null ratios for missing or zero inputs", () => {
    const r = lipidRatios({ total: NaN, hdl: 0, ldl: NaN });
    expect(r.tcHdl).toBeNull();
    expect(r.ldlHdl).toBeNull();
  });
});

describe("calculator pages", () => {
  const egfr = read("app/calculators/egfr/page.tsx");
  const chol = read("app/calculators/cholesterol-ratio/page.tsx");
  const index = read("app/calculators/page.tsx") + read("lib/calculators/registry.ts");
  const sitemap = read("app/sitemap.ts");

  it("carry MedicalWebPage + MedicalDevice + FAQ + breadcrumb schema", () => {
    for (const src of [egfr, chol]) {
      expect(src).toContain("medicalWebPage(");
      expect(src).toContain("medicalDevice(");
      expect(src).toContain("faqPage(");
      expect(src).toContain("breadcrumbList(");
    }
  });
  it("keep the required disclaimers and CTAs", () => {
    expect(egfr).toContain("This calculator uses the CKD-EPI 2021 formula.");
    expect(egfr).toContain("Talk to your doctor about your result.");
    expect(egfr).toContain("Upload your blood test report to see all your kidney markers together");
    expect(chol).toContain("These ratios are reference tools.");
    expect(chol).toContain("Your doctor considers your full history alongside any single marker.");
  });
  it("link to real parameter pages", () => {
    expect(egfr).toContain("/parameters/creatinine");
    expect(egfr).toContain("/parameters/urea");
    for (const slug of ["total-cholesterol", "ldl-cholesterol", "hdl-cholesterol"])
      expect(chol).toContain(`/parameters/${slug}`);
  });
  it("are registered on the index and in the sitemap", () => {
    for (const slug of ["egfr", "cholesterol-ratio"]) {
      expect(index).toContain(`slug: "${slug}"`);
      expect(sitemap).toContain(`/calculators/${slug}`);
    }
  });
});
