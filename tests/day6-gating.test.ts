import { describe, it, expect, afterEach } from "vitest";
import {
  PARAMETER_PAGES,
  publishedParameterPages,
  publishedParametersByPanel,
  getParameterPage,
} from "@/content/parameters/data";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

// FIXES2 Part B published PSA (+ Free PSA, Free:Total ratio, CA-125). Beta-hCG
// (pregnancy-dominant) and Thyroglobulin are among the still-HELD-BACK (staging)
// markers. FIXES5 Part B added more staging tumour markers (a batch at a time),
// so the "gated" set is derived from the data rather than hard-coded — only the
// two long-standing hold-backs are named for the specific existence checks.
const GATED_CANONICALS = ["Beta-hCG", "Thyroglobulin"];
const GATED_SLUGS = ["beta-hcg", "thyroglobulin"];
const PUBLISHED_MARKERS = ["PSA", "Free PSA", "Free-to-Total PSA Ratio", "CA-125"];
/** Every staging-gated page, derived (FIXES5 keeps adding tumour-marker batches). */
const stagingCount = () =>
  PARAMETER_PAGES.filter((p) => (p.publishEnv ?? "production") === "staging").length;

const ORIGINAL = process.env.NEXT_PUBLIC_PUBLISH_ENV;
function setEnv(v: "production" | "staging") {
  process.env.NEXT_PUBLIC_PUBLISH_ENV = v;
}
afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.NEXT_PUBLIC_PUBLISH_ENV;
  else process.env.NEXT_PUBLIC_PUBLISH_ENV = ORIGINAL;
});

describe("Phase 7 — held-back markers are marked staging (not deleted)", () => {
  it("the held-back markers exist and carry publishEnv=staging", () => {
    for (const canonical of GATED_CANONICALS) {
      const p = PARAMETER_PAGES.find((x) => x.canonical === canonical);
      expect(p, canonical).toBeTruthy();
      expect(p!.publishEnv, canonical).toBe("staging");
    }
  });

  it("the FIXES2 published markers carry publishEnv=production", () => {
    for (const canonical of PUBLISHED_MARKERS) {
      const p = PARAMETER_PAGES.find((x) => x.canonical === canonical);
      expect(p, canonical).toBeTruthy();
      expect(p!.publishEnv, canonical).toBe("production");
    }
  });
});

describe("Phase 7 — production gate hides them", () => {
  it("production: excluded from the published list; staging: included", () => {
    setEnv("production");
    const prod = publishedParameterPages().map((p) => p.canonical);
    for (const c of GATED_CANONICALS) expect(prod).not.toContain(c);

    setEnv("staging");
    const stg = publishedParameterPages().map((p) => p.canonical);
    for (const c of GATED_CANONICALS) expect(stg).toContain(c);
  });

  it("production count = total − (every staging-gated page)", () => {
    setEnv("production");
    expect(publishedParameterPages().length).toBe(PARAMETER_PAGES.length - stagingCount());
    setEnv("staging");
    expect(publishedParameterPages().length).toBe(PARAMETER_PAGES.length);
  });

  it("production: absent from the sitemap; staging: present", () => {
    setEnv("production");
    const prodUrls = sitemap().map((e) => e.url);
    for (const slug of GATED_SLUGS)
      expect(prodUrls.some((u) => u.endsWith(`/parameters/${slug}`)), slug).toBe(false);

    setEnv("staging");
    const stgUrls = sitemap().map((e) => e.url);
    for (const slug of GATED_SLUGS)
      expect(stgUrls.some((u) => u.endsWith(`/parameters/${slug}`)), slug).toBe(true);
  });

  it("production: disallowed in robots.txt; staging: not disallowed", () => {
    setEnv("production");
    const prodDisallow = (robots().rules as Array<{ disallow?: string[] }>)
      .flatMap((r) => r.disallow ?? []);
    for (const slug of GATED_SLUGS) expect(prodDisallow).toContain(`/parameters/${slug}`);

    setEnv("staging");
    const stgDisallow = (robots().rules as Array<{ disallow?: string[] }>)
      .flatMap((r) => r.disallow ?? []);
    for (const slug of GATED_SLUGS) expect(stgDisallow).not.toContain(`/parameters/${slug}`);
  });

  it("production: held-back markers excluded from panel listings; published markers present", () => {
    setEnv("production");
    // Beta-hCG remains held back on the hormones pillar (pregnancy-dominant).
    expect(publishedParametersByPanel("hormones").map((p) => p.canonical)).not.toContain("Beta-hCG");
    // FIXES5: the published tumour markers now live on their OWN 'tumour' panel.
    const prodTumour = publishedParametersByPanel("tumour").map((p) => p.canonical);
    expect(prodTumour).toContain("PSA");
    expect(prodTumour).toContain("CA-125");
    // A still-staging tumour marker (e.g. Thyroglobulin) is hidden in production.
    expect(prodTumour).not.toContain("Thyroglobulin");

    setEnv("staging");
    // Everything (including held-back) renders in staging.
    expect(publishedParametersByPanel("hormones").map((p) => p.canonical)).toContain("Beta-hCG");
    expect(publishedParametersByPanel("tumour").map((p) => p.canonical)).toContain("Thyroglobulin");
  });
});

describe("Phase 7 — a non-gated parameter is unaffected in both environments", () => {
  it("TSH (non-gated) is published in production and staging", () => {
    setEnv("production");
    expect(publishedParameterPages().some((p) => p.canonical === "TSH")).toBe(true);
    setEnv("staging");
    expect(publishedParameterPages().some((p) => p.canonical === "TSH")).toBe(true);
  });
  it("getParameterPage still returns the object (routing decides visibility)", () => {
    // The data getter is env-agnostic; the ROUTE gates via dynamicParams=false +
    // isPublished(), verified end-to-end by the production build check.
    expect(getParameterPage("psa")?.canonical).toBe("PSA");
  });
});
