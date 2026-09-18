import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/night6-lang-accordion.spec.ts — NIGHT6 Task 2. The 9 /[lang]/parameters
 * pages render the English panel accordion: panel cards → expandable parameter
 * lists, filter auto-expands, banner above, Arabic RTL. Both viewports, pageerror
 * listener from step 1, toBeVisible() assertions. Screenshots →
 * screenshots/night6/.
 */
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;
const LANGS = ["hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"] as const;

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

for (const vp of VIEWPORTS) {
  test.describe(`NIGHT6 Task 2 — language accordion (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("/hi/parameters: panel cards, click expands, filter auto-expands, banner above", async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto("/hi/parameters");
      const cards = page.getByTestId("panel-card");
      await expect(cards.first()).toBeVisible();
      expect(await cards.count()).toBeGreaterThan(5);

      // Banner sits above the accordion.
      const banner = page.getByTestId("language-availability-banner");
      await expect(banner).toBeVisible();
      const bBox = (await banner.boundingBox())!;
      const aBox = (await page.getByTestId("lang-index-accordion").boundingBox())!;
      expect(bBox.y).toBeLessThan(aBox.y);

      // Collapsed by default (no panel open — the clipped tiles are inert);
      // clicking CBC expands it.
      const hb = page.locator('[data-testid="param-card"][data-slug="hemoglobin"]');
      await expect(page.locator('[data-testid="panel-card"][data-open="true"]')).toHaveCount(0);
      await page.getByTestId("panel-card-button-cbc").click();
      await expect(page.locator('[data-testid="panel-card"][data-panel="cbc"]')).toHaveAttribute("data-open", "true");
      await expect(hb).toBeVisible();
      await expect(hb).toHaveAttribute("href", "/hi/parameters/hemoglobin");
      await page.waitForTimeout(400); // let the 200ms open transition settle
      await page.screenshot({ path: `screenshots/night6/task2-hi-parameters-open-${vp.name}.png`, fullPage: false });

      // Multi-open: open a second panel, the first stays open.
      await page.getByTestId("panel-card-button-lipid").click();
      await expect(page.locator('[data-testid="panel-card"][data-panel="cbc"]')).toHaveAttribute("data-open", "true");
      await expect(page.locator('[data-testid="panel-card"][data-panel="lipid"]')).toHaveAttribute("data-open", "true");

      // Collapse CBC again → hidden.
      await page.getByTestId("panel-card-button-cbc").click();
      await expect(page.locator('[data-testid="panel-card"][data-panel="cbc"]')).toHaveAttribute("data-open", "false");

      // Filter auto-expands the matching panel; no-match message on nonsense.
      const search = page.getByTestId("lang-index-search");
      await search.fill("tsh");
      await expect(page.locator('[data-testid="param-card"][data-slug="tsh"]')).toBeVisible();
      await search.fill("zzzz");
      await expect(page.getByTestId("lang-index-no-results")).toBeVisible();
      await search.fill("");

      // Expand all (native label) opens every panel.
      await page.getByTestId("panels-toggle-all").click();
      for (const c of await cards.all()) await expect(c).toHaveAttribute("data-open", "true");
      expect(errors, errors.join("\n")).toHaveLength(0);
    });

    test("/ar/parameters accordion is RTL", async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto("/ar/parameters");
      const acc = page.getByTestId("lang-index-accordion");
      await expect(acc).toBeVisible();
      await expect(acc.locator("> div")).toHaveAttribute("dir", "rtl");
      const search = page.getByTestId("lang-index-search");
      await expect(search).toBeVisible();
      await expect(search).toHaveAttribute("dir", "rtl");
      expect(await search.evaluate((el) => getComputedStyle(el).textAlign)).toBe("right");

      // Panel name on the right, chevron on the left (RTL flow).
      const btn = page.getByTestId("panel-card-button-cbc");
      await expect(btn).toBeVisible();
      const name = (await btn.locator("span.font-serif").boundingBox())!;
      const chevron = (await btn.getByTestId("panel-chevron").boundingBox())!;
      expect(chevron.x).toBeLessThan(name.x);
      await btn.click();
      await expect(page.locator('[data-testid="param-card"][data-slug="hemoglobin"]')).toBeVisible();
      // Open chevron is rotated (points up) — vertical, direction-neutral.
      expect(await btn.getByTestId("panel-chevron").getAttribute("class")).toContain("rotate-180");
      // Arabic script on the panel name.
      expect(/[؀-ۿ]/.test(await btn.locator("span.font-serif").innerText())).toBe(true);
      await page.waitForTimeout(400); // let the 200ms open transition settle
      await page.screenshot({ path: `screenshots/night6/task2-ar-parameters-rtl-${vp.name}.png`, fullPage: false });
      expect(errors, errors.join("\n")).toHaveLength(0);
    });

    test("every language page: accordion + banner + working filter", async ({ page }) => {
      const errors = trackErrors(page);
      for (const lang of LANGS) {
        await page.goto(`/${lang}/parameters`);
        await expect(page.getByTestId("language-availability-banner"), lang).toBeVisible();
        await expect(page.getByTestId("panel-card").first(), lang).toBeVisible();
        await page.getByTestId("lang-index-search").fill("hem");
        await expect(page.locator('[data-testid="param-card"][data-slug="hemoglobin"]'), lang).toBeVisible();
      }
      expect(errors, errors.join("\n")).toHaveLength(0);
    });

    test("NEGATIVE: English /parameters unchanged (English labels, pillar links, no dir)", async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto("/parameters");
      await expect(page.getByTestId("parameters-filter")).toBeVisible();
      await expect(page.getByTestId("panels-toggle-all")).toHaveText("Expand all");
      await page.getByTestId("panel-card-button-cbc").click();
      await expect(page.getByTestId("panel-pillar-cbc")).toBeVisible();
      await expect(page.getByTestId("panel-count-cbc")).toContainText("parameters");
      expect(await page.getByTestId("panel-chevron").count()).toBe(0);
      expect(await page.getByTestId("param-card").count()).toBe(0);
      expect(errors, errors.join("\n")).toHaveLength(0);
    });
  });
}
