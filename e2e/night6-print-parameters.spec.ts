import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { trackErrors } from "./night6-helpers";

/**
 * e2e/night6-print-parameters.spec.ts — NIGHT6 Task 9. Print layout for parameter
 * pages: nav hidden, answer-first block + value bands + doctor questions + FAQ +
 * sources visible, no horizontal overflow, screen layout unchanged, and a long
 * page prints fully to PDF. Both viewports.
 */
const overflows = () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;

for (const vp of [{ name: "mobile", width: 390, height: 844 }, { name: "desktop", width: 1280, height: 800 }]) {
  test.describe(`NIGHT6 Task 9 — print (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("POSITIVE: print media hides nav, shows the answer-first block, bands, questions, FAQ, sources", async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto("/parameters/hemoglobin");
      await page.emulateMedia({ media: "print" });
      await expect(page.locator("header").first()).toBeHidden();
      await expect(page.locator("footer").first()).toBeHidden();
      await expect(page.getByTestId("param-share-lang-bar")).toBeHidden();
      await expect(page.getByTestId("parameter-cta")).toBeHidden();
      await expect(page.getByTestId("related-content")).toBeHidden();

      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByTestId("answer-block")).toBeVisible();
      await expect(page.getByTestId("band-table").first()).toBeVisible();
      await expect(page.getByTestId("doctor-questions")).toBeVisible();
      await expect(page.getByTestId("faq-block").locator("[data-disclosure-body]")).toBeVisible();
      await expect(page.getByTestId("sources").locator("[data-disclosure-body]")).toBeVisible();

      expect(await page.evaluate(overflows), "no horizontal overflow in print").toBe(false);
      await page.screenshot({ path: `screenshots/night6/task9-print-hemoglobin-${vp.name}.png`, fullPage: false });
      expect(errors, errors.join("\n")).toHaveLength(0);
    });

    test("NEGATIVE: screen layout unchanged (share bar, CTA and nav still visible on screen)", async ({ page }) => {
      await page.goto("/parameters/hemoglobin");
      await page.emulateMedia({ media: "screen" });
      await expect(page.getByTestId("param-share-lang-bar")).toBeVisible();
      await expect(page.getByTestId("parameter-cta")).toBeVisible();
      await expect(page.locator("header").first()).toBeVisible();
      expect(await page.evaluate(overflows)).toBe(false);
    });

    test("POSITIVE: a language parameter page (/hi) prints without the share/language chrome", async ({ page }) => {
      await page.goto("/hi/parameters/hemoglobin");
      await page.emulateMedia({ media: "print" });
      await expect(page.locator("header").first()).toBeHidden();
      await expect(page.getByTestId("whatsapp-share").first()).toBeHidden();
      await expect(page.getByTestId("hi-answer")).toBeVisible();
    });
  });
}

test("EDGE: a very long parameter page prints every section (PDF, multi-page, nothing cut)", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "page.pdf() is Chromium-only");
  await page.goto("/parameters/hemoglobin");
  await page.emulateMedia({ media: "print" });
  // Every print-visible section is laid out with a real height (not clipped to 0).
  for (const id of ["answer-block", "doctor-questions", "faq-block", "sources"]) {
    const box = await page.getByTestId(id).first().boundingBox();
    expect(box && box.height, id).toBeGreaterThan(10);
  }
  const pdf = await page.pdf({ format: "A4", printBackground: false });
  const doc = await PDFDocument.load(pdf);
  expect(doc.getPageCount()).toBeGreaterThan(1);
});
