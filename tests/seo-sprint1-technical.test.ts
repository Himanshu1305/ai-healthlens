/**
 * tests/seo-sprint1-technical.test.ts — SEO Sprint 1 (Phase E): schema shapes,
 * sitemap coverage of every new page, and that every internal link added in the
 * sprint resolves to a real page.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
import { webPage, medicalDevice, medicalTest, breadcrumbList } from "@/lib/seo/jsonld";
import { getParameterPage, getParameterPageByCanonical } from "@/content/parameters/data";
import { PARAMETER_TOOL_LINKS } from "@/content/parameters/tool-links";
import { specialtyForSystem } from "@/lib/seo/specialty";
import { SYSTEM_SLUGS } from "@/content/systems/taxonomy";
import { MCV_ARTICLE } from "@/content/blog/mcv";
import { MCH_ARTICLE } from "@/content/blog/mch";
import { TSH_ARTICLE } from "@/content/blog/tsh";
import { HEMOGLOBIN_ARTICLE } from "@/content/blog/hemoglobin";
import { WBC_ARTICLE } from "@/content/blog/wbc";
import { PLATELETS_ARTICLE } from "@/content/blog/platelets";
import { CREATININE_ARTICLE } from "@/content/blog/creatinine";
import { findArticleBySlug } from "@/content/learn/articles";
import { publishedUnderstandPages } from "@/content/understand/data";
import { publishedFoodHubs } from "@/content/foods/data";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\s+/g, " ");
const urls = sitemap().map((e) => e.url);
const has = (path: string) => urls.some((u) => u.endsWith(path));

describe("sitemap lists every page added in SEO Sprint 1", () => {
  it.each([
    "/calculators/egfr",
    "/calculators/cholesterol-ratio",
    "/blog/tsh-blood-test",
    "/blog/hemoglobin-blood-test",
    "/blog/wbc-blood-test",
    "/blog/platelet-count-blood-test",
    "/blog/creatinine-blood-test",
    "/annual-blood-test-review",
    "/understand/alt-vs-ast",
    "/learn/understanding-results/ferritin-blood-test-low-ferritin-meaning",
    "/learn/understanding-results/d-dimer-blood-test-elevated-meaning",
  ])("%s", (path) => {
    expect(has(path)).toBe(true);
  });
  it("has no duplicate URLs", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });
});

describe("schema builders", () => {
  const url = "https://example.test/x";
  it.each([
    ["webPage", webPage({ name: "N", description: "D", url })],
    ["medicalDevice", medicalDevice({ name: "N", description: "D", url })],
  ])("%s carries @context, @type, name, description and url", (_n, node) => {
    const o = node as Record<string, unknown>;
    expect(o["@context"]).toBe("https://schema.org");
    expect(typeof o["@type"]).toBe("string");
    expect(o.name).toBe("N");
    expect(o.description).toBe("D");
    expect(o.url).toBe(url);
  });
  it("medicalTest never diagnoses and keeps the standing range string", () => {
    const o = medicalTest({ name: "TSH", relevantSpecialty: "Endocrinology" }) as Record<string, unknown>;
    expect(o.usedToDiagnose).toEqual([]);
    expect(String(o.normalRange)).toMatch(/lab report/i);
  });
  it("breadcrumbList numbers positions from 1", () => {
    const o = breadcrumbList([{ name: "A", url: "a" }, { name: "B", url: "b" }]) as { itemListElement: { position: number }[] };
    expect(o.itemListElement.map((i) => i.position)).toEqual([1, 2]);
  });
  it("every body system maps to a specialty", () => {
    for (const s of SYSTEM_SLUGS) expect(specialtyForSystem(s)).not.toBe("General practice");
  });
});

describe("schema wiring", () => {
  it("every parameter page emits a MedicalTest node and a breadcrumb", () => {
    const src = read("app/parameters/[slug]/page.tsx");
    expect(src).toMatch(/medicalTest\(\{ name: p\.canonical/);
    expect(src).toContain("breadcrumbList(");
    expect(src).toContain("medicalWebPage(");
  });
  it("learn articles emit a breadcrumb; blog articles emit FAQ + breadcrumb", () => {
    expect(read("app/learn/[category]/[slug]/page.tsx")).toContain("breadcrumbList(");
    const view = read("app/blog/_components/BlogArticleView.tsx");
    expect(view).toContain("faqPage(");
    expect(view).toContain("breadcrumbList(");
    expect(view).toContain("medicalTest(");
  });
  it("the TSH article declares MedicalTest schema", () => {
    expect(TSH_ARTICLE.medicalTest?.specialty).toBe("Endocrinology");
  });
});

describe("internal links resolve to real pages", () => {
  const known = {
    understand: new Set(publishedUnderstandPages().map((p) => p.slug)),
    foods: new Set(publishedFoodHubs().map((h) => h.slug)),
    blog: new Set([MCV_ARTICLE, MCH_ARTICLE, TSH_ARTICLE, HEMOGLOBIN_ARTICLE, WBC_ARTICLE, PLATELETS_ARTICLE, CREATININE_ARTICLE].map((a) => a.slug)),
  };
  function resolves(href: string): boolean {
    let m: RegExpMatchArray | null;
    if ((m = href.match(/^\/parameters\/([^/]+)$/))) return getParameterPage(m[1]) !== null;
    if ((m = href.match(/^\/understand\/([^/]+)$/))) return known.understand.has(m[1]);
    if ((m = href.match(/^\/foods\/([^/]+)$/))) return known.foods.has(m[1]);
    if ((m = href.match(/^\/blog\/([^/]+)$/))) return known.blog.has(m[1]);
    if ((m = href.match(/^\/learn\/([^/]+)\/([^/]+)$/))) return findArticleBySlug(m[2])?.category === m[1];
    if ((m = href.match(/^\/calculators\/([^/]+)$/))) return ["a1c", "egfr", "cholesterol-ratio"].includes(m[1]);
    return ["/upload", "/enter-results"].includes(href);
  }
  it("blog relatedLinks and parameter links", () => {
    for (const a of [MCV_ARTICLE, MCH_ARTICLE, TSH_ARTICLE, HEMOGLOBIN_ARTICLE, WBC_ARTICLE, PLATELETS_ARTICLE, CREATININE_ARTICLE]) {
      expect(a.parameter, a.slug).toBeTruthy();
      for (const l of [a.parameter!, ...(a.relatedLinks ?? [])]) expect(resolves(l.href), `${a.slug} → ${l.href}`).toBe(true);
    }
    const hrefs = (a: { relatedLinks?: { href: string }[] }) => (a.relatedLinks ?? []).map((l) => l.href);
    expect(hrefs(TSH_ARTICLE)).toEqual(expect.arrayContaining(["/parameters/total-t3", "/parameters/total-t4", "/parameters/free-t4-ft4"]));
    expect(hrefs(MCV_ARTICLE)).toEqual(expect.arrayContaining(["/parameters/vitamin-b12", "/parameters/folate", "/parameters/serum-iron"]));
  });
  it("parameter → tool/guide links point at real pages for real parameters", () => {
    for (const [canonical, links] of Object.entries(PARAMETER_TOOL_LINKS)) {
      expect(getParameterPageByCanonical(canonical), canonical).not.toBeNull();
      for (const l of links) expect(resolves(l.href), `${canonical} → ${l.href}`).toBe(true);
    }
  });
  it("ferritin and D-dimer parameter pages link to their new articles", () => {
    expect(getParameterPage("ferritin")?.relatedArticleSlugs).toContain("ferritin-blood-test-low-ferritin-meaning");
    expect(getParameterPage("d-dimer")?.relatedArticleSlugs).toContain("d-dimer-blood-test-elevated-meaning");
  });
  it("the new learn articles link to the parameter and food pages the brief names", () => {
    const f = findArticleBySlug("ferritin-blood-test-low-ferritin-meaning")!.content;
    for (const h of ["/parameters/serum-iron", "/parameters/hemoglobin", "/foods/iron-rich-foods"]) expect(f).toContain(`href="${h}"`);
    const d = findArticleBySlug("d-dimer-blood-test-elevated-meaning")!.content;
    for (const h of ["/parameters/inr", "/parameters/aptt", "/parameters/pt-prothrombin-time"]) expect(d).toContain(`href="${h}"`);
  });
  it("CBC and kidney guides cross-link (platelet slug is locked by the WBC guide)", () => {
    const hrefs = (a: { relatedLinks?: { href: string }[] }) => (a.relatedLinks ?? []).map((l) => l.href);
    expect(PLATELETS_ARTICLE.slug).toBe("platelet-count-blood-test");
    expect(hrefs(WBC_ARTICLE)).toContain("/blog/platelet-count-blood-test");
    expect(hrefs(PLATELETS_ARTICLE)).toContain("/blog/wbc-blood-test");
    expect(hrefs(CREATININE_ARTICLE)).toEqual(expect.arrayContaining(["/calculators/egfr", "/parameters/egfr"]));
    expect(HEMOGLOBIN_ARTICLE.medicalTest?.specialty).toBe("Haematology");
    expect(CREATININE_ARTICLE.medicalTest?.specialty).toBe("Nephrology");
  });
  it("blog body renderer supports tables and numbered lists", () => {
    const view = read("app/blog/_components/BlogArticleView.tsx");
    expect(view).toContain("<table");
    expect(view).toContain("<ol");
  });
  it("blog articles carry the /enter-results upload CTA", () => {
    expect(read("app/blog/_components/BlogArticleView.tsx")).toContain('href="/enter-results"');
  });
});

describe("llms.txt covers the new pages (E.4)", () => {
  const llms = readFileSync(join(process.cwd(), "public/llms.txt"), "utf8");
  it.each([
    "/calculators/egfr",
    "/calculators/cholesterol-ratio",
    "/blog/tsh-blood-test",
    "/annual-blood-test-review",
    "/understand/alt-vs-ast",
    "/meera",
    "/learn/understanding-results/ferritin-blood-test-low-ferritin-meaning",
    "/learn/understanding-results/d-dimer-blood-test-elevated-meaning",
  ])("%s", (path) => {
    expect(llms).toContain(path);
  });
});
