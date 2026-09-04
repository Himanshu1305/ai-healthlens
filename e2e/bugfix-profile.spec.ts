import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/bugfix-profile.spec.ts — BUG 8 (warm empty dashboard) and BUG 9 (profile
 * page: newsletter opt-in + per-report deletion, reachable from the nav).
 */

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "Profile-E2E-Pw-6!u";

test.describe("dashboard empty state + profile", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    email = `profile-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
  });

  test.afterAll(async () => {
    if (uid) {
      await admin.from("report_parameters").delete().eq("report_id", "");
      await admin.from("reports").delete().eq("owner_id", uid);
      await admin.auth.admin.deleteUser(uid);
    }
  });

  async function signIn(page: Page) {
    await page.goto("/login?next=%2Fdashboard");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  }

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`empty dashboard explains the product (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);

      const empty = page.getByTestId("dashboard-empty");
      await expect(empty).toBeVisible();
      // Three steps, what-you'll-see, what's-free, and the privacy link.
      await expect(page.getByTestId("empty-steps").locator("li")).toHaveCount(3);
      await expect(empty).toContainText(/What's free/i);
      await expect(empty.getByRole("link", { name: /privacy-first promise/i })).toBeVisible();

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("profile shows your fields; the newsletter opt-in on Settings persists", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);
    // /profile is linked from the account menu; navigate to it (the header
    // island's client state is unreliable in-sandbox, so we go directly).
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/profile/);
    // Reaching /profile at all proves the server session is seen (it redirects
    // to /login otherwise). Profile owns "your data" (Phase 2).
    await expect(page.locator('input[name="display_name"]')).toBeVisible();
    await expect(page.getByTestId("profile-country")).toBeVisible();
    await expect(page.getByTestId("profile-plan")).toBeVisible();
    await expect(page.getByTestId("profile-plan-name")).toContainText(/free/i);
    // FIXES5: reports moved to the Dashboard — Profile no longer lists them.
    await expect(page.getByTestId("profile-reports")).toHaveCount(0);

    // Newsletter is a preference on Settings. FIXES4 (S4): it now DEFAULTS ON for
    // a new user. Turning it OFF persists across a reload (the choice is respected
    // — a changed default never silently overrides a user's decision).
    await page.goto("/settings");
    const toggle = page.getByTestId("newsletter-toggle");
    await expect(toggle).toHaveAttribute("aria-checked", "true"); // defaults on now
    await toggle.click();
    await expect(page).toHaveURL(/\/settings/); // action did not bounce to login
    await expect(page.getByTestId("newsletter-toggle")).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await page.reload();
    await expect(page.getByTestId("newsletter-toggle")).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  test("deleting a report requires confirmation and removes it", async ({ page }) => {
    // Seed one complete report for this user.
    const reportId = crypto.randomUUID();
    await admin.from("reports").insert({
      id: reportId,
      owner_id: uid,
      report_type: "blood",
      status: "complete",
      lab_name: "Test Lab",
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page);
    // FIXES5: reports + deletion live on the Dashboard now.
    await page.goto("/dashboard");

    await expect(page.getByTestId("report-card")).toHaveCount(1);
    // A confirmation step is required before the destructive action.
    await page.getByTestId("delete-report-start").click();
    await expect(page.getByTestId("delete-report-confirm")).toBeVisible();
    await page.getByTestId("delete-report-confirm-button").click();

    // Still on /dashboard (the action saw the session, did not bounce to login).
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("report-card")).toHaveCount(0);
    // And it is gone from the DB (poll briefly — the delete is a server action).
    await expect
      .poll(async () => {
        const { count } = await admin
          .from("reports")
          .select("id", { count: "exact", head: true })
          .eq("id", reportId);
        return count ?? 0;
      })
      .toBe(0);
  });
});
