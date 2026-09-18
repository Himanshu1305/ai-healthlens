/**
 * tests/session2-internal-links.test.ts — Session 2 Task 8. The related-network
 * for a parameter page: read-together parameters, relevant patterns and relevant
 * conditions — all resolving, no broken links.
 */
import { describe, it, expect } from "vitest";
import {
  relatedNetworkFor,
  readTogetherForParam,
  patternsForParamSlug,
  conditionsForParamSlug,
} from "@/lib/parameters/related-network";
import { getParameterPage } from "@/content/parameters/data";
import { getPatternPage } from "@/content/patterns/data";
import { getConditionPage } from "@/content/conditions/data";

describe("Task 8 — internal linking network", () => {
  it("haemoglobin links to ferritin and MCV (read together), a pattern, and the anaemia condition", () => {
    const net = relatedNetworkFor("Hemoglobin", "hemoglobin");
    const rt = net.readTogether.map((l) => l.href);
    expect(rt).toContain("/parameters/ferritin");
    expect(rt).toContain("/parameters/mcv");
    expect(net.patterns.map((l) => l.href)).toContain("/patterns/low-hemoglobin-low-mcv");
    expect(net.conditions.map((l) => l.href)).toContain("/conditions/anaemia");
  });

  it("read-together is capped at 5 and excludes the parameter itself", () => {
    for (const slug of ["hemoglobin", "hba1c", "tsh", "creatinine", "ferritin"]) {
      const p = getParameterPage(slug)!;
      const rt = readTogetherForParam(p.canonical, p.slug);
      expect(rt.length).toBeLessThanOrEqual(5);
      expect(rt.some((l) => l.href === `/parameters/${slug}`)).toBe(false);
    }
  });

  it("every network link across all parameters resolves (no broken links)", () => {
    for (const slug of ["hemoglobin", "hba1c", "tsh", "ldl-cholesterol", "creatinine", "ferritin", "egfr", "alt-sgpt"]) {
      const p = getParameterPage(slug)!;
      const net = relatedNetworkFor(p.canonical, p.slug);
      for (const l of net.readTogether) expect(getParameterPage(l.href.split("/").pop()!), l.href).toBeTruthy();
      for (const l of net.patterns) expect(getPatternPage(l.href.split("/").pop()!), l.href).toBeTruthy();
      for (const l of net.conditions) expect(getConditionPage(l.href.split("/").pop()!), l.href).toBeTruthy();
    }
  });

  it("a parameter that appears on no pattern shows no pattern links (empty, not broken)", () => {
    // NIGHT6 — sodium now has a pattern page (low-sodium-low-osmolality); chloride
    // is the parameter that still appears on no pattern page.
    expect(patternsForParamSlug("chloride")).toHaveLength(0);
    expect(patternsForParamSlug("sodium").map((l) => l.href)).toContain("/patterns/low-sodium-low-osmolality");
    expect(conditionsForParamSlug("sodium").map((l) => l.href)).toContain("/conditions/kidney-disease");
  });

  it("the key linked parameters each have a network; most of the top-20 do", () => {
    // These are definitively part of a pattern and/or condition.
    const key = ["hemoglobin", "hba1c", "tsh", "ldl-cholesterol", "creatinine", "ferritin", "alt-sgpt", "egfr"];
    for (const slug of key) {
      const p = getParameterPage(slug)!;
      const net = relatedNetworkFor(p.canonical, p.slug);
      const total = net.readTogether.length + net.patterns.length + net.conditions.length;
      expect(total, slug).toBeGreaterThan(0);
    }
    // Across the wider top-20, the large majority are linked (a few standalone
    // markers such as uric acid legitimately appear on no pattern/condition).
    const top = ["hemoglobin", "hba1c", "tsh", "ldl-cholesterol", "creatinine", "vitamin-d-25-oh",
      "vitamin-b12", "ferritin", "alt-sgpt", "egfr", "fasting-glucose", "triglycerides",
      "hdl-cholesterol", "uric-acid", "calcium", "crp", "ast-sgot", "ggt"];
    const linked = top.filter((slug) => {
      const p = getParameterPage(slug);
      if (!p) return false;
      const net = relatedNetworkFor(p.canonical, p.slug);
      return net.readTogether.length + net.patterns.length + net.conditions.length > 0;
    });
    expect(linked.length).toBeGreaterThanOrEqual(14);
  });
});
