/**
 * e2e/fixes5-markers-journey.spec.ts — FIXES5 Part B: the tumour-marker pages,
 * walked as a reader does. The most reassuring, most honest content (what the
 * marker CANNOT tell you) must LEAD; benign causes must render before serious
 * ones; the calm category banner must show with no red. Both viewports.
 */
import { test, expect, type Page } from "@playwright/test";

// The twelve published markers (slug order not important).
const MARKERS = [
  "psa", "free-psa", "free-to-total-psa-ratio", "ca-125",
  "cea", "ca-19-9", "afp", "he4", "ca-15-3", "ca-27-29",
  "thyroglobulin", "calcitonin",
];

async function topY(page: Page, testid: string): Promise<number> {
  return page.getByTestId(testid).first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`fixes5 markers journey — ${vp.name}`, () => {
    test("a marker leads with what it cannot tell you, benign before serious, calm banner, no red", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1) Reach a published marker BY CLICKING from the index, not goto.
      await page.goto("/parameters");
      await page.getByTestId("parameters-filter").fill("CEA");
      await page.locator('a[href="/parameters/cea"]').first().click();
      await expect(page).toHaveURL(/\/parameters\/cea/);

      // 2) The cannot-tell-you text is the FIRST substantive content (it sits above
      //    the plain-words / lede).
      await expect(page.getByTestId("cannot-tell-you")).toBeVisible();
      expect(await topY(page, "tumour-lead")).toBeLessThan(await topY(page, "in-plain-words"));
      expect(await topY(page, "cannot-tell-you")).toBeLessThan(await topY(page, "answer-lede"));

      // 3) The benign list renders BEFORE the serious list (DOM order).
      await expect(page.getByTestId("benign-causes")).toBeVisible();
      await expect(page.getByTestId("serious-causes")).toBeVisible();
      expect(await topY(page, "benign-causes")).toBeLessThan(await topY(page, "serious-causes"));

      // 4) The category banner is visible and uses NO red token.
      const banner = page.getByTestId("tumour-marker-banner");
      await expect(banner).toBeVisible();
      const isRed = await banner.evaluate((el) => {
        const c = getComputedStyle(el).color;
        const m = c.match(/\d+/g)?.map(Number) ?? [0, 0, 0];
        // "Red" = a dominant red channel (the critical token is a strong red).
        return m[0] > 150 && m[1] < 90 && m[2] < 90;
      });
      expect(isRed, "the tumour banner must not use the critical-red token").toBe(false);

      // 5) Reload → re-assert the lead + order.
      await page.reload();
      await expect(page.getByTestId("cannot-tell-you")).toBeVisible();
      expect(await topY(page, "benign-causes")).toBeLessThan(await topY(page, "serious-causes"));

      // 6) No horizontal scroll at 390px.
      if (vp.width < 500) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test("every published marker returns 200 and leads with the banner + cannot-tell-you", async ({ page }) => {
      for (const slug of MARKERS) {
        const resp = await page.goto(`/parameters/${slug}`);
        expect(resp?.status(), slug).toBe(200);
        await expect(page.getByTestId("tumour-marker-banner"), slug).toBeVisible();
        await expect(page.getByTestId("cannot-tell-you"), slug).toBeVisible();
        expect(await topY(page, "benign-causes"), slug).toBeLessThan(await topY(page, "serious-causes"));
      }
    });
  });
}
