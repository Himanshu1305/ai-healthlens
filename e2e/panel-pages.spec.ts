import { test, expect, type Page } from "@playwright/test";
import { HINDI_PARAMETERS } from "../content/hi/parameters";

/**
 * e2e/panel-pages.spec.ts — PANELS Task 5.0 (mandatory journey). The CBC/LFT/KFT/
 * Lipid panel parameter pages across languages, at BOTH 390×844 and 1280×800, with
 * pageerror + console-error listeners bound from step 1.
 *
 *   Part 1 — CBC discovery in Hindi (search → RBC → page → panel/range → English link)
 *   Part 2 — LFT SGOT/AST in Spanish (range, English name kept, no banned phrase)
 *   Part 3 — KFT eGFR in Telugu (derived — mentions creatinine, no tofu)
 *   Part 4 — Lipid HDL in Bengali (Bengali script, no Bengali numerals)
 *   Part 5 — Lipid LDL in Arabic (RTL, Western digits, no h-scroll)
 *   Part 6 — Hindi index shows 44 cards; search sgot / ldl
 *   Part 7 — signed out: Arabic RBC page readable, zero errors
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const DEVANAGARI = /[ऀ-ॿ]/;
const TELUGU = /[ఀ-౿]/;
const BENGALI = /[ঀ-৿]/;
const BENGALI_DIGIT = /[০-৯]/;
const ARABIC = /[؀-ۿ]/;
const ARABIC_INDIC = /[٠-٩]/;
const LATIN = /[A-Za-zÁÉÍÓÚÑáéíóúñ]/;

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

for (const vp of VIEWPORTS) {
  test.describe(`panel pages journey (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("CBC/LFT/KFT/Lipid panel pages across languages", async ({ page, context }) => {
      const errors = trackErrors(page); // step 1: listeners bound first

      // ---- Part 1 — CBC discovery flow (Hindi) ----
      await page.goto("/hi/parameters"); // step 1
      const hiSearch = page.getByTestId("lang-index-search");
      await hiSearch.fill("rbc"); // step 2
      const rbcCard = page.locator('[data-testid="param-card"][data-slug="rbc"]');
      await expect(rbcCard).toBeVisible();
      await rbcCard.click(); // step 3
      await expect(page).toHaveURL(/\/hi\/parameters\/rbc$/);
      const hiH1 = page.getByTestId("hi-h1");
      await expect(hiH1).toBeVisible(); // step 4
      expect(DEVANAGARI.test(await hiH1.innerText()), "Devanagari H1").toBe(true);
      const hiBody = await page.locator("body").innerText();
      expect(hiBody.includes("M/µL"), "range mentions M/µL").toBe(true); // step 5
      expect(hiBody.includes("CBC"), "panel CBC mentioned").toBe(true); // step 6
      const hiEn = page.getByTestId("hi-english-link"); // step 7
      await expect(hiEn).toBeVisible();
      const enHref = await hiEn.locator("a").first().getAttribute("href").catch(() => null);
      const enTarget = enHref ?? (await hiEn.getAttribute("href"));
      expect((enTarget ?? "").includes("/parameters/rbc")).toBe(true);
      expect((await page.request.get("/parameters/rbc")).status()).toBe(200);
      await page.goBack(); // step 8
      await expect(page).toHaveURL(/\/hi\/parameters$/);
      await expect(page.getByTestId("param-card").first()).toBeVisible();
      await page.reload(); // step 9
      await expect(page.getByTestId("lang-index-h1")).toBeVisible();
      // step 10 — errors checked at the end.

      // ---- Part 2 — LFT SGOT/AST in Spanish ----
      await page.goto("/es/parameters/sgot-ast"); // step 11
      const esH1 = page.getByTestId("lang-h1");
      await expect(esH1).toBeVisible(); // step 12
      expect(LATIN.test(await esH1.innerText()), "Spanish H1").toBe(true);
      const esBody = await page.locator("body").innerText();
      expect(/10[–-]40\s*U\/L/.test(esBody), "range 10–40 U/L").toBe(true); // step 13
      expect(esBody.includes("SGOT") || esBody.includes("AST"), "SGOT/AST kept").toBe(true); // step 14
      expect(/\b(cura|trata|medicamento|diagnosticar)/i.test(esBody), "no banned es phrase").toBe(false); // step 15
      await page.reload(); // step 16
      await expect(page.getByTestId("lang-h1")).toBeVisible();

      // ---- Part 3 — KFT eGFR in Telugu (derived) ----
      await page.goto("/te/parameters/egfr"); // step 17
      const teH1 = page.getByTestId("lang-h1");
      await expect(teH1).toBeVisible(); // step 18
      expect(TELUGU.test(await teH1.innerText()), "Telugu H1").toBe(true);
      const teBody = await page.locator("body").innerText();
      expect(/creatinine|calculat/i.test(teBody), "eGFR derived/creatinine").toBe(true); // step 19
      expect(teBody.includes("�"), "no tofu (U+FFFD)").toBe(false); // step 20

      // ---- Part 4 — Lipid HDL in Bengali ----
      await page.goto("/bn/parameters/hdl-cholesterol"); // step 21
      const bnH1 = page.getByTestId("lang-h1");
      await expect(bnH1).toBeVisible(); // step 22
      expect(BENGALI.test(await bnH1.innerText()), "Bengali H1").toBe(true);
      const bnBody = await page.locator("body").innerText();
      expect(bnBody.includes("�"), "no tofu").toBe(false); // step 23
      const bnRange = await page.getByTestId("lang-range-value").innerText();
      expect(BENGALI_DIGIT.test(bnRange), "no Bengali numerals in range").toBe(false); // step 24
      await page.reload(); // step 25
      await expect(page.getByTestId("lang-h1")).toBeVisible();

      // ---- Part 5 — Lipid LDL in Arabic (RTL) ----
      await page.goto("/ar/parameters/ldl-cholesterol"); // step 26
      await expect(page.locator('[dir="rtl"]').first()).toBeVisible(); // step 27
      const arH1 = page.getByTestId("lang-h1");
      await expect(arH1).toBeVisible(); // step 28
      expect(ARABIC.test(await arH1.innerText()), "Arabic H1").toBe(true);
      const arBody = await page.locator("body").innerText();
      expect(ARABIC_INDIC.test(arBody), "Western digits only (no Arabic-Indic)").toBe(false); // step 29
      const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientW = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollW, "no horizontal scroll").toBeLessThanOrEqual(clientW + 1); // step 30
      await page.reload(); // step 31
      await expect(page.getByTestId("lang-h1")).toBeVisible();

      // ---- Part 6 — Hindi index (card count follows HINDI_PARAMETERS) ----
      await page.goto("/hi/parameters"); // step 32
      // NIGHT6 — accordion: a multi-panel item (ESR) renders in each panel, so count distinct slugs.
      await expect(page.getByTestId("param-card").first()).toBeAttached(); // step 33
      expect(new Set(await page.getByTestId("param-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")))).size).toBe(HINDI_PARAMETERS.length);
      const idxSearch = page.getByTestId("lang-index-search");
      await idxSearch.fill("sgot"); // step 34
      await expect(page.locator('[data-testid="param-card"][data-slug="sgot-ast"]')).toBeVisible();
      await idxSearch.fill("ldl"); // step 35
      await expect(page.locator('[data-testid="param-card"][data-slug="ldl-cholesterol"]')).toBeVisible();
      await idxSearch.fill(""); // step 36
      expect(new Set(await page.getByTestId("param-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")))).size).toBe(HINDI_PARAMETERS.length);

      // ---- Part 7 — signed out ----
      await context.clearCookies(); // step 37
      await page.goto("/ar/parameters/rbc"); // step 38
      await expect(page.getByTestId("lang-h1")).toBeVisible(); // step 39 — readable, no login wall
      await expect(page.locator('[dir="rtl"]').first()).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]); // step 40 / step 10
    });
  });
}
