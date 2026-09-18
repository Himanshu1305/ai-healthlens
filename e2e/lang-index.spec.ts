import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/lang-index.spec.ts — LANG_INDEX Task 4.0 (mandatory journey). The
 * /[lang]/parameters index pages + client-side search + the language hub search,
 * at BOTH 390×844 and 1280×800, with pageerror + console-error listeners bound
 * from step 1.
 *
 *   Part 1 — discovery: /languages → Telugu card → /te/parameters (44 parameters, panel accordion)
 *   Part 2 — search on the index (hem / TSH / zzz / clear)
 *   Part 3 — navigate to a parameter, back, reload
 *   Part 4 — Arabic index (RTL), no h-scroll
 *   Part 5 — hub page search
 *   Part 6 — signed out
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const TELUGU = /[ఀ-౿]/;

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

for (const vp of VIEWPORTS) {
  test.describe(`lang index journey (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("index pages, search, RTL, hub search, signed out", async ({ page, context }) => {
      const errors = trackErrors(page); // step 1: listeners bound first

      // ---- Part 1 — Discovery flow ----
      await page.goto("/languages");
      await expect(page.getByTestId("language-card")).toHaveCount(10); // 9+ live
      for (const card of await page.getByTestId("language-card").all()) {
        await expect(card).toBeVisible();
      }
      // step 3: click Telugu card → /te/parameters.
      await page.locator('[data-testid="language-card"][data-lang="te"] [data-testid="language-card-link"]').click();
      await expect(page).toHaveURL(/\/te\/parameters$/);
      // step 4: H1 in Telugu script.
      const h1 = page.getByTestId("lang-index-h1");
      await expect(h1).toBeVisible();
      expect(TELUGU.test(await h1.innerText()), "te index H1 script").toBe(true);
      // step 5: 44 parameters (LANG_EXPAND grew 15 → 44). NIGHT6 — the index is
      // now the panel accordion; a multi-panel item renders once per panel, so
      // count DISTINCT slugs.
      const distinct = async () =>
        new Set(await page.getByTestId("param-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")))).size;
      await expect(page.getByTestId("param-card").first()).toBeAttached();
      expect(await distinct()).toBe(44);
      // step 6: each card has a native name + working href.
      for (const card of await page.getByTestId("param-card").all()) {
        await expect(card.getByTestId("param-card-native")).toBeVisible();
        expect((await card.getAttribute("href"))?.startsWith("/te/parameters/")).toBe(true);
      }

      // ---- Part 2 — Search on the index page ----
      const search = page.getByTestId("lang-index-search");
      await expect(search).toBeVisible();
      await search.fill("hem"); // step 7
      await expect(page.locator('[data-testid="param-card"][data-slug="hemoglobin"]')).toBeVisible(); // step 8
      expect(await page.locator('[data-testid="panel-card"][data-open="true"]').count(), "filter narrows to matching panels").toBeLessThan(await page.getByTestId("panel-card").count()); // step 9
      await search.fill(""); // step 10
      expect(await distinct()).toBe(44);
      await search.fill("TSH"); // step 11
      await expect(page.locator('[data-testid="param-card"][data-slug="tsh"]')).toBeVisible();
      await search.fill("zzz"); // step 12
      await expect(page.getByTestId("lang-index-no-results")).toBeVisible();
      await search.fill(""); // step 13
      expect(await distinct()).toBe(44);

      // ---- Part 3 — Navigate to a parameter ----
      // NIGHT6 — tiles live inside the collapsed panel accordion: open CBC first.
      await page.getByTestId("panel-card-button-cbc").click();
      await page.locator('[data-testid="param-card"][data-slug="hemoglobin"]').click(); // step 14
      await expect(page).toHaveURL(/\/te\/parameters\/hemoglobin$/); // step 15
      await expect(page.getByTestId("lang-h1")).toBeVisible(); // step 16 (Telugu param H1)
      await page.goBack(); // step 17
      await expect(page).toHaveURL(/\/te\/parameters$/);
      expect(await distinct()).toBe(44);
      await page.reload(); // step 18
      expect(await distinct()).toBe(44);

      // ---- Part 4 — Arabic index (RTL) ----
      await page.goto("/ar/parameters"); // step 19
      await expect(page.locator('[dir="rtl"]').first()).toBeVisible(); // step 20
      const arSearch = page.getByTestId("lang-index-search"); // step 21
      await expect(arSearch).toBeVisible();
      await arSearch.fill("TSH"); // step 22
      await expect(page.locator('[data-testid="param-card"][data-slug="tsh"]')).toBeVisible();
      await arSearch.fill("");
      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientW = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollW, "ar no h-scroll").toBeLessThanOrEqual(clientW + 1); // step 23

      // ---- Part 5 — Hub page search ----
      await page.goto("/parameters/hemoglobin/languages"); // step 25
      const hubSearch = page.getByTestId("hub-search");
      await expect(hubSearch).toBeVisible(); // step 26
      await hubSearch.fill("Hindi"); // step 27
      await expect(page.locator('[data-testid="live-lang-card"][data-lang="hi"]')).toBeVisible();
      await hubSearch.fill("हिंदी"); // step 28
      await expect(page.locator('[data-testid="live-lang-card"][data-lang="hi"]')).toBeVisible();
      await hubSearch.fill("Japanese"); // step 29
      await expect(page.getByTestId("hub-no-match")).toBeVisible();
      // step 31: Coming Soon section stays visible during search.
      await expect(page.getByTestId("hub-coming-soon")).toBeVisible();
      await hubSearch.fill(""); // step 30
      await expect(page.getByTestId("live-lang-card")).toHaveCount(10);

      // ---- Part 6 — Signed out ----
      await context.clearCookies(); // step 32
      await page.goto("/te/parameters"); // step 33
      await expect(page.getByTestId("lang-index-h1")).toBeVisible(); // step 34
      await expect(page.getByTestId("param-card").first()).toBeVisible();
      await page.goto("/languages"); // step 35
      await expect(page.getByTestId("languages-h1")).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]); // step 36
    });
  });
}
