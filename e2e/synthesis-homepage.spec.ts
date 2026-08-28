import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/synthesis-homepage.spec.ts — Phase 4 homepage privacy declaration.
 */
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];
const HERO_H1 = "Your lab report shouldn't require a medical degree to understand.";

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

for (const vp of VIEWPORTS) {
  test(`privacy declaration renders, h1 unchanged (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const errors = trackErrors(page);
    await page.goto("/");

    // The hero H1 is unchanged (exact string) — proves a section-only addition.
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(HERO_H1);

    const section = page.getByTestId("privacy-declaration");
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();
    await expect(page.getByTestId("privacy-safety-line")).toContainText(
      "Safety information is never behind a paywall",
    );

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("the read-more link navigates to /privacy-first", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("privacy-declaration").scrollIntoViewIfNeeded();
  await page.getByTestId("privacy-declaration").getByRole("link", { name: /what happens to your report/i }).click();
  await expect(page).toHaveURL(/\/privacy-first$/);
});
