/**
 * e2e/session2.spec.ts — the mandatory Session 2 (SEO/AEO/GEO) journey.
 *
 * All 37 steps at BOTH viewports (390×844 and 1280×800), with pageerror AND
 * console-error listeners from step 1. Every surface here is PUBLIC (answer
 * blocks, pattern pages, condition pages, schema, Hindi Romanised FAQ, internal
 * linking, editorial pages, llms.txt), so the journey runs without auth.
 */
import { test, expect, type Page } from "@playwright/test";

function trackErrors(page: Page): { pageErrors: string[]; consoleErrors: string[] } {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  return { pageErrors, consoleErrors };
}

async function jsonLdTypes(page: Page): Promise<Array<Record<string, unknown>>> {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const out: Array<Record<string, unknown>> = [];
  for (const b of blocks) {
    const parsed = JSON.parse(b);
    for (const o of Array.isArray(parsed) ? parsed : [parsed]) out.push(o);
  }
  return out;
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`Session 2 SEO journey — ${vp.name}`, () => {
    test(`all 37 steps hold, zero console errors`, async ({ page, baseURL }) => {
      const { pageErrors, consoleErrors } = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ---- Part 1 — Answer-first blocks -----------------------------------
      await page.goto("/parameters/hemoglobin");
      const answer = page.getByTestId("answer-block");
      await expect(answer).toBeVisible();
      // It is the first meaningful content — above the H1.
      const aBox = await answer.boundingBox();
      const hBox = await page.getByRole("heading", { level: 1 }).boundingBox();
      expect(aBox && hBox && aBox.y < hBox.y).toBe(true);
      const answerText = (await answer.textContent()) ?? "";
      expect(/\d/.test(answerText)).toBe(true); // a number (the range)
      expect(/ICMR-NIN|WHO|ADA|RSSDI|KDIGO|AASLD|NCEP|BSH|Endocrine/.test(answerText)).toBe(true);
      expect(answerText.trim().split(/\s+/).length).toBeLessThanOrEqual(90);
      await page.reload();
      await expect(page.getByTestId("answer-block")).toBeVisible();

      // ---- Part 2 — Pattern pages -----------------------------------------
      await page.goto("/patterns/low-hemoglobin-low-mcv");
      await expect(page.getByTestId("pattern-h1")).toBeVisible();
      await expect(page.getByTestId("pattern-cannot-determine")).toBeVisible();
      for (const slug of ["hemoglobin", "mcv"]) {
        const res = await page.request.get(`/parameters/${slug}`);
        expect(res.status(), slug).toBe(200);
      }
      const sitemap = await (await page.request.get("/sitemap.xml")).text();
      expect(sitemap).toContain("/patterns/low-hemoglobin-low-mcv");
      await page.goto("/patterns/high-tsh-normal-ft4");
      await expect(page.getByTestId("pattern-h1")).toBeVisible();
      await expect(page.getByTestId("pattern-cannot-determine")).toBeVisible();
      expect(pageErrors, pageErrors.join("\n")).toEqual([]);

      // ---- Part 3 — Condition pages ---------------------------------------
      await page.goto("/conditions/diabetes");
      const condH1 = (await page.getByTestId("condition-h1").textContent()) ?? "";
      expect(condH1.toLowerCase()).toContain("evaluating");
      expect(condH1.toLowerCase()).not.toContain("diagnos");
      for (const slug of ["hba1c", "fasting-glucose"]) {
        const res = await page.request.get(`/parameters/${slug}`);
        expect(res.status(), slug).toBe(200);
      }
      await page.goto("/conditions/pcos");
      expect(((await page.locator("body").textContent()) ?? "").toLowerCase()).not.toContain("you have pcos");
      await page.reload();
      await expect(page.getByTestId("condition-h1")).toBeVisible();

      // ---- Part 4 — Schema validation -------------------------------------
      await page.goto("/parameters/hemoglobin");
      const nodes = await jsonLdTypes(page);
      const mwp = nodes.find((n) => n["@type"] === "MedicalWebPage");
      expect(mwp, "MedicalWebPage present").toBeTruthy();
      expect(mwp!.lastReviewed, "lastReviewed").toBeTruthy();
      expect(mwp!.reviewedBy, "reviewedBy").toBeTruthy();
      expect(mwp!.inLanguage).toBe("en");

      // ---- Part 5 — Hindi pages and Romanised phrases ---------------------
      await page.goto("/hi/parameters/hemoglobin");
      // The FAQ is in a Disclosure (collapsed on mobile) — expand it if needed.
      const expandHiFaq = async () => {
        const toggle = page.getByTestId("hi-faq").getByRole("button").first();
        if ((await toggle.count()) && (await toggle.isVisible())) {
          if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
        }
      };
      await expandHiFaq();
      // At least one FAQ question in Latin script (Romanised Hindi) is visible.
      const romanized = page.getByTestId("hi-faq-item").filter({ hasText: /kya hota hai|normal range/i }).first();
      await expect(romanized).toBeVisible();
      // ...and its Devanagari answer is present.
      expect(/[ऀ-ॿ]/.test((await romanized.textContent()) ?? "")).toBe(true);
      await page.reload();
      await expect(page.getByTestId("hi-faq")).toBeVisible();

      // ---- Part 6 — Internal linking --------------------------------------
      await page.goto("/parameters/hemoglobin");
      const related = page.getByTestId("related-parameters");
      await related.scrollIntoViewIfNeeded();
      await expect(related).toBeVisible();
      await expect(related.getByRole("link", { name: "Ferritin", exact: true })).toBeVisible();
      // A pattern link is present in the network block.
      await expect(page.getByTestId("related-patterns")).toBeVisible();
      await related.getByRole("link", { name: "Ferritin", exact: true }).click();
      await expect(page).toHaveURL(/\/parameters\/ferritin/);

      // ---- Part 7 — Editorial pages signed out ----------------------------
      await page.context().clearCookies();
      await page.goto("/about/methodology");
      await expect(page.getByTestId("methodology-page")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(/methodology/i);
      await page.goto("/about/medical-safety");
      await expect(page.getByTestId("medical-safety-page")).toBeVisible();
      const llms = await page.request.get("/llms.txt");
      expect(llms.status()).toBe(200);
      expect((await llms.text()).split("\n")[0].trim()).toBe("# ReadMyReport");

      // ---- All steps — zero console errors / pageerrors -------------------
      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(
        consoleErrors.filter((e) => !/favicon|manifest|404|the server responded with a status of/i.test(e)),
        consoleErrors.join("\n"),
      ).toEqual([]);
    });
  });
}
