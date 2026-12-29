/**
 * tests/calculators-sprint2.test.ts — SEO Sprint 2. BMI, HOMA-IR, anion gap and
 * corrected calcium maths, plus page contracts (schema, index, sitemap) and the
 * breadcrumb JSON-LD added to static pages.
 */
import { homepageSource } from "./_homepage";
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  bmi,
  bmiBandAsian,
  bmiBandWho,
  feetInchesToCm,
  poundsToKg,
  homaIr,
  homaBand,
  anionGap,
  albuminCorrectedAnionGap,
  anionGapBand,
  correctedCalcium,
  calciumToMgDl,
  albuminToGdl,
  calciumBand,
} from "@/lib/calculators/simple";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\s+/g, " ");

describe("BMI", () => {
  it("computes kg/m²", () => {
    expect(bmi(68, 165)).toBeCloseTo(24.98, 2);
    expect(bmi(0, 165)).toBeNaN();
  });
  it("converts imperial units", () => {
    expect(feetInchesToCm(5, 6)).toBeCloseTo(167.64, 2);
    expect(poundsToKg(150)).toBeCloseTo(68.04, 2);
  });
  it("uses lower Asian cut-offs than WHO", () => {
    expect(bmiBandAsian(22.9).key).toBe("normal");
    expect(bmiBandAsian(23).key).toBe("over");
    expect(bmiBandAsian(25).key).toBe("obese");
    expect(bmiBandWho(24.9).key).toBe("normal");
    expect(bmiBandWho(25).key).toBe("over");
    expect(bmiBandWho(30).key).toBe("obese");
    expect(bmiBandAsian(18.4).key).toBe("under");
  });
});

describe("HOMA-IR", () => {
  it("matches the Matthews formula in both units", () => {
    // 90 mg/dL × 10 / 405 ≈ 2.22; mmol form (5.0 × 10 / 22.5) ≈ 2.22
    expect(homaIr(90, "mgdl", 10)).toBeCloseTo(2.22, 1);
    expect(homaIr(5.0, "mmol", 10)).toBeCloseTo(2.22, 2);
    expect(homaIr(0, "mgdl", 10)).toBeNaN();
  });
  it("bands", () => {
    expect(homaBand(1.9).key).toBe("typical");
    expect(homaBand(2.0).key).toBe("borderline");
    expect(homaBand(2.5).key).toBe("borderline");
    expect(homaBand(2.6).key).toBe("resistant");
  });
});

describe("anion gap", () => {
  it("computes with and without potassium", () => {
    expect(anionGap(140, 104, 24)).toBe(12);
    expect(anionGap(140, 104, 24, 4)).toBe(16);
    expect(anionGap(0, 104, 24)).toBeNaN();
  });
  it("corrects for albumin", () => {
    expect(albuminCorrectedAnionGap(12, 3.0)).toBe(14.5);
    expect(albuminCorrectedAnionGap(12, 4.0)).toBe(12);
  });
  it("bands depend on whether potassium is used", () => {
    expect(anionGapBand(12, false).key).toBe("normal");
    expect(anionGapBand(13, false).key).toBe("high");
    expect(anionGapBand(13, true).key).toBe("normal");
    expect(anionGapBand(7, false).key).toBe("low");
  });
});

describe("corrected calcium", () => {
  it("applies the Payne correction", () => {
    expect(correctedCalcium(8.0, 3.0)).toBeCloseTo(8.8, 5);
    expect(correctedCalcium(9.0, 4.0)).toBeCloseTo(9.0, 5);
    expect(correctedCalcium(9.0, 0)).toBeNaN();
  });
  it("converts units", () => {
    expect(calciumToMgDl(2.5, "mmol")).toBeCloseTo(10.02, 2);
    expect(albuminToGdl(32, "gl")).toBe(3.2);
  });
  it("bands", () => {
    expect(calciumBand(8.4).key).toBe("low");
    expect(calciumBand(9.5).key).toBe("normal");
    expect(calciumBand(10.3).key).toBe("high");
  });
});

describe("sprint-2 calculator pages", () => {
  const slugs = ["bmi", "homa-ir", "anion-gap", "corrected-calcium"];
  const shell = read("components/CalculatorPageShell.tsx");
  it("the shared shell emits MedicalWebPage + MedicalDevice + FAQ + breadcrumb and a disclaimer + CTA", () => {
    for (const s of ["medicalWebPage(", "medicalDevice(", "faqPage(", "breadcrumbList(", 'data-testid="calculator-disclaimer"', 'data-testid="calculator-cta"'])
      expect(shell).toContain(s);
  });
  it("every page uses the shell, has a disclaimer that defers to a doctor, and is registered", () => {
    const index = read("app/calculators/page.tsx") + read("lib/calculators/registry.ts");
    const sitemap = read("app/sitemap.ts");
    for (const slug of slugs) {
      const src = read(`app/calculators/${slug}/page.tsx`);
      expect(src).toContain("<CalculatorPageShell");
      expect(src).toContain("Talk to your doctor about your result.");
      expect(index).toContain(`slug: "${slug}"`);
      expect(sitemap).toContain(`/calculators/${slug}`);
    }
  });
});

describe("breadcrumb JSON-LD on static pages", () => {
  it.each([
    "app/(marketing)/security/page.tsx",
    "app/(marketing)/why-readmyreport/page.tsx",
    "app/how-it-works/page.tsx",
    "app/learn/page.tsx",
    "app/understand/page.tsx",
  ])("%s", (p) => {
    expect(read(p)).toContain("<BreadcrumbJsonLd");
  });
  it("the component emits a BreadcrumbList starting at Home", () => {
    const src = read("components/BreadcrumbJsonLd.tsx");
    expect(src).toContain("breadcrumbList(");
    expect(src).toContain('name: "Home"');
  });
});

describe("internal links to guides and calculators", () => {
  it("the homepage and /learn hub render the guides-and-tools block", () => {
    // Dec 2026 orbit homepage — calculators are a section of their own and the
    // blog guides are listed in the test library (ExploreLinks).
    const home = homepageSource();
    expect(home).toContain("CALCULATORS");
    expect(home).toContain("<ExploreLinks ");
    expect(read("components/home/ExploreLinks.tsx")).toContain("BLOG_ARTICLES.map");
    expect(read("app/learn/page.tsx")).toContain("<GuidesAndToolsLinks");
  });
  it("the block lists every blog article and every calculator from the registries", () => {
    const src = read("components/GuidesAndToolsLinks.tsx");
    expect(src).toContain("BLOG_ARTICLES.map(");
    expect(src).toContain("CALCULATORS.map(");
  });
});
