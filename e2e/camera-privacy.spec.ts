import { test, expect } from "@playwright/test";

/**
 * Phase 7 Playwright: the /privacy-first page renders the honest two-path
 * disclosure (PDF read on our server, photo sent to Gemini to read the numbers)
 * at 390px and 1280px, with one h1, no horizontal scroll, and zero console
 * errors.
 */
test.describe("camera: two-path privacy disclosure", () => {
  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`renders both paths at ${vp.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const res = await page.goto("/privacy-first");
      expect(res?.status()).toBe(200);
      expect(await page.locator("h1").count()).toBe(1);

      const body = await page.locator("main, body").first().innerText();
      // PDF path + photo path, and the photo path names Gemini.
      expect(body).toMatch(/\bPDF\b/);
      expect(body).toMatch(/\bphoto\b/i);
      expect(body).toMatch(/Gemini/);
      // Deletion timing stated.
      expect(body).toMatch(/deleted within seconds/i);

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
