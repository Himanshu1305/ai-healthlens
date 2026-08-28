/**
 * Content V2 — Phase 6: age/sex/life-stage ranges, only where a citable source
 * gives different ranges by group. Rendered as a real <table> with <th>.
 * Never invent a stratified range — most parameters correctly have no section.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PARAMETER_PAGES, getParameterPageByCanonical } from "@/content/parameters/data";

const pageSrc = readFileSync(
  join(process.cwd(), "app/parameters/[slug]/page.tsx"),
  "utf8",
);

function groupParams() {
  return PARAMETER_PAGES.filter((p) => p.groupRanges && p.groupRanges.length);
}

describe("contentv2 phase 6 — group ranges (positive)", () => {
  it("haemoglobin has sex-specific ranges with a WHO citation", () => {
    const hb = getParameterPageByCanonical("Hemoglobin")!;
    expect(hb.groupRanges?.length).toBeGreaterThanOrEqual(2);
    const groups = hb.groupRanges!.map((g) => g.group.toLowerCase());
    expect(groups.some((g) => g.includes("men"))).toBe(true);
    expect(groups.some((g) => g.includes("women"))).toBe(true);
    for (const g of hb.groupRanges!) expect(g.source.body).toMatch(/WHO/i);
  });

  it("calcium has a pregnancy range", () => {
    const ca = getParameterPageByCanonical("Calcium")!;
    expect(ca.groupRanges?.some((g) => /pregnan/i.test(g.group))).toBe(true);
  });

  it("TSH has life-stage/age-adjusted ranges with an ATA citation", () => {
    const tsh = getParameterPageByCanonical("TSH")!;
    expect(tsh.groupRanges?.length).toBeGreaterThanOrEqual(3);
    for (const g of tsh.groupRanges!) expect(g.source.body).toMatch(/ATA/i);
  });

  it("group ranges render in a real <table> with <th> in a scroll container", () => {
    // The page renders p.groupRanges as a semantic table.
    expect(pageSrc).toMatch(/group-ranges/);
    expect(pageSrc).toMatch(/<table/);
    expect(pageSrc).toMatch(/<th/);
    expect(pageSrc).toMatch(/overflow-x-auto/);
  });
});

describe("contentv2 phase 6 — group ranges (negative)", () => {
  it("every groupRanges entry has a citation body (across all)", () => {
    for (const p of groupParams())
      for (const g of p.groupRanges!)
        expect(g.source.body?.trim().length, `${p.canonical} ${g.group}`).toBeGreaterThan(0);
  });

  it("haemoglobin ranges match the WHO thresholds (not invented)", () => {
    const hb = getParameterPageByCanonical("Hemoglobin")!;
    const byGroup = Object.fromEntries(hb.groupRanges!.map((g) => [g.group.toLowerCase(), g.range]));
    // WHO 2011: men 13.0, non-pregnant women 12.0, pregnant 11.0 g/dL.
    expect(byGroup["men"]).toMatch(/13\.0/);
    expect(Object.entries(byGroup).find(([k]) => k.includes("non-pregnant"))?.[1]).toMatch(/12\.0/);
    expect(Object.entries(byGroup).find(([k]) => k.includes("pregnant") && !k.includes("non"))?.[1]).toMatch(
      /11\.0/,
    );
  });

  it("parameters without published stratification have NO group ranges", () => {
    for (const name of ["MCV", "LDL Cholesterol", "Sodium", "ALT (SGPT)"]) {
      expect(getParameterPageByCanonical(name)!.groupRanges).toBeUndefined();
    }
  });

  it("group ranges are selective (a small minority of parameters)", () => {
    expect(groupParams().length).toBeGreaterThan(2);
    expect(groupParams().length).toBeLessThan(20);
  });
});

describe("contentv2 phase 6 — group ranges (edge)", () => {
  it("a pregnancy-only parameter renders a single row", () => {
    const ca = getParameterPageByCanonical("Calcium")!;
    expect(ca.groupRanges!.length).toBe(1);
    expect(ca.groupRanges![0].group).toMatch(/pregnan/i);
  });

  it("non-ASCII characters in ranges (en dash) are preserved", () => {
    const cr = getParameterPageByCanonical("Creatinine")!;
    expect(cr.groupRanges!.some((g) => g.range.includes("–"))).toBe(true); // en dash, not hyphen
  });
});
