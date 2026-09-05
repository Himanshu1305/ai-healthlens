import { test, expect } from "@playwright/test";

/**
 * e2e/growth-food-images.spec.ts — GROWTH Task 1. Ten more food pages now carry a
 * verified Wikimedia Commons image. Positive: iterate every image-bearing food page
 * (.all()) and assert alt is meaningful, attribution is visible and src is non-empty.
 * Edge: a food page with no image renders cleanly (no broken <img>). Journey: reach
 * /foods/pomegranate by CLICKING from the index; pageerror listener from step 1.
 */

// The ten foods sourced this session (Tier 1 first, then Tier 2).
const NEW_IMAGE_FOODS = [
  "pomegranate", "jaggery", "lentils", "ragi", "drumstick-leaves",
  "amaranth-leaves", "bitter-gourd", "fenugreek", "jamun", "amla",
];

test("every newly imaged food page: meaningful alt, visible attribution, real src", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  for (const slug of NEW_IMAGE_FOODS) {
    await page.goto(`/foods/${slug}`);
    const fig = page.getByTestId("food-image");
    await expect(fig, slug).toBeVisible();

    const imgs = await fig.locator("img").all();
    expect(imgs.length, slug).toBeGreaterThan(0);
    for (const img of imgs) {
      const alt = (await img.getAttribute("alt")) ?? "";
      expect(alt.length, `${slug} alt`).toBeGreaterThan(10);
      const src = (await img.getAttribute("src")) ?? "";
      expect(src, `${slug} src`).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      await expect(img, slug).toHaveJSProperty("loading", "lazy");
    }
    await expect(page.getByTestId("food-image-credit"), slug).toBeVisible();
  }
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});

test("a food page with no sourced image renders cleanly (no broken img)", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  // Apple has no sourced image — the figure must be absent, and the page still
  // renders its H1 and opening with no empty <img> src on the page.
  await page.goto("/foods/apple");
  await expect(page.getByTestId("food-h1")).toBeVisible();
  await expect(page.getByTestId("food-image")).toHaveCount(0);
  const emptySrcImgs = await page.locator('img[src=""]').all();
  expect(emptySrcImgs.length).toBe(0);
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});

test("journey: click through to pomegranate, image + attribution visible, survives reload", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  await page.goto("/foods");
  await page.getByRole("link", { name: /pomegranate/i }).first().click();
  await expect(page).toHaveURL(/\/foods\/pomegranate$/);

  const fig = page.getByTestId("food-image");
  await expect(fig).toBeVisible();
  await expect(page.getByTestId("food-image-credit")).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("food-image").locator("img")).toBeVisible();
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});
