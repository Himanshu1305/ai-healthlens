import { test, expect } from "@playwright/test";

/**
 * Batch 2, Phase 3 — the sitewide repetition fix. On every parameter page the
 * plain-words orientation line and the first FAQ answer (the answer-lede =
 * whatItIs + whyTested) carry visibly DIFFERENT information. Spot-checked across
 * panels at 390×844 and 1280×800 with zero console errors and no horizontal
 * scroll at mobile width. Navigation between two parameter pages by CLICKING a
 * related link is a regression check for asset routing.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const SPOT_CHECK = [
  "hba1c", "hemoglobin", "ldl-cholesterol", "tsh", "vitamin-d-25-oh",
  "creatinine", "ferritin", "alt-sgpt", "fasting-glucose", "rbc",
];

/** Longest shared run of consecutive words (mirrors the verifier rule). */
function sharedRun(a: string, b: string): number {
  const norm = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const x = norm(a), y = norm(b);
  let best = 0;
  const dp = new Array(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i++) {
    let prev = 0;
    for (let j = 1; j <= y.length; j++) {
      const tmp = dp[j];
      dp[j] = x[i - 1] === y[j - 1] ? prev + 1 : 0;
      if (dp[j] > best) best = dp[j];
      prev = tmp;
    }
  }
  return best;
}

for (const vp of VIEWPORTS) {
  test.describe(`batch2 phase3 repetition fix (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("plain-words and first FAQ answer are distinct across spot-checked parameters", async ({ page }) => {
      for (const slug of SPOT_CHECK) {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(e.message));

        const res = await page.goto(`/parameters/${slug}`);
        expect(res?.status(), slug).toBe(200);
        await expect(page.locator("h1"), slug).toHaveCount(1);

        const ipw = (await page.getByTestId("in-plain-words").innerText()).trim();
        const lede = (await page.getByTestId("answer-lede").innerText()).trim();
        expect(ipw.length, `${slug} in-plain-words`).toBeGreaterThan(0);
        expect(lede.length, `${slug} answer-lede`).toBeGreaterThan(0);
        await expect(page.getByTestId("in-plain-words"), slug).toBeVisible();
        await expect(page.getByTestId("answer-lede"), slug).toBeVisible();
        // Visibly different information: not equal, neither contains the other,
        // and ≤ 3 shared consecutive words (the repetition rule).
        expect(ipw, slug).not.toBe(lede);
        expect(lede.includes(ipw), `${slug}: lede repeats plain-words verbatim`).toBe(false);
        expect(sharedRun(ipw, lede), `${slug} shared run`).toBeLessThanOrEqual(3);

        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollW, slug).toBeLessThanOrEqual(vp.width + 1);
        expect(errors, slug).toEqual([]);
      }
    });

    test("hba1c shows ≥ 6 doctor questions", async ({ page }) => {
      await page.goto("/parameters/hba1c");
      const questions = page.locator("[data-question-groups] li");
      expect(await questions.count()).toBeGreaterThanOrEqual(6);
    });

    test("navigate between two parameter pages by clicking a related link — no CPU/console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/parameters/hba1c");
      // A related-parameter link inside the cluster links section.
      const related = page.getByTestId("related-content").locator('a[href^="/parameters/"]').first();
      await expect(related).toBeVisible();
      await related.click();
      await expect(page).toHaveURL(/\/parameters\/[a-z0-9-]+/);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(errors).toEqual([]);
    });
  });
}
