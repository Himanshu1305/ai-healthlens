import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/bigbatch-nav-journey.spec.ts — the nav journey at 390 and 1280, with a
 * pageerror + console-error listener from step 1. Covers the "All parameters" link
 * (BIGBATCH 1.2) and the hover-intent close DELAY (1.1) — the submenu must stay open
 * while the cursor travels in a straight line from the trigger toward a panel.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Bigbatch-Nav-Pw-1!z";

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
  const isMobile = vp.width === 390;

  test(`nav journey — ${vp.name}: All parameters + hover intent`, async ({ page }) => {
    const { pageErrors, consoleErrors } = trackErrors(page);
    await page.setViewportSize({ width: vp.width, height: vp.height });

    // 1 — homepage.
    await page.goto("/");

    // 2 — open the Parameters menu (hover on desktop, tap on mobile).
    const openParams = async () => {
      if (isMobile) {
        await page.getByTestId("nav-hamburger").click();
        await page.getByTestId("mobile-nav-parameters").click();
      } else {
        await page.getByTestId("nav-parameters").hover();
      }
    };
    await openParams();

    // 3 — "All parameters" is visible.
    await expect(page.getByTestId("mega-all-parameters")).toBeVisible();

    // 4 — clicking it loads /parameters.
    await page.getByTestId("mega-all-parameters").click();
    await expect(page).toHaveURL(/\/parameters$/);
    await expect(page.locator("h1")).toBeVisible();

    // 5 — back, re-open.
    await page.goBack();
    await page.waitForLoadState("domcontentloaded");

    // 6 — DESKTOP hover-intent: the submenu stays open while the cursor moves in a
    // straight line from the trigger toward a panel name (crossing the 8px gap).
    if (!isMobile) {
      await page.getByTestId("nav-parameters").hover();
      const mega = page.getByTestId("parameters-mega-menu");
      await expect(mega).toBeVisible();
      const trig = await page.getByTestId("nav-parameters").boundingBox();
      const panel = await page.getByTestId("mega-panel-lipid").boundingBox();
      if (trig && panel) {
        const start = { x: trig.x + trig.width / 2, y: trig.y + trig.height / 2 };
        const end = { x: panel.x + panel.width / 2, y: panel.y + panel.height / 2 };
        // Move in several steps along the path (through the gap) — the delay holds it.
        for (let s = 1; s <= 8; s++) {
          await page.mouse.move(
            start.x + ((end.x - start.x) * s) / 8,
            start.y + ((end.y - start.y) * s) / 8,
          );
          await page.waitForTimeout(15);
        }
      }
      // Still open after the traverse (the hover-intent delay did its job).
      await expect(mega).toBeVisible();

      // 7 — click a panel → the panel page loads.
      await page.getByTestId("mega-panel-lipid").click();
      await page.getByTestId("mega-param-link").first().waitFor();
      const ldl = page.getByRole("link", { name: "LDL Cholesterol", exact: true });
      await expect(ldl).toBeVisible();
      // 8 — click a parameter → it loads.
      await ldl.click();
      await expect(page).toHaveURL(/\/parameters\/ldl-cholesterol/);
    } else {
      // Mobile: tap a panel, tap a parameter.
      await openParams();
      await page.getByTestId("mobile-panel-lipid").click();
      const ldl = page.getByTestId("mobile-panel-params-lipid").getByRole("link", { name: "LDL Cholesterol", exact: true });
      await expect(ldl).toBeVisible();
      await ldl.click();
      await expect(page).toHaveURL(/\/parameters\/ldl-cholesterol/);
    }

    // 9 — reload → nav renders.
    await page.reload();
    await expect(isMobile ? page.getByTestId("nav-hamburger") : page.getByTestId("nav-parameters")).toBeVisible();

    // 12 — zero console errors and pageerrors.
    expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
  });
}

test.describe("nav journey — signed in / signed out (Supabase fixture)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.use({ viewport: { width: 1280, height: 800 } });
  let admin: SupabaseClient;
  const cleanup: Array<() => Promise<void>> = [];
  test.beforeAll(() => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });
  test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

  test("10/11 — nav works signed-in (free) and after sign-out", async ({ page }) => {
    const email = `bb-nav-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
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

    // 10 — signed in: the Parameters mega menu still opens.
    await page.goto("/");
    await page.getByTestId("nav-parameters").hover();
    await expect(page.getByTestId("mega-all-parameters")).toBeVisible();

    // 11 — sign out: the nav still works.
    await page.evaluate(() => fetch("/api/auth/signout", { method: "POST" }));
    await page.goto("/");
    await page.getByTestId("nav-parameters").hover();
    await expect(page.getByTestId("mega-all-parameters")).toBeVisible();
  });
});
