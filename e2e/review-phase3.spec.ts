import { test, expect } from "@playwright/test";

/**
 * Review Batch 1 — Phase 3 (C rewrites). Verifies the rewritten pages render
 * correctly at 390×844 and 1280×800: new terminology/sections/tables/questions
 * are visible, no console errors, and no horizontal scroll at 390px.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const MECH = "/learn/reading-your-report";

for (const vp of VIEWPORTS) {
  test.describe(`phase 3 rewrites (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    function trackErrors(page: import("@playwright/test").Page) {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      return errors;
    }
    async function noScroll(page: import("@playwright/test").Page) {
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(w).toBeLessThanOrEqual(vp.width + 1);
    }

    test("h-and-l-flags: markers terminology, CLSI 95% note, questions, no 'flag' noun", async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(`${MECH}/h-and-l-flags`);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText("H and L markers");

      const science = page.getByTestId("science-note");
      await expect(science).toBeVisible();
      await expect(science).toContainText("95%");
      await expect(science).toContainText("CLSI");

      const qs = page.getByTestId("doctor-questions");
      await expect(qs).toBeVisible();
      expect(await qs.locator("li").count()).toBeGreaterThanOrEqual(4);

      // 'flag' must not appear as a noun in the article's visible text.
      const articleText = (await page.locator("article").innerText()).toLowerCase();
      expect(/\bflags?\b/.test(articleText)).toBe(false);

      await noScroll(page);
      expect(errors).toEqual([]);
    });

    test("the-method-column: HPLC/HbA1c and ELISA/TSH examples visible", async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(`${MECH}/the-method-column`);
      expect(res?.status()).toBe(200);
      const body = await page.locator("article").innerText();
      expect(body).toContain("HPLC");
      expect(body).toContain("HbA1c");
      expect(body).toContain("ELISA");
      expect(body).toContain("TSH");
      await noScroll(page);
      expect(errors).toEqual([]);
    });

    test("sample-type: table with headers, all four types, no overflow", async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(`${MECH}/sample-type`);
      expect(res?.status()).toBe(200);
      const table = page.getByTestId("mechanics-table").locator("table");
      await expect(table).toBeVisible();
      await expect(table.locator("th").first()).toBeVisible();
      const text = await table.innerText();
      for (const t of ["EDTA", "Serum", "Plasma", "Urine"]) expect(text).toContain(t);
      await noScroll(page);
      expect(errors).toEqual([]);
    });

    test("formats pillar: new sections + clickable sub-page links", async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(`${MECH}/formats`);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText("format");
      const body = await page.locator("article").innerText();
      expect(body).toContain("NABL");
      expect(body.toLowerCase()).toContain("unfamiliar format");

      const links = page.getByTestId("formats-list").locator("a");
      await expect(links).toHaveCount(4);
      await page.locator('[data-testid="formats-list"] a[href$="/reference-range-column"]').click();
      await expect(page).toHaveURL(/reference-range-column$/);
      await noScroll(page);
      expect(errors).toEqual([]);
    });

    test("rbc: opening definition, ≥6 questions, India context", async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(`/parameters/rbc`);
      expect(res?.status()).toBe(200);
      const article = await page.locator("main, article, body").first().innerText();
      expect(article).toContain("RBC stands for Red Blood Cell count");
      expect(article.toLowerCase()).toContain("anaemia");
      const qs = page.getByTestId("doctor-questions");
      await expect(qs).toBeVisible();
      expect(await qs.locator("li").count()).toBeGreaterThanOrEqual(6);
      await noScroll(page);
      expect(errors).toEqual([]);
    });

    test("wbc: opening definition and ≥6 questions", async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(`/parameters/wbc`);
      expect(res?.status()).toBe(200);
      const body = await page.locator("body").innerText();
      expect(body).toContain("WBC stands for White Blood Cell count");
      const qs = page.getByTestId("doctor-questions");
      expect(await qs.locator("li").count()).toBeGreaterThanOrEqual(6);
      await noScroll(page);
      expect(errors).toEqual([]);
    });

    test("navigate rbc → wbc via a related-parameter link (no CPU/console error)", async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/parameters/rbc`);
      const link = page.locator('a[href="/parameters/wbc"]').first();
      await link.scrollIntoViewIfNeeded();
      await link.click();
      await expect(page).toHaveURL(/\/parameters\/wbc$/);
      await expect(page.locator("h1")).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}
