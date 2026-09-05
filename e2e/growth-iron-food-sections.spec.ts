import { test, expect } from "@playwright/test";

/**
 * e2e/growth-iron-food-sections.spec.ts — GROWTH Task 2. The iron-study parameter
 * pages show a food section that links to the iron hub and carries an absorption
 * note. Journey (pageerror listener from step 1): /parameters/ferritin → food
 * section visible → click the iron-hub link → /foods/iron-rich-foods loads → back
 * → reload → zero pageerrors.
 */
const IRON_PARAMS = ["ferritin", "transferrin", "serum-iron", "tibc"];

test("each iron parameter page shows a food section, hub link and absorption note", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  for (const slug of IRON_PARAMS) {
    await page.goto(`/parameters/${slug}`);
    const section = page.getByTestId("parameter-food-section");
    await expect(section, slug).toBeVisible();
    await expect(section.getByTestId("parameter-food-hub"), slug).toBeVisible();
    await expect(section.getByTestId("parameter-food-absorption"), slug).toBeVisible();
  }
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});

test("journey: ferritin → iron hub → back → reload, zero pageerrors", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  await page.goto("/parameters/ferritin");
  const section = page.getByTestId("parameter-food-section");
  await expect(section).toBeVisible();

  await section.getByTestId("parameter-food-hub").click();
  await expect(page).toHaveURL(/\/foods\/iron-rich-foods$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/parameters\/ferritin$/);
  await page.reload();
  await expect(page.getByTestId("parameter-food-section")).toBeVisible();

  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});
