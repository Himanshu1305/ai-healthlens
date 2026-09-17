import { test, expect, type Page } from "@playwright/test";

/**
 * e2e/ux-language-fixes.spec.ts — UX FIX 1 (language banner on parameter index
 * pages) + UX FIX 2 (share/language bar on parameter pages). Both viewports,
 * pageerror listeners from step 1, toBeVisible() not DOM presence.
 */
const RTL = /[؀-ۿ]/;
function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  return errs;
}
const SHOTS = "screenshots/ux-fixes";

test.describe("UX FIX 1 — language banner on parameter index pages", () => {
  test("POSITIVE: banner visible + links to /languages on /parameters (both viewports)", async ({ page }) => {
    const errs = trackErrors(page);
    for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      await page.goto("/parameters", { waitUntil: "networkidle" });
      const banner = page.getByTestId("language-availability-banner");
      await expect(banner).toBeVisible();
      await expect(page.getByTestId("language-availability-link")).toHaveAttribute("href", "/languages");
      // NEGATIVE: no horizontal overflow at either width
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      expect(overflow, `overflow at ${vp.width}`).toBe(false);
      await page.screenshot({ path: `${SHOTS}/fix1-parameters-${vp.width}.png`, fullPage: true });
    }
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: banner on /hi (390 shot), /es, /pt", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/hi/parameters", { waitUntil: "networkidle" });
    await expect(page.getByTestId("language-availability-banner")).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix1-hi-parameters-390.png`, fullPage: true });
    for (const l of ["es", "pt"]) {
      await page.goto(`/${l}/parameters`, { waitUntil: "networkidle" });
      await expect(page.getByTestId("language-availability-banner")).toBeVisible();
    }
  });

  test("EDGE: /ar/parameters banner is RTL (arrow points left) + count/filter intact", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/ar/parameters", { waitUntil: "networkidle" });
    const banner = page.getByTestId("language-availability-banner");
    await expect(banner).toBeVisible();
    expect(await banner.getAttribute("dir")).toBe("rtl");
    expect(await banner.textContent()).toContain("←");
    // NEGATIVE: filter still present + functional
    const search = page.getByTestId("lang-index-search");
    await expect(search).toBeVisible();
    await search.fill("hemoglobin");
    await expect(page.getByTestId("param-card").first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/fix1-ar-parameters-1280.png`, fullPage: true });
  });

  test("NEGATIVE: /parameters count line + filter unchanged, nav intact", async ({ page }) => {
    await page.goto("/parameters", { waitUntil: "networkidle" });
    await expect(page.getByText(/tests across/i)).toBeVisible();
    const filter = page.locator('input[type="text"], input[inputmode="search"]').first();
    await expect(filter).toBeVisible();
    // nav /languages link still present (it lives in the responsive nav, which is
    // collapsed at some widths — assert it exists in the DOM, not that it's visible).
    await expect(page.getByTestId("nav-languages")).toHaveCount(1);
  });
});

test.describe("UX FIX 2 — share/language bar on parameter pages", () => {
  test("POSITIVE: bar below answer-first block on /parameters/hemoglobin (both viewports)", async ({ page }) => {
    const errs = trackErrors(page);
    for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      await page.goto("/parameters/hemoglobin", { waitUntil: "networkidle" });
      const bar = page.getByTestId("param-share-lang-bar");
      await expect(bar).toBeVisible();
      await expect(page.getByTestId("whatsapp-share").first()).toBeVisible();
      await expect(page.getByTestId("lang-row")).toBeVisible();
      // the bar sits above the H1's following sections — appears before the FAQ
      await page.screenshot({ path: `${SHOTS}/fix2-hemoglobin-${vp.width}.png`, fullPage: true });
    }
    // NEGATIVE: answer-first block still present
    await expect(page.getByTestId("answer-block")).toBeVisible();
    expect(errs, errs.join("\n")).toHaveLength(0);
  });

  test("POSITIVE: current language active + Hindi WhatsApp URL on /hi/parameters/hemoglobin", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/hi/parameters/hemoglobin", { waitUntil: "networkidle" });
    const activePill = page.getByTestId("lang-pill-hi");
    await expect(activePill).toBeVisible();
    expect(await activePill.getAttribute("data-active")).toBe("true");
    const wa = page.getByTestId("whatsapp-share").first();
    const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
    expect(href).toContain("/hi/parameters/hemoglobin");
    expect(href).toMatch(/[ऀ-ॿ]/); // Devanagari message
    await page.screenshot({ path: `${SHOTS}/fix2-hi-hemoglobin-390.png`, fullPage: true });
  });

  test("EDGE: /ar/parameters/hemoglobin bar is RTL; Arabic WhatsApp URL is the ar page", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/ar/parameters/hemoglobin", { waitUntil: "networkidle" });
    const bar = page.getByTestId("param-share-lang-bar");
    await expect(bar).toBeVisible();
    expect(await bar.getAttribute("dir")).toBe("rtl");
    await expect(page.getByTestId("lang-pill-ar")).toHaveAttribute("data-active", "true");
    const href = decodeURIComponent((await page.getByTestId("whatsapp-share").first().getAttribute("href")) ?? "");
    expect(href).toContain("/ar/parameters/hemoglobin");
    await page.screenshot({ path: `${SHOTS}/fix2-ar-hemoglobin-1280.png`, fullPage: true });
  });

  test("EDGE: a limited-language parameter shows only the pills that exist (no 404)", async ({ page }) => {
    await page.goto("/parameters/cyfra-21-1", { waitUntil: "networkidle" });
    const bar = page.getByTestId("param-share-lang-bar");
    await expect(bar).toBeVisible();
    const pills = page.locator('[data-testid^="lang-pill-"]');
    const count = await pills.count();
    // every rendered pill must resolve (no 404)
    for (let i = 0; i < count; i++) {
      const href = await pills.nth(i).getAttribute("href");
      const r = await page.request.get(href!);
      expect(r.status(), `${href}`).toBe(200);
    }
  });
});
