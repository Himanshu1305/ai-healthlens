import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/language-hub.spec.ts — Language Hub session, Task 4.0 (mandatory journey).
 *
 * Full discovery journey at BOTH 390×844 and 1280×800, with pageerror AND
 * console-error listeners bound from step 1:
 *   Part 1 — discover the hub from the English page via the globe button
 *   Part 2 — hub content (live cards, coming-soon, back link), zero errors
 *   Part 3 — language-page roundtrip (Hindi), reload, browser-back
 *   Part 4 — globe button absent on a parameter with no language versions
 *   Part 5 — the /languages index via the footer link
 *   Part 6 — signed-out user can read both surfaces (no login wall)
 *
 * Counts are cross-checked WITHIN the rendered pages (e.g. Hindi count === Telugu
 * count, both 15) rather than importing app modules, since Playwright specs do not
 * resolve the "@/" path alias. hemoglobin has 6 live languages: en, hi, te, kn,
 * ml, ta.
 */

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

// A real English parameter with NO native-language version (globe must be absent).
const NO_LANG_SLUG = "wbc";

/** Bind pageerror + console-error listeners; returns the collected messages. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

/** Extract the integer parameter-count from a live language card's count line. */
async function cardCount(page: Page, lang: string): Promise<number> {
  const text = await page
    .locator(`[data-testid="language-card"][data-lang="${lang}"] [data-testid="language-count"]`)
    .innerText();
  return parseInt(text.replace(/[^0-9]/g, ""), 10);
}

for (const vp of VIEWPORTS) {
  test.describe(`language hub journey (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("full discovery journey — hub, roundtrip, index, signed-out", async ({ page, context }) => {
      const errors = trackErrors(page); // step 1: listeners bound first

      // ---- Part 1 — discovery from the English page (clicking from home) ----
      await page.goto("/");
      await page.locator('footer a[href="/parameters"]').first().click();
      await expect(page).toHaveURL(/\/parameters$/);
      await page.getByTestId("parameters-filter").fill("Hemoglobin");
      await page.locator('a[href="/parameters/hemoglobin"]').first().click();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);

      // step 2/3: globe button visible with correct count (en + 5 Indian = 6).
      const globe = page.getByTestId("globe-languages");
      await expect(globe).toBeVisible();
      await expect(globe).toContainText("languages");
      await expect(globe).toContainText("6");

      // step 4: click the globe → the hub.
      await globe.getByRole("link").click();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin\/languages$/);

      // step 5: hub H1 visible.
      await expect(page.getByTestId("hub-h1")).toBeVisible();

      // step 6: breadcrumb shows the parameter name + "All languages".
      const crumb = page.getByTestId("hub-breadcrumb");
      await expect(crumb).toContainText("Hemoglobin"); // real English canonical
      await expect(crumb).toContainText("All languages");

      // ---- Part 2 — hub page content ----
      // step 7: exactly 6 live cards (en, hi, te, kn, ml, ta).
      const liveCards = page.getByTestId("live-lang-card");
      await expect(liveCards).toHaveCount(6);

      // step 8: every live card has a visible native name + a working href.
      const cards = await liveCards.all();
      const hrefs: string[] = [];
      for (const card of cards) {
        const native = card.getByTestId("live-lang-native");
        await expect(native).toBeVisible();
        expect((await native.innerText()).trim().length).toBeGreaterThan(0);
        const href = await card.getAttribute("href");
        expect(href, "live card has href").toBeTruthy();
        hrefs.push(href!);
      }
      // (also Task 4.2) every language link returns 200.
      for (const href of hrefs) {
        const res = await page.request.get(href);
        expect(res.status(), `${href} status`).toBe(200);
      }
      // click one (English card) → 200 page → back to the hub.
      await page.locator('[data-testid="live-lang-card"][data-lang="en"]').click();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);
      await page.goBack();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin\/languages$/);

      // step 9: Spanish + Portuguese in Coming soon, visible, NOT clickable.
      const coming = page.getByTestId("coming-soon-card");
      await expect(coming).toHaveCount(2);
      await expect(page.locator('[data-testid="coming-soon-card"][data-lang="es"]')).toBeVisible();
      await expect(page.locator('[data-testid="coming-soon-card"][data-lang="pt"]')).toBeVisible();
      for (const card of await coming.all()) {
        const isLink = await card.evaluate(
          (el) => el.tagName.toLowerCase() === "a" || !!el.querySelector("a") || !!el.closest("a"),
        );
        expect(isLink, "coming-soon card must not be a link").toBe(false);
      }

      // step 10: back link visible + resolves.
      const back = page.getByTestId("hub-back-link");
      await expect(back).toBeVisible();
      await back.click();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin$/);
      await page.goBack();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin\/languages$/);

      // step 11: zero console errors + pageerrors so far.
      expect(errors, errors.join("\n")).toEqual([]);

      // ---- Part 3 — language page roundtrip ----
      // step 12: click Hindi card → the Hindi parameter page.
      await page.locator('[data-testid="live-lang-card"][data-lang="hi"]').click();
      await expect(page).toHaveURL(/\/hi\/parameters\/hemoglobin$/);
      // step 13: the Devanagari H1 is visible.
      const hiH1 = page.getByTestId("hi-h1");
      await expect(hiH1).toBeVisible();
      expect(/[ऀ-ॿ]/.test(await hiH1.innerText()), "Devanagari H1").toBe(true);
      // step 14: a link back to English is visible.
      await expect(page.getByTestId("hi-english-link")).toBeVisible();
      // step 15: reload — still renders.
      await page.reload();
      await expect(page.getByTestId("hi-h1")).toBeVisible();
      // step 16: browser back → the hub renders correctly.
      await page.goBack();
      await expect(page).toHaveURL(/\/parameters\/hemoglobin\/languages$/);
      await expect(page.getByTestId("hub-h1")).toBeVisible();

      // ---- Part 4 — globe button absent when no languages ----
      // step 17/18: a parameter with no native versions shows no globe button.
      await page.goto(`/parameters/${NO_LANG_SLUG}`);
      await expect(page.getByTestId("globe-languages")).toHaveCount(0);

      // ---- Part 5 — the /languages index ----
      // step 19: reach /languages via the footer link.
      await page.goto("/");
      await page.locator('footer a[href="/languages"]').first().click();
      await expect(page).toHaveURL(/\/languages$/);
      // step 20: H1 visible.
      await expect(page.getByTestId("languages-h1")).toBeVisible();
      // step 21: iterate all language cards — each has a count + status badge.
      const langCards = page.getByTestId("language-card");
      await expect(langCards).toHaveCount(8); // en, hi, te, kn, ml, ta + es, pt
      for (const card of await langCards.all()) {
        await expect(card.getByTestId("language-count")).toBeVisible();
        await expect(card.getByTestId("language-status")).toBeVisible();
      }
      // step 22: Hindi count matches the canonical Hindi count. publishedLangPages("hi")
      // is 0 (Hindi lives in a separate module), so cross-check against Telugu — both
      // cover the same 15 parameters — and assert it is non-zero.
      const hiCount = await cardCount(page, "hi");
      const teCount = await cardCount(page, "te");
      expect(hiCount).toBeGreaterThan(0);
      expect(hiCount).toBe(teCount);
      // step 23: Spanish + Portuguese show Coming soon.
      await expect(
        page.locator('[data-testid="language-card"][data-lang="es"] [data-testid="language-status"]'),
      ).toContainText("Coming soon");
      await expect(
        page.locator('[data-testid="language-card"][data-lang="pt"] [data-testid="language-status"]'),
      ).toContainText("Coming soon");
      // step 24: reload — still renders.
      await page.reload();
      await expect(page.getByTestId("languages-h1")).toBeVisible();

      // ---- Part 6 — signed-out user (no login wall) ----
      // step 25: sign out completely (no session cookies).
      await context.clearCookies();
      // step 26/27: the hub is fully readable signed out.
      await page.goto("/parameters/hemoglobin/languages");
      await expect(page.getByTestId("hub-h1")).toBeVisible();
      await expect(page.getByTestId("live-lang-card").first()).toBeVisible();
      // step 28/29: /languages is fully readable signed out.
      await page.goto("/languages");
      await expect(page.getByTestId("languages-h1")).toBeVisible();
      await expect(page.getByTestId("language-card").first()).toBeVisible();

      // step 30: zero console errors + pageerrors across the whole journey.
      expect(errors, errors.join("\n")).toEqual([]);

      // No horizontal scroll at this viewport on the two new pages.
      for (const url of ["/parameters/hemoglobin/languages", "/languages"]) {
        await page.goto(url);
        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollW, `${url} no h-scroll`).toBeLessThanOrEqual(vp.width + 1);
      }
    });
  });
}
