import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/lang-expand.spec.ts — LANG_EXPAND Task 7.0 (mandatory journey). Spanish,
 * Portuguese, Bengali and Arabic parameter pages + the /languages index, at BOTH
 * 390×844 and 1280×800, with pageerror + console-error listeners bound from step 1.
 *
 *   Part 1 — Spanish (es): native H1, range, English roundtrip, reload
 *   Part 2 — Portuguese (pt): native H1, "Ler em inglês"
 *   Part 3 — Bengali (bn): Bengali script H1, Western digits (no Bengali numerals)
 *   Part 4 — Arabic (ar): dir="rtl", Arabic H1, Western digits, range LTR, no h-scroll
 *   Part 5 — /languages: 10 live cards, all <a> with href, es/pt/bn/ar Live, roundtrip
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const LATIN = /[A-Za-zÁÉÍÓÚÑÇÃÕáéíóúñçãõ]/;
const BENGALI = /[ঀ-৿]/;
const BENGALI_DIGITS = /[০-৯]/;
const ARABIC = /[؀-ۿ]/;
const ARABIC_INDIC_DIGITS = /[٠-٩]/;

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

for (const vp of VIEWPORTS) {
  test.describe(`language expansion (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("es/pt/bn/ar parameter pages + /languages index", async ({ page, context }) => {
      const errors = trackErrors(page); // step 1: listeners bound first

      // ---- Part 1 — Spanish (es) ----
      await page.goto("/es/parameters/hemoglobin");
      const esH1 = page.getByTestId("lang-h1");
      await expect(esH1).toBeVisible();
      expect(LATIN.test(await esH1.innerText()), "es H1 latin").toBe(true);
      // step 3: range fact visible with a number.
      const esRange = page.getByTestId("lang-range-value");
      await expect(esRange).toBeVisible();
      expect(/\d/.test(await esRange.innerText()), "es range has a number").toBe(true);
      // step 4: the "Leer en inglés" link is visible (proves native Spanish chrome).
      const esEnLink = page.getByTestId("lang-english-link");
      await expect(esEnLink).toBeVisible();
      await expect(esEnLink).toContainText("Leer en inglés");
      // step 5: click → English page, assert 200.
      expect((await page.request.get("/parameters/hemoglobin")).status()).toBe(200);
      await esEnLink.getByRole("link").click();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);
      // step 6: back → Spanish renders.
      await page.goBack();
      await expect(page).toHaveURL(/\/es\/parameters\/hemoglobin$/);
      await expect(page.getByTestId("lang-h1")).toBeVisible();
      // step 7: reload.
      await page.reload();
      await expect(page.getByTestId("lang-h1")).toBeVisible();
      expect(errors, errors.join("\n")).toEqual([]); // step 8

      // ---- Part 2 — Portuguese (pt) ----
      await page.goto("/pt/parameters/hemoglobin");
      const ptH1 = page.getByTestId("lang-h1");
      await expect(ptH1).toBeVisible();
      expect(LATIN.test(await ptH1.innerText()), "pt H1 latin").toBe(true);
      await expect(page.getByTestId("lang-range-value")).toBeVisible();
      const ptEnLink = page.getByTestId("lang-english-link");
      await expect(ptEnLink).toBeVisible();
      await expect(ptEnLink).toContainText("Ler em inglês"); // step 12
      await page.reload(); // step 13
      await expect(page.getByTestId("lang-h1")).toBeVisible();

      // ---- Part 3 — Bengali (bn) ----
      await page.goto("/bn/parameters/hemoglobin");
      const bnH1 = page.getByTestId("lang-h1");
      await expect(bnH1).toBeVisible();
      expect(BENGALI.test(await bnH1.innerText()), "bn H1 Bengali script").toBe(true); // step 16
      // step 17: no tofu — no Unicode replacement char in the rendered text.
      const bnBody = await page.locator("body").innerText();
      expect(bnBody.includes("�"), "bn no tofu (U+FFFD)").toBe(false);
      // step 18: range in Western digits, no Bengali numerals.
      const bnRange = await page.getByTestId("lang-range-value").innerText();
      expect(/\d/.test(bnRange), "bn range western digits").toBe(true);
      expect(BENGALI_DIGITS.test(bnBody), "bn no Bengali numerals").toBe(false);
      // step 19: English link visible + resolves.
      const bnEnLink = page.getByTestId("lang-english-link");
      await expect(bnEnLink).toBeVisible();
      expect((await page.request.get("/parameters/hemoglobin")).status()).toBe(200);
      await page.reload(); // step 20
      await expect(page.getByTestId("lang-h1")).toBeVisible();

      // ---- Part 4 — Arabic (ar, RTL) ----
      await page.goto("/ar/parameters/hemoglobin");
      // step 23: dir="rtl" present on a wrapper element.
      await expect(page.locator('[dir="rtl"]').first()).toBeVisible();
      const arH1 = page.getByTestId("lang-h1");
      await expect(arH1).toBeVisible();
      expect(ARABIC.test(await arH1.innerText()), "ar H1 Arabic script").toBe(true); // step 24
      // step 25: NO Arabic-Indic numerals anywhere in the rendered text.
      const arBody = await page.locator("body").innerText();
      expect(ARABIC_INDIC_DIGITS.test(arBody), "ar no Arabic-Indic numerals").toBe(false);
      expect(arBody.includes("�"), "ar no tofu (U+FFFD)").toBe(false);
      // step 26: the range (ValueLine equivalent) is visible and renders LTR
      // (low→high left-to-right, Western digits) even on the RTL page.
      const arRange = page.getByTestId("lang-range-value");
      await expect(arRange).toBeVisible();
      expect(await arRange.getAttribute("dir"), "ar range dir=ltr").toBe("ltr");
      // step 27: no horizontal scroll at this viewport.
      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientW = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollW, "ar no h-scroll").toBeLessThanOrEqual(clientW + 1);
      // step 28: English link visible + resolves.
      const arEnLink = page.getByTestId("lang-english-link");
      await expect(arEnLink).toBeVisible();
      await arEnLink.getByRole("link").click();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);
      await page.goBack();
      await page.reload(); // step 29
      await expect(page.getByTestId("lang-h1")).toBeVisible();
      expect(errors, errors.join("\n")).toEqual([]); // step 30

      // ---- Part 5 — /languages index ----
      await page.goto("/languages");
      await expect(page.getByTestId("languages-h1")).toBeVisible();
      // step 32: 10 live cards (en, hi, te, kn, ml, ta, es, pt, bn, ar).
      await expect(page.getByTestId("language-card")).toHaveCount(10);
      // step 33: every Live card is an <a> with a non-empty href.
      const cardLinks = page.getByTestId("language-card-link");
      await expect(cardLinks).toHaveCount(10);
      for (const link of await cardLinks.all()) {
        expect(await link.evaluate((el) => el.tagName.toLowerCase()), "card is <a>").toBe("a");
        expect((await link.getAttribute("href"))?.length ?? 0, "card href non-empty").toBeGreaterThan(0);
      }
      // step 34: es/pt/bn/ar visible with a "Live" badge.
      for (const code of ["es", "pt", "bn", "ar"]) {
        const card = page.locator(`[data-testid="language-card"][data-lang="${code}"]`);
        await expect(card).toBeVisible();
        await expect(card.getByTestId("language-status")).toContainText("Live");
      }
      // step 35: click the Arabic card — navigates to the Arabic page.
      await page.locator('[data-testid="language-card"][data-lang="ar"] [data-testid="language-card-link"]').click();
      await expect(page).toHaveURL(/\/ar\/parameters\/hemoglobin$/);
      // step 36: back → /languages renders.
      await page.goBack();
      await expect(page).toHaveURL(/\/languages$/);
      await expect(page.getByTestId("languages-h1")).toBeVisible();
      // step 37: signed out — /languages fully readable (no login wall).
      await context.clearCookies();
      await page.goto("/languages");
      await expect(page.getByTestId("languages-h1")).toBeVisible();
      await expect(page.getByTestId("language-card").first()).toBeVisible();
      // step 38: zero console errors, zero pageerrors across the whole journey.
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
