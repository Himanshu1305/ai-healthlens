import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/bigbatch-food-journey.spec.ts — the food-page journey at 390 and 1280, with a
 * pageerror + console-error listener from step 1. Covers an individual food page,
 * its cited nutrition table, the round trip to a parameter page's food section and
 * on to the hub, and public (un-gated) access for a free user.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Bigbatch-Food-Pw-1!z";

function trackErrors(page: Page): { pageErrors: string[]; consoleErrors: string[] } {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  return { pageErrors, consoleErrors };
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test(`food journey — ${vp.name}: /foods/spinach → parameter → hub`, async ({ page }) => {
    const { pageErrors, consoleErrors } = trackErrors(page);
    await page.setViewportSize({ width: vp.width, height: vp.height });

    // 1 — navigate to /foods/spinach by CLICKING from /foods.
    await page.goto("/foods");
    await page.getByTestId("food-index-link").filter({ hasText: "Spinach" }).click();
    await expect(page).toHaveURL(/\/foods\/spinach/);

    // 2 — H1 contains "Spinach".
    await expect(page.getByTestId("food-h1")).toBeVisible();
    await expect(page.getByTestId("food-h1")).toContainText(/Spinach/i);

    // 3 — the nutrition table has ≥8 rows.
    const rows = page.getByTestId("food-nutrient-row");
    expect(await rows.count()).toBeGreaterThanOrEqual(8);

    // 4 — every row shows a nutrient name, a value, and a citation source.
    for (const row of await rows.all()) {
      await expect(row.getByTestId("food-nutrient-name")).toBeVisible();
      await expect(row.getByTestId("food-nutrient-value")).toBeVisible();
      await expect(row.getByTestId("food-nutrient-source")).toBeVisible();
    }

    // 5 — click through to the haemoglobin parameter page (spinach → iron → haemoglobin).
    const hbLink = page.getByTestId("food-param-page-link").filter({ hasText: /Haemoglobin/i }).first();
    await expect(hbLink).toBeVisible();
    await hbLink.click();
    await expect(page).toHaveURL(/\/parameters\/hemoglobin/);

    // 6 — the food section is visible on the parameter page.
    const card = page.getByTestId("parameter-food-card");
    await expect(card).toBeVisible();

    // 7 — the hub link in the food section goes to /foods/iron-rich-foods.
    await page.getByTestId("parameter-food-hub-link").click();
    await expect(page).toHaveURL(/\/foods\/iron-rich-foods/);

    // 8 — reload the food page — it still renders.
    await page.goto("/foods/spinach");
    await page.reload();
    await expect(page.getByTestId("food-nutrient-table")).toBeVisible();
    if (vp.width === 390) {
      const noX = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
      expect(noX).toBe(true);
    }

    // 11 — zero console errors and pageerrors.
    expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
  });
}

test.describe("food journey — free user (Supabase fixture)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.use({ viewport: { width: 390, height: 844 } });
  let admin: SupabaseClient;
  const cleanup: Array<() => Promise<void>> = [];
  test.beforeAll(() => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });
  test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

  test("9 — a signed-in free user can read food pages (public, not gated)", async ({ page }) => {
    const email = `bb-food-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
    const uid = data.user!.id;
    cleanup.push(async () => { await admin.auth.admin.deleteUser(uid).catch(() => {}); });
    await admin.from("profiles").update({ plan: "free" }).eq("id", uid);
    await seedOnboardingConsent(admin, uid);

    await page.goto("/login?next=%2Fdashboard");
    const f = page.getByTestId("password-form");
    await f.locator('input[name="email"]').fill(email);
    await f.locator('input[name="password"]').fill(PW);
    await f.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});

    // Food pages are public — a free user reads them fully, nothing blurred.
    await page.goto("/foods/pomegranate");
    await expect(page.getByTestId("food-nutrient-table")).toBeVisible();
    expect(await page.getByTestId("food-nutrient-row").count()).toBeGreaterThanOrEqual(8);
    await expect(page.getByTestId("food-parameters")).toBeVisible();
  });
});
