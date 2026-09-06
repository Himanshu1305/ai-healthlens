/**
 * e2e/emails-welcome-journey.spec.ts — FIXES6 Phase 2 (finding A), both viewports.
 *
 * The welcome email is the harder of the two findings: the live tail showed NO
 * log line at all — an absence, not a failure. The decisive proof is a durable
 * side-effect: the append-only `welcome_email` audit marker is written ONLY after
 * a successful send, so its presence proves the send path was actually invoked
 * (not merely that a page rendered). A confirmed user reaches their first
 * authenticated session via LOGIN when the PKCE confirmation exchange fails — the
 * founder's exact path — so this walk signs up, confirms, then logs in and
 * asserts the marker, that it is written exactly once, and that a reload / a
 * second login never duplicates it.
 *
 * Requires the e2e env to have email configured (as production does); the whole
 * spec is gated on Supabase service credentials.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Fixes6-Welcome-Pw-1!z";

async function findUser(admin: SupabaseClient, email: string): Promise<string | null> {
  const { data } = await admin.auth.admin.listUsers({ perPage: 200 });
  return data?.users.find((u) => u.email === email)?.id ?? null;
}
async function markerCount(admin: SupabaseClient, uid: string): Promise<number> {
  const { data } = await admin.from("audit_log").select("id").eq("user_id", uid).eq("action", "welcome_email");
  return (data ?? []).length;
}
async function loginByForm(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`emails welcome journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs the live signup/confirm + welcome-email flow");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];

    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    test("signup → confirm → login fires the welcome exactly once (marker), no duplicate on reload", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `fixes6-welcome-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

      // 1) Open /signup by CLICKING from the homepage.
      await page.goto("/");
      await page.getByRole("link", { name: /sign ?up|get started|create account/i }).first().click();
      await expect(page).toHaveURL(/\/signup/);

      // 2) Complete signup with a fresh fixture email.
      const form = page.getByTestId("signup-form");
      await form.locator('input[name="name"]').fill("Welcome Tester");
      await form.locator('input[name="email"]').fill(email);
      await form.locator('input[name="password"]').fill(PASSWORD);
      await form.locator('input[name="confirm"]').fill(PASSWORD);
      await page.getByTestId("signup-country").selectOption({ index: 1 }); // any country
      await page.getByTestId("signup-submit").click();

      // The signup created the auth user (unconfirmed). Clean it up afterwards.
      await expect.poll(async () => await findUser(admin, email), { timeout: 15_000 }).not.toBeNull();
      const uid = (await findUser(admin, email))!;
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid); });

      // 3) Simulate the confirmation (a real webmail click can't be driven, and its
      //    PKCE exchange is exactly what fails in the wild). No welcome yet.
      await admin.auth.admin.updateUserById(uid, { email_confirm: true });
      expect(await markerCount(admin, uid)).toBe(0);

      // 4) The confirmed user's first authenticated session — via LOGIN, the robust
      //    trigger. The send runs; its success writes the marker.
      await loginByForm(page, email);
      await expect(page).toHaveURL(/\/(dashboard|consent)/);

      // 5) DECISIVE: the send was actually invoked — the marker exists (written
      //    ONLY after a successful send), and exactly once.
      await expect.poll(async () => await markerCount(admin, uid), { timeout: 15_000 }).toBe(1);

      // 6) Reload → no duplicate send.
      await page.reload();
      await expect.poll(async () => await markerCount(admin, uid)).toBe(1);

      // 7) A second login → still exactly one (idempotent on the marker).
      await page.goto("/api/auth/signout").catch(() => {});
      await loginByForm(page, email);
      await expect.poll(async () => await markerCount(admin, uid)).toBe(1);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
