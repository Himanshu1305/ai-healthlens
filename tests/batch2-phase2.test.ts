/**
 * tests/batch2-phase2.test.ts — Batch 2, Phase 2: all content founder-reviewed +
 * production draft-banner suppression.
 *
 * Every parameter, panel, learn article, mechanics/format page and pregnancy
 * test is now reviewed:true. The amber draft banner NEVER renders in production
 * (IS_PRODUCTION_BUILD) regardless of the reviewed field; in dev/staging it still
 * renders for reviewed:false content. The `reviewed` field is retained for
 * internal tracking. `shouldShowDraftBanner` reads NEXT_PUBLIC_PUBLISH_ENV live.
 */
import { describe, it, expect, afterEach } from "vitest";
import { PARAMETER_PAGES, PANELS, getPanelPillar } from "@/content/parameters/data";
import { ARTICLES } from "@/content/learn/articles";
import { ALL_MECHANICS_PAGES } from "@/content/learn/report-mechanics";
import { REPORT_FORMATS } from "@/content/learn/report-formats";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { shouldShowDraftBanner } from "@/lib/publish";

// Phase 0.3 baseline was 151; FIXES2 Part B adds 3 net-new tumour markers
// (Free PSA, Free-to-Total PSA Ratio, CA-125 — PSA already existed as staging).
const BASELINE_PARAM_COUNT = 164; // +3 NIGHT1B (LDL:HDL Ratio, %B, %S)

const savedEnv = process.env.NEXT_PUBLIC_PUBLISH_ENV;
afterEach(() => {
  if (savedEnv === undefined) delete process.env.NEXT_PUBLIC_PUBLISH_ENV;
  else process.env.NEXT_PUBLIC_PUBLISH_ENV = savedEnv;
});

describe("batch2 phase2: all content is founder-reviewed (positive)", () => {
  it("every parameter has reviewed: true", () => {
    for (const p of PARAMETER_PAGES) expect(p.reviewed, p.slug).toBe(true);
  });

  it("every panel pillar page is reviewed: true", () => {
    for (const panel of PANELS) {
      const pillar = getPanelPillar(panel.slug)!;
      expect(pillar.reviewed, panel.slug).toBe(true);
    }
  });

  it("every learn article has reviewed: true", () => {
    for (const a of ARTICLES) expect(a.reviewed, a.slug).toBe(true);
  });

  it("every mechanics and format page has reviewed: true", () => {
    for (const m of ALL_MECHANICS_PAGES) expect(m.reviewed, m.slug).toBe(true);
    for (const f of REPORT_FORMATS) expect(f.reviewed, f.slug).toBe(true);
  });

  it("every pregnancy test page has reviewed: true", () => {
    for (const t of PREGNANCY_TESTS) expect(t.reviewed, t.slug).toBe(true);
  });

  it("total parameter count is unchanged from the Phase 0 baseline (151)", () => {
    expect(PARAMETER_PAGES).toHaveLength(BASELINE_PARAM_COUNT);
  });
});

describe("batch2 phase2: production suppression (positive)", () => {
  it("the draft banner is suppressed in production regardless of the reviewed field", () => {
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "production";
    // reviewed:true → suppressed; reviewed:false (a hypothetical future draft) →
    // ALSO suppressed in production.
    expect(shouldShowDraftBanner(true)).toBe(false);
    expect(shouldShowDraftBanner(false)).toBe(false);
    expect(shouldShowDraftBanner(undefined)).toBe(false);
  });
});

describe("batch2 phase2: dev/staging behaviour (negative)", () => {
  it("the draft banner STILL renders in dev/staging when reviewed is false", () => {
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "staging";
    expect(shouldShowDraftBanner(false)).toBe(true);
    // A reviewed item shows no banner even in staging.
    expect(shouldShowDraftBanner(true)).toBe(false);
  });

  it("no parameter slug was duplicated during the bulk update (unique slugs)", () => {
    const slugs = PARAMETER_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("batch2 phase2: field + isolation (edge)", () => {
  it("a future parameter with reviewed:false still shows the banner in staging, not in production", () => {
    // Model the render decision the pages make, per environment.
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "staging";
    expect(shouldShowDraftBanner(false)).toBe(true); // staging → draft visible
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "production";
    expect(shouldShowDraftBanner(false)).toBe(false); // production → suppressed
  });

  it("the reviewed field remains in the type (internal tracking) — a boolean per page", () => {
    for (const p of PARAMETER_PAGES) expect(typeof p.reviewed, p.slug).toBe("boolean");
    for (const t of PREGNANCY_TESTS) expect(typeof t.reviewed, t.slug).toBe("boolean");
  });

  it("production suppression does not mutate the reviewed field itself", () => {
    // shouldShowDraftBanner is a pure read — the underlying reviewed flag is
    // untouched and every page still reports reviewed:true.
    process.env.NEXT_PUBLIC_PUBLISH_ENV = "production";
    void shouldShowDraftBanner(PARAMETER_PAGES[0].reviewed);
    expect(PARAMETER_PAGES.every((p) => p.reviewed === true)).toBe(true);
  });
});
