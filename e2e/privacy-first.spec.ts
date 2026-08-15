import { test, expect } from "@playwright/test";

test.describe("privacy-first page", () => {
  test("renders with the data flow, comparison table, and honesty section", async ({ page }) => {
    const res = await page.goto("/privacy-first");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toContainText("your lab report");
    await expect(page.getByTestId("data-flow")).toBeVisible();
    await expect(page.getByTestId("comparison-table")).toBeVisible();
    await expect(page.getByTestId("never-say")).toBeVisible();
    await expect(page.getByTestId("promises")).toBeVisible();
  });

  test("FAQPage JSON-LD is present", async ({ page }) => {
    await page.goto("/privacy-first");
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(scripts.join(" ")).toContain('"FAQPage"');
  });

  test("uses no red/critical elements", async ({ page }) => {
    await page.goto("/privacy-first");
    const html = await page.content();
    expect(html).not.toContain("status-critical");
  });

  test("is reachable from the footer and links from the upload page", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByTestId("footer-learn").getByRole("link", { name: /Privacy/ }),
    ).toBeVisible();
    await page.goto("/upload");
    await expect(
      page.getByTestId("upload-privacy-link").getByRole("link"),
    ).toHaveAttribute("href", "/privacy-first");
  });

  test("renders without horizontal scroll on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/privacy-first");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(overflow).toBe(true);
  });
});
