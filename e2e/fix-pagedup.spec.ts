import { test, expect } from "@playwright/test";

/**
 * Duplication fix, Phase 1 — the parameter-page lede no longer repeats the
 * "What is X?" / "Why is X tested?" sections. Verified at 390×844 and 1280×800
 * across 10 parameters spanning panels: HTTP 200, exactly one h1, the lede text
 * and the "What is X?" section text are NOT identical, the "Why is X tested?"
 * text is not contained in the lede, zero console errors/pageerrors, and no
 * horizontal scroll at 390px. At least one page is reached by CLICKING from the
 * /parameters index rather than by typing its URL.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const PARAMS: { slug: string; canonical: string }[] = [
  { slug: "hba1c", canonical: "HbA1c" },
  { slug: "hemoglobin", canonical: "Hemoglobin" },
  { slug: "rbc", canonical: "RBC" },
  { slug: "wbc", canonical: "WBC" },
  { slug: "ldl-cholesterol", canonical: "LDL Cholesterol" },
  { slug: "tsh", canonical: "TSH" },
  { slug: "creatinine", canonical: "Creatinine" },
  { slug: "vitamin-d-25-oh", canonical: "Vitamin D (25-OH)" },
  { slug: "ferritin", canonical: "Ferritin" },
  { slug: "alt-sgpt", canonical: "ALT (SGPT)" },
];

/** Normalise text for a robust "same sentences" comparison. */
function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

for (const vp of VIEWPORTS) {
  test.describe(`fix-pagedup lede ≠ sections (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const { slug, canonical } of PARAMS) {
      test(`/parameters/${slug} — lede is distinct from the sections`, async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(e.message));

        const res = await page.goto(`/parameters/${slug}`);
        expect(res?.status(), slug).toBe(200);
        await expect(page.locator("h1"), slug).toHaveCount(1);

        const lede = (await page.getByTestId("answer-lede").innerText()).trim();
        expect(lede.length, `${slug}: empty lede`).toBeGreaterThan(0);

        // The "What is X?" section paragraph = the <p> right after that exact h2.
        const whatIsPara = page
          .locator("section", { has: page.getByRole("heading", { name: `What is ${canonical}?`, exact: true }) })
          .locator("p")
          .first();
        const whatIs = (await whatIsPara.innerText()).trim();

        // The "Why is X tested?" section paragraph.
        const whyPara = page
          .locator("section", { has: page.getByRole("heading", { name: `Why is ${canonical} tested?`, exact: true }) })
          .locator("p")
          .first();
        const why = (await whyPara.innerText()).trim();

        // Core assertion: the lede and the "What is X?" text are NOT identical.
        expect(norm(lede), `${slug}: lede === What-is section`).not.toBe(norm(whatIs));
        // The lede must not be the old whatItIs+whyTested concatenation either.
        expect(norm(lede), `${slug}: lede === whatItIs+whyTested`).not.toBe(norm(`${whatIs} ${why}`));
        // The "Why is X tested?" text must not be contained in the lede.
        expect(norm(lede).includes(norm(why)), `${slug}: why-text inside lede`).toBe(false);

        // No horizontal scroll at mobile width.
        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollW, slug).toBeLessThanOrEqual(vp.width + 1);
        expect(errors, `${slug}: console/pageerrors`).toEqual([]);
      });
    }

    test("reach a parameter page by CLICKING from /parameters — lede ≠ What-is section", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/parameters");
      // A specific parameter page (exclude panel pillar links).
      const link = page.locator('a[href^="/parameters/"]:not([href*="/panels"])').first();
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL(/\/parameters\/[a-z0-9-]+/);
      await expect(page.locator("h1")).toHaveCount(1);

      const lede = norm(await page.getByTestId("answer-lede").innerText());
      // The first <section> on a parameter page is the "What is X?" section.
      const whatIs = norm(await page.locator("section").first().locator("p").first().innerText());
      expect(lede.length).toBeGreaterThan(0);
      expect(whatIs.length).toBeGreaterThan(0);
      expect(lede).not.toBe(whatIs);
      expect(errors).toEqual([]);
    });
  });
}
