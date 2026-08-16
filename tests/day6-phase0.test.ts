import { describe, it, expect, afterEach } from "vitest";
import { isPublished, filterPublished } from "@/lib/publish";
import {
  isApprovedBody,
  APPROVED_CITATION_BODIES,
  BANNED_DRUG_NAMES,
  BODY_DOMAINS,
} from "@/lib/content/citations";
import { PARAMETER_PAGES, PANELS, getPanelPillar } from "@/content/parameters/data";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { getAllArticles } from "@/content/learn/articles";

const ORIGINAL = process.env.NEXT_PUBLIC_PUBLISH_ENV;
afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.NEXT_PUBLIC_PUBLISH_ENV;
  else process.env.NEXT_PUBLIC_PUBLISH_ENV = ORIGINAL;
});

describe("Phase 0 — publish gating (lib/publish)", () => {
  it("positive: everything is published in staging/dev", () => {
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "staging";
    expect(isPublished({})).toBe(true);
    expect(isPublished({ publishEnv: "staging" })).toBe(true);
    expect(isPublished({ publishEnv: "production" })).toBe(true);
  });

  it("negative: staging-only content is hidden in production", () => {
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "production";
    expect(isPublished({ publishEnv: "staging" })).toBe(false);
    // unmarked content defaults to production and stays visible
    expect(isPublished({})).toBe(true);
    expect(isPublished({ publishEnv: "production" })).toBe(true);
  });

  it("edge: filterPublished drops only staging items in production", () => {
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "production";
    const items = [
      { id: "a" },
      { id: "b", publishEnv: "staging" as const },
      { id: "c", publishEnv: "production" as const },
    ];
    expect(filterPublished(items).map((i) => i.id)).toEqual(["a", "c"]);
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "staging";
    expect(filterPublished(items)).toHaveLength(3);
  });
});

describe("Phase 0 — keyword fields populated on every content type", () => {
  it("every parameter has a non-empty primary keyword + secondary keywords", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.primaryKeyword, p.slug).toBeTruthy();
      expect(Array.isArray(p.secondaryKeywords)).toBe(true);
      expect(p.secondaryKeywords.length).toBeGreaterThan(0);
    }
  });
  it("every panel pillar has keyword fields", () => {
    for (const panel of PANELS) {
      const pillar = getPanelPillar(panel.slug)!;
      expect(pillar.primaryKeyword).toBeTruthy();
      expect(pillar.secondaryKeywords.length).toBeGreaterThan(0);
    }
  });
  it("every pregnancy test has keyword fields", () => {
    for (const t of PREGNANCY_TESTS) {
      expect(t.primaryKeyword, t.slug).toBeTruthy();
      expect(t.secondaryKeywords.length).toBeGreaterThan(0);
    }
  });
  it("every article has keyword fields (derived from keywords)", () => {
    for (const a of getAllArticles()) {
      expect(a.primaryKeyword, a.slug).toBeTruthy();
      expect(Array.isArray(a.secondaryKeywords)).toBe(true);
    }
  });
});

describe("Phase 0 — citation recognised set + drug list", () => {
  it("positive: the four new bodies resolve", () => {
    for (const body of ["RSSDI", "NIN", "FOGSI", "ACOG"]) {
      expect(APPROVED_CITATION_BODIES).toContain(body);
      expect(isApprovedBody(body)).toBe(true);
    }
  });
  it("positive: spelled-out forms resolve to their body", () => {
    expect(isApprovedBody("American Thyroid Association (ATA)")).toBe(true);
    expect(isApprovedBody("Research Society for the Study of Diabetes in India (RSSDI)")).toBe(true);
  });
  it("negative: an unknown body does not resolve", () => {
    expect(isApprovedBody("Some Made Up Institute")).toBe(false);
  });
  it("edge: BODY_DOMAINS never lets ATA cover lipids or ADA cover thyroid", () => {
    expect(BODY_DOMAINS["ATA"]).not.toContain("lipid");
    expect(BODY_DOMAINS["ADA"]).not.toContain("thyroid");
    expect(BODY_DOMAINS["KDIGO"]).toEqual(["kidney"]);
  });
  it("drug list has no substring clash with 'Cystatin' (word-boundary safe)", () => {
    // "statin" is NOT a listed name; listed names are specific generics.
    expect(BANNED_DRUG_NAMES).not.toContain("statin");
    expect(BANNED_DRUG_NAMES).toContain("metformin");
  });
});
