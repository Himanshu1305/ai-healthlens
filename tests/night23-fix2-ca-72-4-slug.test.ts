import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { slugifyParameter } from "@/lib/parameters/catalog";
import {
  getParameterPage,
  getParameterPageByCanonical,
  PARAMETER_PAGES,
} from "@/content/parameters/data";
import { isPublished } from "@/lib/publish";
import sitemap from "@/app/sitemap";

/**
 * NIGHT23 FIX 2 — CA 72-4 URL slug. The canonical "CA 72-4" (with a space)
 * slugifies to "ca-72-4"; the route resolves it (verified returning HTTP 200 in a
 * dev render, vs 404 for an unknown slug). It "did not resolve before the merge"
 * only because the CA 72-4 entry did not yet exist on that branch — no slug fix is
 * required. This test locks the resolution in.
 */
const root = process.cwd();

describe("FIX 2 — CA 72-4 slug", () => {
  it("POSITIVE: 'CA 72-4' slugifies to ca-72-4 and the page resolves (renders, not 404)", () => {
    expect(slugifyParameter("CA 72-4")).toBe("ca-72-4");

    // getParameterPage(slug) is exactly what the route calls; non-null + published
    // means the route renders 200 rather than calling notFound().
    const page = getParameterPage("ca-72-4");
    expect(page).not.toBeNull();
    expect(page!.canonical).toBe("CA 72-4"); // displayed name unchanged
    expect(isPublished(page!)).toBe(true); // publishEnv defaults to production
    expect(getParameterPageByCanonical("CA 72-4")!.slug).toBe("ca-72-4");
  });

  it("NEGATIVE: resolving ca-72-4 affects no other parameter's URL", () => {
    const slugs = PARAMETER_PAGES.map((p) => p.slug);
    // Every slug is still unique…
    expect(new Set(slugs).size).toBe(slugs.length);
    // …and exactly one page owns ca-72-4.
    expect(slugs.filter((s) => s === "ca-72-4")).toHaveLength(1);
    // A couple of unrelated pages still resolve to their own canonicals.
    expect(getParameterPage("hemoglobin")!.canonical).toBe("Hemoglobin");
    expect(getParameterPage("cea")!.canonical).toBe("CEA");
  });

  it("EDGE: CA 72-4 is in llms.txt but NOT in the sitemap (reviewPending noindex)", () => {
    const page = getParameterPageByCanonical("CA 72-4")!;
    expect(page.reviewPending).toBe(true);
    const llms = readFileSync(join(root, "public", "llms.txt"), "utf8");
    expect(llms).toMatch(/\/parameters\/ca-72-4\b/);
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/parameters/ca-72-4"))).toBe(false);
  });
});
