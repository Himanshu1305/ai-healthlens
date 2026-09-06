/**
 * e2e/regressions-upload-journey.spec.ts — REGRESSIONS finding A, both viewports.
 * A just-created report must show the PROCESSING state and NEVER a false error;
 * only a genuine 404 or a `failed` report shows an error (R2). Gated on Supabase
 * service creds. The full upload+pipeline runs in camera-pipeline unit tests; this
 * asserts the browser-observable states directly by seeding each report status.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Regr-Upload-Pw-1!z";

async function login(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PASSWORD);
  await f.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`regressions upload journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs a seeded auth user (owner_id insert returns null without one)");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    async function seedUser(): Promise<string> {
      const email = `regr-upl-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = created.user!.id;
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid); });
      const { data: cv } = await admin.from("consent_versions").select("id,purpose");
      const analysis = (cv ?? []).find((r) => (r as { purpose: string }).purpose === "analysis") as { id: string } | undefined;
      if (analysis) await admin.from("user_consents").insert({ user_id: uid, consent_version_id: analysis.id, granted: true });
      await login(await pageRef!, email);
      return uid;
    }
    let pageRef: Page | null = null;

    test("a just-created (queued) report shows PROCESSING, never a false error", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      pageRef = page;
      const uid = await seedUser();

      const { data: rep } = await admin.from("reports").insert(
        { owner_id: uid, member_id: null, status: "queued", panel_summary: [] },
      ).select("id").single();
      const reportId = (rep as { id: string }).id;
      cleanup.push(async () => { await admin.from("reports").delete().eq("owner_id", uid); });

      // The post-upload redirect carries ?processing=true. It must show processing,
      // NEVER "We couldn't load this report".
      await page.goto(`/results/${reportId}?processing=true`);
      await expect(page.getByTestId("processing-screen")).toBeVisible();
      await expect(page.getByText(/We couldn't load this report/i)).toHaveCount(0);

      // Even WITHOUT the hint (a direct visit while still processing) → processing,
      // not an error, because the status is non-terminal.
      await page.goto(`/results/${reportId}`);
      await expect(page.getByTestId("processing-screen")).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]);
    });

    test("R2: a genuinely missing report 404s, and a failed report shows failure", async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      pageRef = page;
      const uid = await seedUser();

      // Missing → 404 (never masked as processing without the hint).
      const missing = await page.goto("/results/00000000-0000-0000-0000-000000000000");
      expect(missing?.status()).toBe(404);

      // A genuinely failed report still shows the failure state.
      const { data: rep } = await admin.from("reports").insert(
        { owner_id: uid, member_id: null, status: "failed", failure_stage: "ocr", panel_summary: [] },
      ).select("id").single();
      const reportId = (rep as { id: string }).id;
      cleanup.push(async () => { await admin.from("reports").delete().eq("owner_id", uid); });
      await page.goto(`/results/${reportId}`);
      await expect(page.getByTestId("failed-report")).toBeVisible();
    });
  });
}
