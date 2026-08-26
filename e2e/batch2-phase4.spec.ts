import { test, expect } from "@playwright/test";

/**
 * Batch 2, Phase 4 — the lipid panel pillar lists parameters in clinical order,
 * LDL before Total Cholesterol. Checked at 390×844 and 1280×800 with zero
 * console errors and no horizontal scroll at mobile width. Navigating from the
 * panel to the LDL parameter page by CLICKING is an asset-routing regression.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`batch2 phase4 lipid clinical ordering (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("lipid panel shows LDL before Total Cholesterol", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      const res = await page.goto("/parameters/panels/lipid");
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);

      const body = await page.locator("body").innerText();
      const ldlIdx = body.indexOf("LDL");
      const tcIdx = body.indexOf("Total Cholesterol");
      expect(ldlIdx, "LDL present").toBeGreaterThan(-1);
      expect(tcIdx, "Total Cholesterol present").toBeGreaterThan(-1);
      expect(ldlIdx, "LDL appears before Total Cholesterol").toBeLessThan(tcIdx);

      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollW).toBeLessThanOrEqual(vp.width + 1);
      expect(errors).toEqual([]);
    });

    test("navigate from the lipid panel to the LDL parameter page by clicking — no CPU/console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/parameters/panels/lipid");
      const ldlLink = page.locator('a[href="/parameters/ldl-cholesterol"]').first();
      await expect(ldlLink).toBeVisible();
      await ldlLink.click();
      await expect(page).toHaveURL(/\/parameters\/ldl-cholesterol/);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(errors).toEqual([]);
    });
  });
}
