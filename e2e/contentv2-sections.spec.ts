import { test, expect, type Page } from "@playwright/test";

/**
 * Content V2 — Phases 3/4/6: consequences, food sources and group-range tables
 * render where authored and are ABSENT (no empty heading) where not, at both
 * viewports, with no console errors and no horizontal scroll at 390px.
 */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}
async function noHScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

for (const width of [390, 1280]) {
  test(`new sections render/omit correctly at ${width}px`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width, height: 844 });

    // vitamin D: consequences + food (both regions); no group table.
    await page.goto("/parameters/vitamin-d-25-oh");
    await expect(page.getByTestId("consequences-low")).toBeVisible();
    await expect(page.getByTestId("food-sources")).toBeVisible();
    await expect(page.getByTestId("food-india")).toBeVisible();
    await expect(page.getByTestId("food-international")).toBeVisible();
    await expect(page.getByTestId("group-ranges")).toHaveCount(0);
    if (width === 390) expect(await noHScroll(page)).toBe(true);

    // hemoglobin: group-range table present; food absent (not a nutrient).
    await page.goto("/parameters/hemoglobin");
    await expect(page.getByTestId("group-ranges")).toBeVisible();
    await expect(page.getByTestId("group-ranges").locator("th").first()).toBeVisible();
    await expect(page.getByTestId("food-sources")).toHaveCount(0);
    if (width === 390) expect(await noHScroll(page)).toBe(true);

    // creatinine: NO food section (anti-padding); group ranges present.
    await page.goto("/parameters/creatinine");
    await expect(page.getByTestId("food-sources")).toHaveCount(0);
    await expect(page.getByTestId("group-ranges")).toBeVisible();
    if (width === 390) expect(await noHScroll(page)).toBe(true);

    // MCV: a pure index — none of the three new data sections.
    await page.goto("/parameters/mcv");
    await expect(page.getByTestId("food-sources")).toHaveCount(0);
    await expect(page.getByTestId("group-ranges")).toHaveCount(0);
    if (width === 390) expect(await noHScroll(page)).toBe(true);

    expect(errors).toEqual([]);
  });
}

test("the group-range table scrolls inside its own container at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/parameters/tsh");
  const table = page.getByTestId("group-ranges");
  await expect(table).toBeVisible();
  // The scroll container wraps the table; the page itself must not scroll sideways.
  expect(await noHScroll(page)).toBe(true);
});
