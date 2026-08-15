import { test, expect } from "@playwright/test";

test.describe("how-it-works page", () => {
  test("renders 200 with disclaimer, negative positioning, emergency notice, CTA", async ({ page }) => {
    const res = await page.goto("/how-it-works");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.getByTestId("medical-disclaimer").first()).toBeVisible();
    await expect(page.getByText(/not a diagnostic/i).first()).toBeVisible();
    await expect(page.getByText(/emergency services/i).first()).toBeVisible();
    const cta = page.getByRole("link", { name: /analyze your first report/i });
    await expect(cta).toHaveAttribute("href", "/upload");
  });

  test("JSON-LD contains FAQPage", async ({ page }) => {
    await page.goto("/how-it-works");
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(ld).toContain('"@type":"FAQPage"');
  });

  test("nav 'How it works' link points to /how-it-works", async ({ page }) => {
    // The primary nav is a hamburger on mobile (default viewport); the inline
    // links live in the desktop nav, so assert at a desktop width.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const link = page.getByRole("navigation").getByRole("link", { name: "How it works" }).first();
    await expect(link).toHaveAttribute("href", "/how-it-works");
  });

  test.describe("desktop", () => {
    test.use({ viewport: { width: 1280, height: 800 } });
    test("renders on desktop", async ({ page }) => {
      const res = await page.goto("/how-it-works");
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  });
});
