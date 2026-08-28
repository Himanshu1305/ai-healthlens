import { test, expect } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

test.describe("sessionB pricing page", () => {
  for (const vp of VIEWPORTS) {
    test(`renders plans, lifetime offer, comparison table; single visible currency, no toggle for non-admin (${vp.name})`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto("/pricing");
      await expect(page.locator("h1")).toHaveCount(1);

      // Both plan cards + the lifetime offer.
      await expect(page.getByRole("heading", { name: /^Pro$/ })).toBeVisible();
      await expect(page.getByRole("heading", { name: /Founding lifetime/ })).toBeVisible();

      // The comparison table is a real <table> with <th>.
      const table = page.locator("table");
      await expect(table).toBeVisible();
      expect(await table.locator("th").count()).toBeGreaterThan(2);

      // Safety differentiator stated plainly.
      await expect(page.getByText(/never behind a paywall/i).first()).toBeVisible();

      // BUG 4: a non-admin visitor sees NO currency toggle...
      await expect(page.getByTestId("currency-toggle")).toHaveCount(0);
      // ...and exactly the detected currency (USD by default on localhost — no
      // cf-ipcountry header), never INR. Both are in the DOM (cacheability) but
      // the INR amount is hidden (BUG 5: no visible "≈ other currency" line).
      await expect(page.getByTestId("amount-USD").first()).toBeVisible();
      await expect(page.getByTestId("amount-INR").first()).toBeHidden();
      // Visible text (innerText excludes display:none) has USD, never INR.
      const visibleText = await page.locator("body").innerText();
      expect(visibleText).toContain("$7.99");
      expect(visibleText).not.toContain("₹299");

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("SEO: one h1, ≥3 h2 (≥2 question-form), title, meta, canonical, OG, parseable FAQ JSON-LD", async ({
    page,
  }) => {
    await page.goto("/pricing");

    await expect(page.locator("h1")).toHaveCount(1);
    const h2s = await page.locator("h2").allInnerTexts();
    expect(h2s.length).toBeGreaterThanOrEqual(3);
    expect(h2s.filter((h) => h.trim().endsWith("?")).length).toBeGreaterThanOrEqual(2);

    const title = await page.title();
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title).toMatch(/Pricing/);

    const desc = await page.locator('meta[name="description"]').getAttribute("content");
    expect(desc!.length).toBeGreaterThanOrEqual(120);
    expect(desc!.length).toBeLessThanOrEqual(155);

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toMatch(/\/pricing$/);
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);

    const ld = await page.locator('script[type="application/ld+json"]').first().innerText();
    const parsed = JSON.parse(ld);
    expect(parsed["@type"]).toBe("FAQPage");
    expect(Array.isArray(parsed.mainEntity)).toBe(true);
  });

  test("reachable by clicking from the nav (not by URL)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByRole("link", { name: /^Pricing$/ }).first().click();
    await expect(page).toHaveURL(/\/pricing/);
  });

  test("signup shows name + country fields", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.getByTestId("signup-country")).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });
});
