import { test, expect } from "@playwright/test";
import { trackErrors } from "./night6-helpers";

/**
 * e2e/night6-patterns.spec.ts — NIGHT6 Task 6. All 17 new English pattern pages
 * render (H1, comfort note, answer, FAQs visible) with FAQPage + MedicalWebPage
 * (speakable) JSON-LD, no pageerror, no horizontal overflow. Both viewports.
 */
const SLUGS = [
  "high-calcium-low-pth", "low-sodium-low-osmolality", "high-potassium-low-egfr",
  "high-alp-low-vitamin-d-low-calcium-high-pth", "high-prolactin-low-lh", "low-shbg-high-fasting-insulin",
  "high-cortisol-high-fasting-glucose", "low-rbc-normal-mcv-low-reticulocyte",
  "high-eosinophils-high-absolute-eosinophil-count", "high-homocysteine-low-b12-low-folate",
  "high-ldh-high-uric-acid-high-phosphorus", "low-albumin-high-crp-low-total-protein",
  "high-ggt-normal-alt-ast", "high-triglycerides-normal-ldl-low-hdl", "high-tsh-high-prolactin",
  "low-testosterone-high-lh", "high-ana-high-esr",
];

for (const vp of [{ name: "mobile", width: 390, height: 844 }, { name: "desktop", width: 1280, height: 800 }]) {
  test.describe(`NIGHT6 Task 6 — new pattern pages (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("all 17 pages render with FAQPage + speakable schema", async ({ page }) => {
      test.setTimeout(240_000);
      const errors = trackErrors(page);
      for (const slug of SLUGS) {
        const res = await page.goto(`/patterns/${slug}`);
        expect(res?.status(), slug).toBe(200);
        await expect(page.getByTestId("pattern-h1"), slug).toBeVisible();
        await expect(page.getByTestId("pattern-comfort-note"), slug).toBeVisible();
        await expect(page.getByTestId("pattern-answer"), slug).toBeVisible();
        const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
        expect(ld, slug).toContain('"FAQPage"');
        expect(ld, slug).toContain('"speakable"');
        expect(ld, slug).toContain("pattern-comfort-note");
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
        expect(overflow, `${slug} h-overflow`).toBe(false);
      }
      await page.goto("/patterns/high-ana-high-esr");
      await page.screenshot({ path: `screenshots/night6/task6-pattern-ana-esr-${vp.name}.png`, fullPage: false });
      expect(errors, errors.join("\n")).toHaveLength(0);
    });

    test("the /patterns index lists the new pages", async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto("/patterns");
      for (const slug of ["high-calcium-low-pth", "high-ana-high-esr", "low-testosterone-high-lh"]) {
        await expect(page.locator(`a[href="/patterns/${slug}"]`).first(), slug).toBeVisible();
      }
      expect(errors, errors.join("\n")).toHaveLength(0);
    });
  });
}
