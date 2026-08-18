import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 3 (rebrand) — every public page must show ReadMyReport and never the
 * old brand, at both mobile and desktop widths. Renders the real built app.
 */
const PAGES = [
  "/",
  "/login",
  "/signup",
  "/how-it-works",
  "/privacy-first",
  "/analyze",
  "/security",
] as const;

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

/** Attach console.error + pageerror collectors; ignore benign resource 404s. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (/favicon|net::ERR|Failed to load resource/i.test(text)) return;
    errors.push(`console: ${text}`);
  });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  return errors;
}

for (const vp of VIEWPORTS) {
  test.describe(`rebrand @ ${vp.name} (${vp.width}x${vp.height})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const path of PAGES) {
      test(`${path} shows ReadMyReport, never the old brand`, async ({ page }) => {
        const errors = collectErrors(page);

        const res = await page.goto(path, { waitUntil: "networkidle" });
        expect(res, `${path} response`).not.toBeNull();
        expect(res!.status(), `${path} status`).toBe(200);

        // 2. <title> contains the new brand and not the old one.
        const title = await page.title();
        expect(title, `${path} title`).toContain("ReadMyReport");
        expect(title, `${path} title`).not.toContain("AI HealthLens");

        // 3. Visible body text never contains the old brand.
        const body = await page.locator("body").innerText();
        expect(body, `${path} body`).not.toContain("AI HealthLens");

        // 4. Nav logo/brand text reads ReadMyReport.
        const logo = page.locator('header a[href="/"]').first();
        await expect(logo, `${path} logo`).toHaveText("ReadMyReport");

        // 5. No console errors or pageerrors.
        expect(errors, `${path} errors`).toEqual([]);
      });
    }

    test("footer copyright contains ReadMyReport", async ({ page }) => {
      await page.goto("/");
      const footer = await page.locator("footer").innerText();
      expect(footer).toContain("ReadMyReport");
    });

    test("login heading contains ReadMyReport", async ({ page }) => {
      await page.goto("/login");
      const body = await page.locator("body").innerText();
      expect(body).toContain("Sign in to ReadMyReport");
    });

    test("/privacy-first body contains ReadMyReport at least 3 times", async ({ page }) => {
      await page.goto("/privacy-first");
      const body = await page.locator("body").innerText();
      const count = body.split("ReadMyReport").length - 1;
      expect(count).toBeGreaterThanOrEqual(3);
    });
  });
}
