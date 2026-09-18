import { test, expect } from "@playwright/test";
import { trackErrors } from "./night6-helpers";

/**
 * e2e/night6-conditions.spec.ts — NIGHT6 Task 7. The 10 new condition pages (and
 * the 5 updated ones) render with the "This condition is characterised by" line,
 * MedicalWebPage + FAQPage + speakable JSON-LD, and never "you have". Both viewports.
 */
const NEW = [
  "anaemia-of-chronic-disease", "thalassaemia-trait", "folate-deficiency", "hyperprolactinaemia",
  "osteoporosis-osteopenia", "hypercalcaemia", "hyponatraemia", "hyperkalaemia", "eosinophilia", "low-testosterone",
];
const UPDATED = ["vitamin-b12-deficiency", "nafld-masld", "hypothyroidism", "hyperthyroidism", "gout"];

for (const vp of [{ name: "mobile", width: 390, height: 844 }, { name: "desktop", width: 1280, height: 800 }]) {
  test.describe(`NIGHT6 Task 7 — condition pages (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("all 10 new + 5 updated pages render the characterised-by line and schema", async ({ page }) => {
      test.setTimeout(240_000);
      const errors = trackErrors(page);
      for (const slug of [...NEW, ...UPDATED]) {
        const res = await page.goto(`/conditions/${slug}`);
        expect(res?.status(), slug).toBe(200);
        await expect(page.getByTestId("condition-h1"), slug).toBeVisible();
        const about = page.getByTestId("condition-characterised");
        await expect(about, slug).toBeVisible();
        await expect(about, slug).toContainText("This condition is characterised by");
        const body = (await page.locator("main").innerText()).toLowerCase();
        expect(body.includes("you have"), `${slug}: "you have"`).toBe(false);
        const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
        for (const k of ['"MedicalWebPage"', '"FAQPage"', '"speakable"', '"MedicalCondition"']) expect(ld, `${slug} ${k}`).toContain(k);
      }
      await page.goto("/conditions/hyperprolactinaemia");
      await page.screenshot({ path: `screenshots/night6/task7-condition-hyperprolactinaemia-${vp.name}.png`, fullPage: false });
      expect(errors, errors.join("\n")).toHaveLength(0);
    });
  });
}
