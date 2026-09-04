/**
 * e2e/fixes4-nav-journey.spec.ts — findings F and I.
 *
 * Sign in → the Dashboard link is visible in the nav (F), click it → dashboard.
 * Open a report → a back-link to the report list is visible (I), click it → the
 * list renders. A page.reload() re-asserts the nav. Both viewports, zero console
 * errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes4-Nav-Pw-3!x";

async function seed(admin: SupabaseClient) {
  const email = `fixes4-nav-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-06-01", lab_name: "MedPlus",
  });
  return { uid, email, rid };
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function clickDashboardLink(page: Page, mobile: boolean) {
  if (mobile) {
    await page.getByTestId("nav-hamburger").click();
    await page.getByTestId("mobile-nav-dashboard").click();
  } else {
    await page.getByTestId("nav-account").click();
    await page.getByTestId("nav-dashboard").click();
  }
}

for (const vp of [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "desktop", width: 1280, height: 800, mobile: false },
]) {
  test.describe(`fixes4 nav journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string; rid: string };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin);
    });
    test.afterAll(async () => {
      if (ctx) {
        await admin.from("reports").delete().eq("owner_id", ctx.uid);
        await admin.auth.admin.deleteUser(ctx.uid).catch(() => {});
      }
    });

    test("Dashboard link visible + navigates; report has a back-link to the list", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await signIn(page, ctx.email);

      // F: the Dashboard link is reachable from the nav and navigates.
      await page.goto("/pricing"); // leave the dashboard first
      await clickDashboardLink(page, vp.mobile);
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByTestId("dashboard-timeline")).toBeVisible();

      // Reload → the nav link is still reachable, and navigating via it closes the
      // menu (so the full-screen mobile panel doesn't cover the report cards).
      await page.reload();
      if (vp.mobile) {
        await page.getByTestId("nav-hamburger").click();
        await expect(page.getByTestId("mobile-nav-dashboard")).toBeVisible();
        await page.getByTestId("mobile-nav-dashboard").click(); // navigates + closes the panel
      } else {
        await page.getByTestId("nav-account").click();
        await expect(page.getByTestId("nav-dashboard")).toBeVisible();
        await page.getByTestId("nav-dashboard").click();
      }
      await expect(page).toHaveURL(/\/dashboard/);

      // I: open a report by clicking its card → a back-link to the list is visible.
      await page.getByTestId("report-card").first().click();
      await expect(page).toHaveURL(/\/results\//);
      const back = page.getByTestId("back-to-reports");
      await expect(back).toBeVisible();
      await back.click();
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByTestId("report-cards")).toBeVisible();

      if (vp.mobile) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
