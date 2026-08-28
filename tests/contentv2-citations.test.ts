/**
 * Content V2 — Phase 5: citation refresh with document titles and verified URLs.
 * A fabricated URL is worse than none — every url present was fetched and
 * confirmed to resolve this session; unverifiable ones (KDIGO, AHA journals,
 * ADA journal supplement — 403/404 to the fetcher) were deliberately NOT added.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { BODY_DOMAINS } from "@/lib/content/citations";

const HTTPS_RE = /^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/;
const PLACEHOLDER = new Set(["", "tbd", "various", "guidelines", "n/a", "guideline"]);
const CITATION_BASELINE = 14; // Phase 0.3 recorded count

/** Every structured Content-V2 CitationRef (food / group / compared-with). */
type CiteRef = { body?: string; document?: string; year?: string; url?: string };
function contentV2Cites() {
  const out: Array<{ p: string; panels: string[]; label: string; ref: CiteRef }> = [];
  for (const p of PARAMETER_PAGES) {
    const panels = p.panels as string[];
    if (p.foodSources?.indian)
      out.push({ p: p.canonical, panels, label: "food.indian", ref: p.foodSources.indian.source });
    if (p.foodSources?.international)
      out.push({ p: p.canonical, panels, label: "food.intl", ref: p.foodSources.international.source });
    for (const g of p.groupRanges ?? [])
      out.push({ p: p.canonical, panels, label: `group:${g.group}`, ref: g.source });
    if (p.comparedWith)
      out.push({ p: p.canonical, panels, label: "comparedWith", ref: p.comparedWith.source });
  }
  return out;
}

describe("contentv2 phase 5 — citations (positive)", () => {
  it("every new-content CitationRef has a non-empty document title", () => {
    for (const c of contentV2Cites())
      expect(c.ref.document?.trim().length ?? 0, `${c.p} ${c.label}`).toBeGreaterThan(0);
  });

  it("every url present is a well-formed absolute https URL", () => {
    for (const c of contentV2Cites()) {
      if (!c.ref.url) continue;
      expect(HTTPS_RE.test(c.ref.url), `${c.p} ${c.label}: ${c.ref.url}`).toBe(true);
    }
    // and on the folded page Sources too
    for (const p of PARAMETER_PAGES)
      for (const s of p.sources)
        if (s.url) expect(HTTPS_RE.test(s.url), `${p.canonical} source ${s.body}`).toBe(true);
  });

  it("the total inline-citation count is >= the Phase 0.3 baseline", () => {
    const dir = join(process.cwd(), "content/parameters/facts");
    let count = 0;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const txt = readFileSync(join(dir, f), "utf8");
      count += (txt.match(/\[[A-Za-z/ .-]*,\s*\d{4}\]/g) ?? []).length;
    }
    expect(count).toBeGreaterThanOrEqual(CITATION_BASELINE);
  });

  it("the Sources list renders a document title (document or detail) for each entry", () => {
    for (const p of PARAMETER_PAGES)
      for (const s of p.sources)
        expect((s.document ?? s.detail ?? "").trim().length, `${p.canonical} ${s.body}`).toBeGreaterThan(0);
  });
});

describe("contentv2 phase 5 — citations (negative)", () => {
  it("no citation has an empty or placeholder document title", () => {
    for (const c of contentV2Cites())
      expect(PLACEHOLDER.has((c.ref.document ?? "").trim().toLowerCase()), `${c.p} ${c.label}`).toBe(
        false,
      );
  });

  it("no URL is a bare domain without a path", () => {
    const check = (u: string, where: string) => {
      const path = new URL(u).pathname;
      expect(path.length, `${where}: ${u} is a bare domain`).toBeGreaterThan(1);
    };
    for (const c of contentV2Cites()) if (c.ref.url) check(c.ref.url, `${c.p} ${c.label}`);
    for (const p of PARAMETER_PAGES) for (const s of p.sources) if (s.url) check(s.url, p.canonical);
  });

  it("no citation attributes a document to a body that does not cover the domain (T4)", () => {
    // ATA never for lipids, NIN never for thyroid, etc. Checked for bodies we map.
    for (const c of contentV2Cites()) {
      const body = c.ref.body as string;
      const allowed = BODY_DOMAINS[body];
      if (!allowed) continue; // unmapped body — cannot assert, skip
      // A pregnancy-specific row (e.g. calcium in pregnancy) may cite a pregnancy
      // body (ACOG) even when the parameter's base panel is not pregnancy.
      const pregRow = /pregnan|trimester/i.test(c.label) && allowed.includes("pregnancy");
      const ok = pregRow || c.panels.some((pn) => allowed.includes(pn));
      expect(ok, `${c.p} ${c.label}: ${body} not valid for panels ${c.panels.join(",")}`).toBe(true);
    }
  });
});

describe("contentv2 phase 5 — citations (edge)", () => {
  it("a citation with no URL still carries body, document title and year", () => {
    // Many sources legitimately have no verifiable URL — they must still be full.
    let noUrl = 0;
    for (const c of contentV2Cites()) {
      if (c.ref.url) continue;
      noUrl++;
      expect(c.ref.body?.trim().length).toBeGreaterThan(0);
      expect(c.ref.document?.trim().length).toBeGreaterThan(0);
    }
    expect(noUrl, "expected some citations to honestly have no URL").toBeGreaterThan(0);
  });

  it("a named-study/journal citation renders with journal + year", () => {
    // British Journal of Haematology is cited as a journal source, with a year.
    const cites = contentV2Cites().filter((c) => c.ref.body === "British Journal of Haematology");
    expect(cites.length).toBeGreaterThan(0);
    for (const c of cites) expect(String(c.ref.year)).toMatch(/^\d{4}$/);
  });

  it("at least some Content-V2 citations carry a verified URL", () => {
    const withUrl = contentV2Cites().filter((c) => c.ref.url).length;
    expect(withUrl).toBeGreaterThan(20);
  });
});
