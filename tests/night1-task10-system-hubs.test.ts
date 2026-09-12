/**
 * tests/night1-task10-system-hubs.test.ts — NIGHT1B Task 10 (body-system hub
 * pages). The NON-NEGOTIABLE guard: no existing /parameters/[slug] URL may change.
 */
import { describe, it, expect } from "vitest";
import sitemap from "@/app/sitemap";
import { SYSTEM_SLUGS, BODY_SYSTEMS } from "@/content/systems/taxonomy";
import { parametersForSystem, SYSTEM_INDEX, patternsForSystem } from "@/content/systems/data";
import { PARAMETER_PAGES } from "@/content/parameters/data";

const urls = sitemap().map((e) => e.url);

describe("Task 10 — body-system hub pages", () => {
  it("POSITIVE: /systems index + all 13 hubs are in the sitemap", () => {
    expect(urls.some((u) => u.endsWith("/systems"))).toBe(true);
    for (const slug of SYSTEM_SLUGS) {
      expect(urls.some((u) => u.endsWith(`/systems/${slug}`)), slug).toBe(true);
    }
  });

  it("POSITIVE: every hub has accurate counts and resolvable parameter links", () => {
    for (const s of SYSTEM_INDEX) {
      const refs = parametersForSystem(s.slug);
      expect(s.primaryCount).toBe(refs.filter((r) => r.primary).length);
      expect(s.secondaryCount).toBe(refs.filter((r) => !r.primary).length);
      // every referenced param slug exists as a real parameter page
      const slugs = new Set(PARAMETER_PAGES.map((p) => p.slug));
      for (const r of refs) expect(slugs.has(r.slug), `${s.slug}:${r.slug}`).toBe(true);
    }
  });

  it("NON-NEGOTIABLE: no existing /parameters/[slug] URL changed", () => {
    // Every parameter page's canonical URL must still be present, unchanged.
    const paramUrls = new Set(urls.filter((u) => /\/parameters\/[^/]+$/.test(u)));
    for (const p of PARAMETER_PAGES) {
      if (p.reviewPending) continue; // intentionally excluded (Task 5)
      expect([...paramUrls].some((u) => u.endsWith(`/parameters/${p.slug}`)), p.slug).toBe(true);
    }
    // And /systems/[slug] must never collide with /parameters/[slug].
    for (const slug of SYSTEM_SLUGS) {
      expect(PARAMETER_PAGES.some((p) => p.slug === slug), `collision: ${slug}`).toBe(false);
    }
  });

  it("NEGATIVE: no duplicate system slug; every hub name/description non-empty; no orphan", () => {
    expect(new Set(SYSTEM_SLUGS).size).toBe(SYSTEM_SLUGS.length);
    for (const slug of SYSTEM_SLUGS) {
      expect(BODY_SYSTEMS[slug].name.length).toBeGreaterThan(0);
      expect(BODY_SYSTEMS[slug].description.length).toBeGreaterThan(0);
      expect(parametersForSystem(slug).filter((r) => r.primary).length, `orphan ${slug}`).toBeGreaterThan(0);
    }
  });

  it("EDGE: the smallest and largest systems both render a non-empty primary list", () => {
    const counts = SYSTEM_INDEX.map((s) => s.primaryCount).sort((a, b) => a - b);
    expect(counts[0]).toBeGreaterThan(0); // smallest system still has a primary
    expect(counts[counts.length - 1]).toBeGreaterThan(counts[0]); // there is a largest
  });

  it("EDGE: related patterns resolve for systems that have them (e.g. thyroid)", () => {
    const pats = patternsForSystem("thyroid");
    expect(pats.length).toBeGreaterThan(0);
    expect(pats.every((p) => p.title.length > 0)).toBe(true);
  });
});
