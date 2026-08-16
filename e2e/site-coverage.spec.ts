import { test, expect, type APIRequestContext } from "@playwright/test";

/**
 * Sitewide coverage safety net (Day 8). Enumerates EVERY public route from the
 * sitemap and asserts, for content routes, that each:
 *   - returns HTTP 200
 *   - server-renders exactly one <h1> in the initial HTML (AI crawlers don't run JS)
 *   - has a non-empty meta description
 *   - carries only JSON-LD that parses
 * plus a link-graph orphan check (every content route reachable from the
 * nav/footer/index within two clicks) and a browser pass (no console errors, no
 * horizontal scroll) over a representative page of each type at both viewports.
 *
 * This is the class of bug shipped on Day 5: pages that existed but nobody could
 * reach. Structure checks run over raw server HTML (fast) so all ~186 content
 * routes are covered; the browser pass samples one route per type per viewport.
 */

const CONTENT_PREFIXES = [
  "/parameters",
  "/learn",
  "/pregnancy",
  "/privacy-first",
  "/how-it-works",
  "/analyze",
];

/** Auth/tool/legal routes: assert 200 only (not full content structure). */
function isContentRoute(path: string): boolean {
  if (path === "/") return true;
  return CONTENT_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));
}

async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
  const paths = locs.map((u) => {
    try {
      return new URL(u).pathname;
    } catch {
      return u;
    }
  });
  return Array.from(new Set(paths));
}

function extractHrefs(html: string): string[] {
  return Array.from(html.matchAll(/href="(\/[^"#?]*)"/g)).map((m) => m[1]);
}

test.describe("site coverage — every sitemap route", () => {
  test("all routes return 200; content routes have one H1, a meta description, valid JSON-LD", async ({
    request,
  }) => {
    const paths = await sitemapPaths(request);
    expect(paths.length).toBeGreaterThan(150);
    const failures: string[] = [];

    for (const path of paths) {
      const res = await request.get(path);
      if (res.status() !== 200) {
        failures.push(`${path} → HTTP ${res.status()}`);
        continue;
      }
      if (!isContentRoute(path)) continue;
      const html = await res.text();

      const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
      if (h1Count !== 1) failures.push(`${path} → ${h1Count} <h1> (want 1)`);

      const metaMatch = html.match(
        /<meta[^>]+name="description"[^>]+content="([^"]*)"/i,
      );
      if (!metaMatch || metaMatch[1].trim().length === 0)
        failures.push(`${path} → empty/missing meta description`);

      for (const ld of html.matchAll(
        /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g,
      )) {
        try {
          JSON.parse(ld[1]);
        } catch {
          failures.push(`${path} → JSON-LD does not parse`);
        }
      }
    }

    expect(failures, `\n${failures.join("\n")}`).toEqual([]);
  });

  test("zero orphans — every content route reachable within two clicks", async ({
    request,
  }) => {
    const paths = (await sitemapPaths(request)).filter(isContentRoute);

    // Depth 0: homepage nav + footer links.
    const home = await (await request.get("/")).text();
    const reachable = new Set<string>(["/", ...extractHrefs(home)]);

    // Depth 1: the index/pillar pages linked from the homepage list their children.
    const indexes = [
      "/parameters",
      "/learn",
      "/pregnancy",
      "/learn/reading-your-report",
      "/learn/reading-your-report/formats",
    ].filter((p) => reachable.has(p) || paths.includes(p));
    for (const idx of indexes) {
      const res = await request.get(idx);
      if (res.status() !== 200) continue;
      for (const href of extractHrefs(await res.text())) reachable.add(href);
      // The /parameters index browser lists params + panels; the learn category
      // pages list articles — follow the panel pillars + category pages one hop.
    }
    // Learn category pages (one more hop from /learn) list their articles.
    for (const href of Array.from(reachable)) {
      if (/^\/learn\/[^/]+$/.test(href)) {
        const res = await request.get(href);
        if (res.status() === 200)
          for (const h of extractHrefs(await res.text())) reachable.add(h);
      }
    }

    const orphans = paths.filter((p) => !reachable.has(p));
    expect(orphans, `orphans:\n${orphans.join("\n")}`).toEqual([]);
  });
});

const SAMPLES = [
  "/",
  "/parameters",
  "/parameters/hba1c",
  "/parameters/panels/cbc",
  "/pregnancy",
  "/learn",
  "/learn/reading-your-report",
  "/analyze",
  "/privacy-first",
  "/how-it-works",
];

for (const viewport of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const) {
  test.describe(`site coverage — browser pass (${viewport.name})`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });
    for (const path of SAMPLES) {
      test(`${path} renders cleanly with no console errors`, async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(e.message));
        const res = await page.goto(path);
        expect(res?.status()).toBe(200);
        await expect(page.locator("h1").first()).toBeVisible();
        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollW).toBeLessThanOrEqual(viewport.width + 1);
        expect(errors).toEqual([]);
      });
    }
  });
}
