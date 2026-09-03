import { test, expect } from "@playwright/test";

test.describe("navigation", () => {
  test("desktop nav renders and every primary link is 200", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("nav-learn")).toBeVisible();
    for (const path of ["/parameters", "/how-it-works", "/pricing", "/learn"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
    }
  });

  test("Learn dropdown reveals categories + All articles", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByTestId("nav-learn").click();
    await expect(page.getByRole("menuitem", { name: "All articles" })).toBeVisible();
  });

  test("footer has a Learn column", async ({ page }) => {
    await page.goto("/");
    const learn = page.getByTestId("footer-learn");
    await expect(learn).toBeVisible();
    await expect(learn.getByRole("link", { name: "Parameters" })).toBeVisible();
  });

  test("mobile hamburger opens the full-screen panel", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByTestId("nav-hamburger").click();
    await expect(page.getByTestId("mobile-menu")).toBeVisible();
    // Parameters is the accordion toggle (a button) on mobile now (NAV N3), not a link.
    await expect(page.getByTestId("mobile-nav-parameters")).toBeVisible();
  });
});

test.describe("site search", () => {
  test("opens, accepts input, shows results, navigates on Enter", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByTestId("search-trigger").first().click();
    const input = page.getByTestId("search-input");
    await expect(input).toBeVisible();
    await input.fill("hemoglobin");
    await expect(page.getByRole("option").first()).toBeVisible();
    await input.press("Enter");
    await expect(page).toHaveURL(/\/parameters\/hemoglobin/);
  });

  test("empty query shows popular suggestions", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByTestId("search-trigger").first().click();
    await expect(page.getByTestId("search-popular")).toBeVisible();
  });

  test("/search with no q renders the prompt state and is noindex", async ({ page }) => {
    await page.goto("/search");
    await expect(page.getByTestId("search-prompt")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });

  test("/search?q= renders results for a real query", async ({ page }) => {
    await page.goto("/search?q=cholesterol");
    await expect(page.locator("h1")).toContainText("cholesterol");
    await expect(page.getByRole("link", { name: /Cholesterol/ }).first()).toBeVisible();
  });

  test("gibberish query degrades to an empty state (no crash)", async ({ page }) => {
    await page.goto("/search?q=zzzqqqxyz");
    await expect(page.getByTestId("search-empty")).toBeVisible();
  });
});
