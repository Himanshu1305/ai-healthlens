/**
 * tests/fix-downstream-dupfix.test.ts — Duplication fix, Phase 4: the downstream
 * sweep. Confirms the consumers of the changed content + deduplicated rows still
 * hold: SEO meta, JSON-LD, the search index, results summary arithmetic, the
 * dashboard flag count, and the comparison view.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PARAMETER_PAGES, getParameterPage } from "@/content/parameters/data";
import { filterEntries } from "@/lib/search/filter";
import { faqPage, medicalWebPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import { computeSummary, summaryAccountsForAll, type ParamLike } from "@/lib/results/summary";
import { buildReportCard, type CardParam } from "@/lib/dashboard/report-card";
import { buildComparison, type CompareReportInput } from "@/lib/compare/build";

describe("dupfix downstream (positive)", () => {
  it("every parameter meta is unique, 120–155 chars, and carries the primary keyword", () => {
    const metas = PARAMETER_PAGES.map((p) => p.metaDescription);
    expect(new Set(metas).size, "meta descriptions unique").toBe(metas.length);
    for (const p of PARAMETER_PAGES) {
      expect(p.metaDescription.length, `${p.slug} meta length`).toBeGreaterThanOrEqual(120);
      expect(p.metaDescription.length, `${p.slug} meta length`).toBeLessThanOrEqual(155);
      const tok = p.primaryKeyword.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3)[0];
      if (tok) expect(p.metaDescription.toLowerCase(), `${p.slug} keyword in meta`).toContain(tok);
    }
  });

  it("JSON-LD is valid and carries required @types on spot-checked pages", () => {
    for (const slug of ["hba1c", "hemoglobin", "ldl-cholesterol", "tsh", "alt-sgpt"]) {
      const p = getParameterPage(slug)!;
      const str = jsonLdString(
        medicalWebPage({ name: p.title, description: p.metaDescription, url: `https://x/parameters/${p.slug}`, aboutName: p.canonical }),
        faqPage(p.faqs),
        breadcrumbList([{ name: "Home", url: "https://x/" }, { name: p.canonical, url: `https://x/parameters/${p.slug}` }]),
      );
      const arr = JSON.parse(str) as Array<Record<string, unknown>>;
      const types = arr.map((o) => o["@type"]);
      expect(types, slug).toContain("FAQPage");
      expect(types, slug).toContain("MedicalWebPage");
      expect(types, slug).toContain("BreadcrumbList");
    }
  });

  it("the search index resolves the synonym cases (Hb → Hemoglobin, SGPT → ALT)", () => {
    const idx = JSON.parse(readFileSync(join(process.cwd(), "public/search-index.json"), "utf8"));
    const hb = filterEntries(idx, "Hb").map((e) => e.title);
    expect(hb, "Hemoglobin resolves for Hb").toContain("Hemoglobin");
    const sgpt = filterEntries(idx, "SGPT").map((e) => e.title);
    expect(sgpt[0], "SGPT resolves to ALT (SGPT)").toBe("ALT (SGPT)");
  });

  it("the dashboard flag count matches the stored (deduplicated) rows", () => {
    // The cleaned report 0700951d: 6 flagged among its 29 rows.
    const flags = [
      "high", "normal", "normal",
      "borderline_low", "low", "borderline_high", "high", "high",
      ...Array(21).fill("normal"),
      "unparsed",
    ];
    const params: CardParam[] = flags.map((flag, i) => ({
      canonical: `P${i}`, value: 1, unit: "x", flag, refLow: 0, refHigh: 100,
    }));
    const vm = buildReportCard(
      { id: "R", status: "complete", created_at: "2026-08-26", report_date: null, lab_name: null, panel_summary: [] },
      params,
    );
    expect(vm.flags.count).toBe(6);
    expect(vm.flags.unreadable).toBe(false);
  });
});

describe("dupfix downstream (negative)", () => {
  it("no parameter page lost its FAQ block (≥4) or Sources (≥1) during the rewrite", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.faqs.length, `${p.slug} FAQ`).toBeGreaterThanOrEqual(4);
      expect(p.sources.length, `${p.slug} Sources`).toBeGreaterThan(0);
    }
  });

  it("the search index has only real content entries and no duplicate slugs", () => {
    const idx = JSON.parse(readFileSync(join(process.cwd(), "public/search-index.json"), "utf8")) as Array<{
      slug: string; type: string;
    }>;
    const paramSlugs = new Set(PARAMETER_PAGES.map((p) => `/parameters/${p.slug}`));
    for (const e of idx) {
      if (e.type !== "parameter") continue;
      expect(paramSlugs.has(e.slug), `stale search entry ${e.slug}`).toBe(true);
    }
    const slugs = idx.map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("dupfix downstream (edge)", () => {
  it("a report reduced from 32 to 29 rows renders its summary correctly (buckets sum)", () => {
    const params: ParamLike[] = Array.from({ length: 29 }, (_, i) => ({
      canonical: `P${i}`,
      value: 10,
      unit: "x",
      refLow: 0,
      refHigh: i === 28 ? 0 : 100, // last row has no usable range → uncomparable
      flag: i === 0 ? "high" : i === 28 ? "unparsed" : "normal",
    }));
    const summary = computeSummary(params);
    expect(summary.total).toBe(29);
    expect(summaryAccountsForAll(summary)).toBe(true);
  });

  it("the comparison view handles a report that lost rows since the last render", () => {
    const older: CompareReportInput = {
      id: "old", report_date: "2026-01-01", created_at: "2026-01-01",
      params: [
        { canonical: "HbA1c", category: "diabetes", value: 7.1, unit: "%", flag: "high" },
        { canonical: "Hemoglobin", category: "cbc", value: 14, unit: "g/dL", flag: "normal" },
      ],
    };
    const newer: CompareReportInput = {
      id: "new", report_date: "2026-06-01", created_at: "2026-06-01",
      params: [{ canonical: "HbA1c", category: "diabetes", value: 6.9, unit: "%", flag: "high" }],
    };
    const cmp = buildComparison([newer, older]);
    expect(cmp.enough).toBe(true);
    expect(cmp.reportCount).toBe(2);
    const hbRow = cmp.groups.flatMap((g) => g.rows).find((r) => r.canonical === "Hemoglobin");
    expect(hbRow, "Hemoglobin row present").toBeTruthy();
    expect(hbRow!.cells[0].display).toBe("—"); // newest column missing → em dash, not a crash
  });
});
