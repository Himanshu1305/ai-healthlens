import { test, expect } from "@playwright/test";

test.describe("SEO routes", () => {
  test("GET /sitemap.xml → 200 XML with entries", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("xml");
    const body = await res.text();
    expect(body).toContain("<urlset");
    expect(body).toContain("/parameters/");
  });

  test("GET /robots.txt → 200 with correct rules", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("Disallow: /api/");
    expect(body).toContain("Disallow: /dashboard");
    expect(body).not.toContain("Disallow: /learn");
    expect(body).toContain("GPTBot");
  });

  test("GET /llms.txt → 200", async ({ request }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("ReadMyReport");
    expect(body).not.toContain("AI HealthLens");
  });

  test("login page is noindex", async ({ page }) => {
    await page.goto("/login");
    const content = await page
      .locator('meta[name="robots"]')
      .first()
      .getAttribute("content");
    expect(content).toContain("noindex");
  });
});
