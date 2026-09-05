import { test, expect } from "@playwright/test";

/**
 * e2e/overnight2-food-images.spec.ts — OVERNIGHT2 Task 19. On a food page that has a
 * Wikimedia image, the <img> has non-empty alt, a real src, lazy loading and a
 * visible attribution; the image still loads after reload. Uses /foods/spinach
 * (a verified image). Pageerror listener from step 1.
 */
test("food page image has alt, attribution and lazy loading", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  await page.goto("/foods/spinach");
  const fig = page.getByTestId("food-image");
  await expect(fig).toBeVisible();

  const img = fig.locator("img");
  await expect(img).toHaveJSProperty("loading", "lazy");
  expect((await img.getAttribute("alt"))?.length ?? 0).toBeGreaterThan(10);
  expect(await img.getAttribute("src")).toMatch(/^https:\/\/upload\.wikimedia\.org\//);

  await expect(page.getByTestId("food-image-credit")).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("food-image").locator("img")).toBeVisible();
  expect(pageErrors, pageErrors.join(" | ")).toEqual([]);
});
