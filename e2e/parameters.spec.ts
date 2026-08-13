import { test, expect } from "@playwright/test";

test.describe("parameter pages", () => {
  test("index + sample pages render 200 with h1", async ({ page }) => {
    for (const path of [
      "/parameters",
      "/parameters/hemoglobin",
      "/parameters/ldl-cholesterol",
      "/parameters/tsh",
      "/parameters/vitamin-d-25-oh",
      "/parameters/alt-sgpt",
    ]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
    }
  });

  test("a parameter page has disclaimer, upload CTA, MedicalWebPage JSON-LD", async ({ page }) => {
    await page.goto("/parameters/ldl-cholesterol");
    await expect(page.getByTestId("medical-disclaimer").first()).toBeVisible();
    const cta = page.getByTestId("parameter-cta").getByRole("link");
    await expect(cta).toHaveAttribute("href", "/upload");
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(ld).toContain('"@type":"MedicalWebPage"');
  });

  test("invalid parameter → 404", async ({ page }) => {
    const res = await page.goto("/parameters/not-a-real-parameter");
    expect(res?.status()).toBe(404);
  });
});
