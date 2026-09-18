import { test, expect } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { hasDb, adminClient, createUser, seedReport, signIn, setLang, trackErrors, type SeedParam } from "./night6-helpers";

/**
 * e2e/night6-results-i18n.spec.ts — NIGHT6 Task 5. A Pro reader with a flagged
 * report sets rmr_lang_pref to ml / bn / ar / es / pt → the results page renders
 * the triage signal + Part A heading in that language; Arabic renders RTL; English
 * (pref 'en') is unchanged. pageerror listener from step 1; screenshots at
 * 390×844 for every language (+ Arabic at 1280×800). Gated on Supabase service
 * credentials (a real session + seeded report).
 */
const FLAGGED: SeedParam[] = [
  { name: "Hemoglobin", value: 10.1, unit: "g/dL", low: 12, high: 15, flag: "low" },
  { name: "Ferritin", value: 8, unit: "ng/mL", low: 15, high: 150, flag: "low" },
  { name: "TSH", value: 6.4, unit: "mIU/L", low: 0.4, high: 4, flag: "high" },
  { name: "Fasting Glucose", value: 88, unit: "mg/dL", low: 70, high: 100, flag: "normal" },
];

const LANGS = [
  { code: "ml", script: /[ഀ-ൿ]/ },
  { code: "bn", script: /[ঀ-৿]/ },
  { code: "ar", script: /[؀-ۿ]/ },
  { code: "es", script: /(resultado|laboratorio|médico|rango)/i },
  { code: "pt", script: /(resultado|laboratório|médico|intervalo)/i },
] as const;

/** The exact translated strings, read from the shipped locale files. */
const msgs = (code: string) =>
  JSON.parse(readFileSync(`locales/${code}.json`, "utf8")) as Record<string, Record<string, string>>;

test.describe("NIGHT6 Task 5 — results page in ml / bn / ar / es / pt", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  let user: { uid: string; email: string };
  let reportId: string;

  test.beforeAll(async () => {
    admin = adminClient();
    user = await createUser(admin, "pro", "i18n");
    reportId = await seedReport(admin, user.uid, FLAGGED);
  });
  test.afterAll(async () => {
    if (admin && user) await admin.auth.admin.deleteUser(user.uid).catch(() => {});
  });

  test("POSITIVE: triage signal + Part A heading render in each language (390×844)", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, user.email);
    for (const { code, script } of LANGS) {
      await setLang(page, code);
      await page.goto(`/results/${reportId}`);
      const triage = page.getByTestId("summary-triage");
      await expect(triage, code).toBeVisible();
      expect(script.test(await triage.innerText()), `${code} triage in language`).toBe(true);
      const partA = page.getByTestId("summary-part-a");
      await expect(partA, code).toBeVisible();
      const m = msgs(code).results;
      await expect(partA.locator("p").first(), `${code} Part A heading`).toHaveText(m.summaryStandOut);
      const triageText = await triage.innerText();
      expect([m.triageAllClear, m.triageRoutine, m.triageTimely].some((t) => triageText.includes(t)), `${code} triage sentence`).toBe(true);
      // Page wrapper carries lang + dir.
      const wrapper = page.locator(`main [lang="${code}"]`).first();
      await expect(wrapper).toHaveAttribute("dir", code === "ar" ? "rtl" : "ltr");
      await triage.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `screenshots/night6/task5-results-${code}-390.png`, fullPage: false });
    }
    expect(errors, errors.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: Arabic results page renders RTL (1280×800)", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, user.email);
    await setLang(page, "ar");
    await page.goto(`/results/${reportId}`);
    const wrapper = page.locator('main [lang="ar"]').first();
    await expect(wrapper).toHaveAttribute("dir", "rtl");
    expect(await wrapper.evaluate((el) => getComputedStyle(el).direction)).toBe("rtl");
    const triage = page.getByTestId("summary-triage");
    await expect(triage).toBeVisible();
    expect(await triage.evaluate((el) => getComputedStyle(el).direction)).toBe("rtl");
    // No horizontal overflow in RTL.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow).toBe(false);
    await page.screenshot({ path: "screenshots/night6/task5-results-ar-1280.png", fullPage: false });
    expect(errors, errors.join("\n")).toHaveLength(0);
  });

  test("NEGATIVE: rmr_lang_pref = 'en' → English results, ltr", async ({ page }) => {
    const errors = trackErrors(page);
    await signIn(page, user.email);
    await setLang(page, "en");
    await page.goto(`/results/${reportId}`);
    await expect(page.getByTestId("summary-triage")).toBeVisible();
    await expect(page.getByTestId("summary-triage")).toContainText(/results|appointment|doctor/i);
    await expect(page.locator('main [lang="en"]').first()).toHaveAttribute("dir", "ltr");
    await expect(page.getByTestId("summary-part-a")).toContainText("What stands out");
    expect(errors, errors.join("\n")).toHaveLength(0);
  });
});
