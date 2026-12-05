import { describe, it, expect } from "vitest";
import {
  PARAMETER_PAGES,
  PANELS,
  getPanelPillar,
} from "@/content/parameters/data";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { SOURCE_IN_TITLE } from "@/content/parameters/value-bands";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Pages whose title was deliberately rewritten for Search Console (titleOverride /
// metaTitle in the facts JSON) don't use the generated "Thresholds" / "What It Means"
// templates. They are still held to the anti-fabrication rule below.
const FACTS_DIR = join(process.cwd(), "content/parameters/facts");
const OVERRIDDEN = new Set<string>(
  readdirSync(FACTS_DIR)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(readFileSync(join(FACTS_DIR, f), "utf8")) as { canonical: string; titleOverride?: string; metaTitle?: string }[])
    .filter((x) => x.titleOverride || x.metaTitle)
    .map((x) => x.canonical),
);
import { isApprovedBody, BODY_DOMAINS, APPROVED_CITATION_BODIES } from "@/lib/content/citations";

/** Threshold-defining bodies for a parameter = its band sources + source-in-title. */
function thresholdBodies(canonical: string): string[] {
  const p = PARAMETER_PAGES.find((x) => x.canonical === canonical)!;
  const band = (p.valueBandSets ?? []).flatMap((s) => s.bands.map((b) => b.source.body));
  const sit = p.sourceInTitle?.bodies ?? [];
  return Array.from(new Set([...band, ...sit]));
}

describe("Phase 3 — citations resolve to recognised bodies", () => {
  it("every source body on every parameter resolves", () => {
    for (const p of PARAMETER_PAGES)
      for (const s of p.sources)
        expect(isApprovedBody(s.body), `${p.slug}: ${s.body}`).toBe(true);
  });

  it("every pregnancy + panel source resolves", () => {
    for (const t of PREGNANCY_TESTS)
      for (const s of t.sources) expect(isApprovedBody(s.body), `${t.slug}: ${s.body}`).toBe(true);
    for (const panel of PANELS)
      for (const b of getPanelPillar(panel.slug)!.sourceBodies)
        expect(isApprovedBody(b), `${panel.slug}: ${b}`).toBe(true);
  });

  it("the four new bodies are in the recognised set", () => {
    for (const b of ["RSSDI", "NIN", "FOGSI", "ACOG"])
      expect(APPROVED_CITATION_BODIES).toContain(b);
  });
});

describe("Phase 3 — body↔domain (T4): no range attributed to the wrong body", () => {
  it("no threshold body is used for a domain it does not cover", () => {
    for (const p of PARAMETER_PAGES)
      for (const body of thresholdBodies(p.canonical)) {
        const domains = BODY_DOMAINS[body];
        if (!domains) continue;
        expect(domains, `${body} on ${p.canonical} (${p.panel})`).toContain(p.panel);
      }
  });

  it("ATA is never a threshold body on a lipid parameter", () => {
    for (const p of PARAMETER_PAGES.filter((x) => x.panel === "lipid"))
      expect(thresholdBodies(p.canonical)).not.toContain("ATA");
  });

  it("ADA is never a threshold body on a thyroid parameter", () => {
    for (const p of PARAMETER_PAGES.filter((x) => x.panel === "thyroid"))
      expect(thresholdBodies(p.canonical)).not.toContain("ADA");
  });
});

describe("Phase 3 — source-in-title only where genuinely sourced", () => {
  it("a source-in-title body always appears in that page's sources", () => {
    for (const p of PARAMETER_PAGES) {
      if (!p.sourceInTitle) continue;
      const bodies = p.sources.map((s) => s.body);
      for (const b of p.sourceInTitle.bodies)
        expect(bodies, `${p.slug}`).toContain(b);
    }
  });

  it("source-in-title shows in the title/H1 for those parameters", () => {
    for (const p of PARAMETER_PAGES) {
      if (!p.sourceInTitle || OVERRIDDEN.has(p.canonical)) continue;
      for (const b of p.sourceInTitle.bodies) expect(p.title).toContain(b);
      expect(p.title).toContain("Thresholds");
    }
  });

  it("parameters without a governing body keep the plain title (no fabricated authority)", () => {
    for (const p of PARAMETER_PAGES)
      if (!SOURCE_IN_TITLE[p.canonical] && !OVERRIDDEN.has(p.canonical))
        expect(p.title).toContain("What It Means");
  });

  it("overridden (Search Console) titles never name a governing body the page doesn't cite", () => {
    const bodies = [...new Set(Object.values(SOURCE_IN_TITLE).flatMap((v) => v.bodies))];
    expect(OVERRIDDEN.size).toBeGreaterThan(0);
    for (const p of PARAMETER_PAGES) {
      if (!OVERRIDDEN.has(p.canonical)) continue;
      for (const b of bodies)
        if (new RegExp(`\\b${b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(p.title))
          expect(p.sources.some((s) => s.body === b), `${p.slug} names ${b}`).toBe(true);
    }
  });
});

describe("Phase 3 — Sources section + IMA guard", () => {
  it("every parameter, panel and pregnancy page has at least one named source", () => {
    for (const p of PARAMETER_PAGES) expect(p.sources.length, p.slug).toBeGreaterThan(0);
    for (const panel of PANELS)
      expect(getPanelPillar(panel.slug)!.sourceBodies.length, panel.slug).toBeGreaterThan(0);
    for (const t of PREGNANCY_TESTS) expect(t.sources.length, t.slug).toBeGreaterThan(0);
  });

  it("no page cites the IMA (T2)", () => {
    const isIMA = (b: string) => /\bIMA\b/.test(b) || /Indian Medical Association/i.test(b);
    for (const p of PARAMETER_PAGES) for (const s of p.sources) expect(isIMA(s.body)).toBe(false);
    for (const t of PREGNANCY_TESTS) for (const s of t.sources) expect(isIMA(s.body)).toBe(false);
  });

  it("banded parameters list their band-citation body in the Sources section", () => {
    for (const name of ["HbA1c", "LDL Cholesterol", "eGFR", "Hemoglobin", "Vitamin D (25-OH)"]) {
      const p = PARAMETER_PAGES.find((x) => x.canonical === name)!;
      const bodies = new Set(p.sources.map((s) => s.body));
      for (const set of p.valueBandSets ?? [])
        for (const band of set.bands) expect(bodies.has(band.source.body), `${name}/${band.source.body}`).toBe(true);
    }
  });
});
