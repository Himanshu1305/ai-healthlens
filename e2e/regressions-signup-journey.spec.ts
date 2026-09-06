/**
 * e2e/regressions-signup-journey.spec.ts — REGRESSIONS finding B, both viewports.
 *
 * The consents are recorded by ConsentForm but were never PRESENTED on the flow
 * the user walks. This walks it: signup by clicking, confirm, then the middleware
 * consent GATE forces /consent before any protected surface. Asserts the three
 * consents are visible and UNTICKED, that signup cannot proceed without the
 * analysis consent, and — decisively — that a user_consents row is actually
 * WRITTEN (not merely that the UI rendered). Gated on Supabase service creds.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Regr-Signup-Pw-1!z";

async function findUser(admin: SupabaseClient, email: string): Promise<string | null> {
  const { data } = await admin.auth.admin.listUsers({ perPage: 200 });
  return data?.users.find((u) => u.email === email)?.id ?? null;
}
async function login(page: Page, email: string, next = "/dashboard") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PASSWORD);
  await f.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`regressions signup journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs the live signup + email-confirm flow");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    test("consents are presented, unticked, required, and recorded", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `regr-signup-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

      // 1) Open /signup by CLICKING from the homepage.
      await page.goto("/");
      await page.getByRole("link", { name: /sign ?up|get started|create account/i }).first().click();
      await expect(page).toHaveURL(/\/signup/);

      // 2) Complete signup.
      const sf = page.getByTestId("signup-form");
      await sf.locator('input[name="name"]').fill("Consent Tester");
      await sf.locator('input[name="email"]').fill(email);
      await sf.locator('input[name="password"]').fill(PASSWORD);
      await sf.locator('input[name="confirm"]').fill(PASSWORD);
      await page.getByTestId("signup-country").selectOption({ index: 1 });
      await page.getByTestId("signup-submit").click();

      await expect.poll(async () => await findUser(admin, email), { timeout: 15_000 }).not.toBeNull();
      const uid = (await findUser(admin, email))!;
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid); });
      await admin.auth.admin.updateUserById(uid, { email_confirm: true });

      // 3) Sign in → the consent GATE redirects to /consent before the dashboard.
      await login(page, email, "/dashboard");
      await expect(page).toHaveURL(/\/consent/);

      // 4) All three consents are VISIBLE and NONE is pre-ticked (R1).
      const boxes = page.locator('input[type="checkbox"]');
      await expect(boxes).toHaveCount(3);
      for (const cb of await boxes.all()) {
        await expect(cb).toBeVisible();
        await expect(cb).not.toBeChecked();
      }

      // 5) Cannot proceed without the analysis consent.
      await page.getByTestId("consent-continue").click();
      await expect(page.getByTestId("consent-error")).toBeVisible();
      expect(await admin.from("user_consents").select("id").eq("user_id", uid).then((r) => r.data?.length ?? 0)).toBe(0);

      // 6) Grant + continue → a user_consents row is actually WRITTEN.
      await boxes.nth(0).check(); // analysis (required)
      await page.getByTestId("consent-continue").click();
      await expect(page).toHaveURL(/\/(dashboard|consent)/);
      await expect
        .poll(async () => (await admin.from("user_consents").select("id").eq("user_id", uid)).data?.length ?? 0, { timeout: 15_000 })
        .toBeGreaterThan(0);

      // 7) Settings reflects the decision after a reload.
      await page.goto("/settings");
      await page.reload();
      await expect(page.getByText(/consent|analys/i).first()).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
