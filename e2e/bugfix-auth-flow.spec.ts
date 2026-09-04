import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/bugfix-auth-flow.spec.ts — BUG 2 (confirmation calm message) and BUG 3
 * (post-upload processing state, never a false "couldn't load" error).
 */

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "AuthFlow-E2E-Pw-3!z";

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`auth flow (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("a confirmed email shows a calm message, never the auth error", async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(String(e)));

      await page.goto("/login?message=email_confirmed");
      await expect(page.getByTestId("email-confirmed")).toBeVisible();
      // The alarming "something went wrong signing in" error must NOT show.
      await expect(page.getByTestId("login-error")).toHaveCount(0);
      // The password form is right there to complete sign-in.
      await expect(page.getByTestId("password-form")).toBeVisible();

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      if (vp.name === "mobile") expect(overflow).toBe(false);
      expect(errors).toEqual([]);
    });
  });
}

test.describe("post-upload processing state (BUG 3)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  const createdReports: string[] = [];

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    email = `authflow-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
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
    for (const rid of createdReports) {
      await admin.from("reports").delete().eq("id", rid);
    }
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  async function signIn(page: Page) {
    await page.goto("/login?next=%2Fdashboard");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  }

  test("a freshly queued report shows the processing screen, not an error", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));

    await signIn(page);

    // Insert a queued report owned by the test user — the exact state right
    // after an upload, before the pipeline advances it.
    const reportId = crypto.randomUUID();
    const { error } = await admin.from("reports").insert({
      id: reportId,
      owner_id: uid,
      report_type: "blood",
      status: "queued",
    });
    if (error) throw error;
    createdReports.push(reportId);

    await page.goto(`/results/${reportId}?processing=true`);

    // The processing screen — NOT the "We couldn't load this report" error.
    await expect(page.getByTestId("processing-screen")).toBeVisible();
    await expect(page.getByText(/couldn't load this report/i)).toHaveCount(0);

    // pageerror-level console errors must be absent. (The realtime/poll layer may
    // log transient network noise, but no uncaught errors.)
    expect(errors.filter((e) => /Error:/.test(e) && !/Failed to load resource/.test(e))).toEqual([]);
  });
});
