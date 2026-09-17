import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/synthesis-homepage.spec.ts — homepage privacy + hero (HOMEPAGE_REDESIGN).
 * The privacy differentiator is the trust strip + a link to /privacy-first; the
 * hero H1 is "Understand the report. Not just the numbers."
 */
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

for (const vp of VIEWPORTS) {
  test(`trust strip renders, single h1 (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const errors = trackErrors(page);
    await page.goto("/");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText("Understand the report.");
    await expect(page.locator("h1")).toContainText("Not just the numbers.");

    const strip = page.getByTestId("privacy-trust-strip");
    await strip.scrollIntoViewIfNeeded();
    await expect(strip).toBeVisible();
    await expect(strip).toContainText("Never used to train AI");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("the privacy-commitment link navigates to /privacy-first", async ({ page }) => {
  await page.goto("/");
  const link = page.getByTestId("privacy-first-link").getByRole("link");
  await link.scrollIntoViewIfNeeded();
  await link.click();
  await expect(page).toHaveURL(/\/privacy-first$/);
});
