import { describe, it, expect } from "vitest";
import {
  PARAMETER_PAGES,
  PANELS,
  getParameterPage,
  getParametersByPanel,
  getPanelPillar,
  ALL_PANEL_SLUGS,
} from "@/content/parameters/data";
import { PARAMETER_CANONICALS } from "@/lib/parameters/catalog";
import { faqPage, breadcrumbList, medicalWebPage } from "@/lib/seo/jsonld";
import sitemap from "@/app/sitemap";

const PANEL_KEYS = new Set(PANELS.map((p) => p.key));
const BANNED =
  /\b(diagnose|cure|treat|screen for|detect disease|AI doctor|medically reviewed|doctor-approved)\b/i;

function pageText(p: (typeof PARAMETER_PAGES)[number]): string {
  return [
    p.title,
    p.metaDescription,
    p.whatItIs,
    p.whyTested,
    p.highMeans,
    p.lowMeans,
    p.normalRange.india,
    p.normalRange.global,
    p.indiaContext ?? "",
    ...p.factorsAffecting,
    ...p.questionGroups.flatMap((g) => g.questions),
    ...p.faqs.flatMap((f) => [f.q, f.a]),
  ].join(" ");
}

describe("phase 2 — parameters (positive)", () => {
  it("has ≥150 parameters", () => {
    expect(PARAMETER_PAGES.length).toBeGreaterThanOrEqual(150);
  });
  it("every parameter has ≥1 named source", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.sources.length).toBeGreaterThanOrEqual(1);
      expect(p.sources[0].body.trim().length).toBeGreaterThan(0);
    }
  });
  it("every parameter has ≥4 FAQ entries", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.faqs.length).toBeGreaterThanOrEqual(4);
    }
  });
  it("every parameter belongs to a valid panel and links to it", () => {
    for (const p of PARAMETER_PAGES) {
      expect(PANEL_KEYS.has(p.panel)).toBe(true);
      expect(p.panels).toContain(p.panel);
    }
  });
  it("every pipeline canonical still has a page", () => {
    for (const c of PARAMETER_CANONICALS) {
      expect(getParameterPage(slugFor(c))?.canonical ?? null).not.toBeNull();
    }
  });
  it("key pages resolve", () => {
    expect(getParameterPage("hemoglobin")?.canonical).toBe("Hemoglobin");
    expect(getParameterPage("hba1c")?.canonical).toBe("HbA1c");
    expect(getParameterPage("ldl-cholesterol")?.canonical).toBe("LDL Cholesterol");
    expect(getParameterPage("tsh")?.canonical).toBe("TSH");
    expect(getPanelPillar("lipid")?.def.name).toBe("Lipid Profile");
  });
  it("every panel page lists all its parameters", () => {
    for (const slug of ALL_PANEL_SLUGS) {
      const pillar = getPanelPillar(slug)!;
      const expected = getParametersByPanel(pillar.def.key).map((m) => m.slug).sort();
      const got = pillar.members.map((m) => m.slug).sort();
      expect(got).toEqual(expected);
      expect(pillar.members.length).toBeGreaterThan(0);
    }
  });
  it("JSON-LD builders produce valid, parseable schema for each type", () => {
    const p = getParameterPage("hemoglobin")!;
    const faq = faqPage(p.faqs);
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(4);
    const mwp = medicalWebPage({
      name: p.title,
      description: p.metaDescription,
      url: "https://x/y",
      aboutName: p.canonical,
    });
    expect(mwp["@type"]).toBe("MedicalWebPage");
    const bc = breadcrumbList([{ name: "Home", url: "https://x/" }]);
    expect(bc["@type"]).toBe("BreadcrumbList");
    // round-trips through JSON
    expect(() => JSON.parse(JSON.stringify([faq, mwp, bc]))).not.toThrow();
  });
});

describe("phase 2 — parameters (negative)", () => {
  const urls = sitemap().map((e) => e.url);
  it("sitemap contains every indexable parameter and panel URL", () => {
    // NIGHT23 Group D — reviewPending (noindex) tumour markers are excluded from
    // the sitemap by design; every other parameter page must still appear.
    for (const p of PARAMETER_PAGES.filter((p) => !p.reviewPending)) {
      expect(urls.some((u) => u.endsWith(`/parameters/${p.slug}`))).toBe(true);
    }
    for (const slug of ALL_PANEL_SLUGS) {
      expect(urls.some((u) => u.endsWith(`/parameters/panels/${slug}`))).toBe(true);
    }
  });
  it("no source is attributed to the IMA", () => {
    for (const p of PARAMETER_PAGES) {
      for (const s of p.sources) {
        expect(/\b(IMA|Indian Medical Association)\b/.test(s.body + " " + s.detail)).toBe(false);
      }
    }
  });
  it("no page contains banned marketing/diagnostic terms", () => {
    for (const p of PARAMETER_PAGES) {
      const m = pageText(p).match(BANNED);
      expect(m, `${p.slug}: ${m?.[0]}`).toBeNull();
    }
  });
  it("no duplicate slugs exist", () => {
    const slugs = PARAMETER_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
  it("unknown slug → null (route renders 404)", () => {
    expect(getParameterPage("not-a-real-thing")).toBeNull();
  });
});

describe("phase 2 — parameters (edge)", () => {
  it("a parameter with no India-specific range shows the honest statement, not a number", () => {
    const noIndia = PARAMETER_PAGES.filter((p) => !p.hasIndiaRange);
    expect(noIndia.length).toBeGreaterThan(0);
    for (const p of noIndia) {
      expect(p.normalRange.india).toMatch(/No India-specific national reference interval/);
    }
  });
  it("special characters in a name produce a clean slug", () => {
    expect(getParameterPage("alt-sgpt")?.canonical).toBe("ALT (SGPT)");
    expect(getParameterPage("vitamin-d-25-oh")?.canonical).toBe("Vitamin D (25-OH)");
    for (const p of PARAMETER_PAGES) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });
  it("a multi-panel parameter (ESR) appears in both panels with a single page", () => {
    const cbc = getParametersByPanel("cbc").map((m) => m.canonical);
    const infl = getParametersByPanel("inflammation").map((m) => m.canonical);
    expect(cbc).toContain("ESR");
    expect(infl).toContain("ESR");
    expect(PARAMETER_PAGES.filter((p) => p.canonical === "ESR")).toHaveLength(1);
  });
});

// local helper mirroring the catalog slugifier for the pipeline-canonical check
function slugFor(canonical: string): string {
  return canonical
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
