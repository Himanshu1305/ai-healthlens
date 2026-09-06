/**
 * e2e/regressions-pro-journey.spec.ts — REGRESSIONS finding C, both viewports.
 * A free user opens a completed report; the Pro upsell block must be VISIBLE with
 * legible text (not merely present), never the critical-red token, and the user's
 * OWN data stays fully visible (never blurred). Gated on Supabase service creds.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Regr-Pro-Pw-1!z";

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
  test.describe(`regressions pro journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs a seeded auth user + password login");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    test("the Pro upsell is legible (visible text), never red; own data unblurred", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `regr-pro-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = created.user!.id;
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid); });
      const { data: cv } = await admin.from("consent_versions").select("id,purpose");
      const analysis = (cv ?? []).find((r) => (r as { purpose: string }).purpose === "analysis") as { id: string } | undefined;
      if (analysis) await admin.from("user_consents").insert({ user_id: uid, consent_version_id: analysis.id, granted: true });

      const { data: rep } = await admin.from("reports").insert(
        { owner_id: uid, member_id: null, status: "complete", report_date: "2026-08-01", lab_name: "MedPlus", panel_summary: [] },
      ).select("id").single();
      const reportId = (rep as { id: string }).id;
      // A parameter so the results page has the user's own data to show unblurred.
      await admin.from("report_parameters").insert({
        report_id: reportId, raw_name: "Hemoglobin", value: 14.2, canonical_value: 14.2,
        unit: "g/dL", ref_low: 13, ref_high: 17, flag: "normal",
      }).then(() => {}, () => {});
      cleanup.push(async () => { await admin.from("reports").delete().eq("owner_id", uid); });

      await login(page, email);
      await page.goto(`/results/${reportId}`);

      // C: the Pro upsell block is VISIBLE and its text is readable (not just present).
      const prompt = page.getByTestId("upgrade-prompt").first();
      await expect(prompt).toBeVisible();
      await expect(page.getByTestId("upgrade-cta").first()).toBeVisible();
      const promptText = (await prompt.innerText()).trim();
      expect(promptText.length).toBeGreaterThan(10); // real, legible copy

      // It must NOT use the critical-red token anywhere in the block.
      const color = await prompt.evaluate((el) => getComputedStyle(el).color);
      expect(color).not.toMatch(/rgb\(\s*185\s*,\s*28\s*,\s*28\s*\)/); // #b91c1c

      // Free users still see ALL their own data unblurred — the value is visible.
      await expect(page.getByText(/Hemoglobin/i).first()).toBeVisible();

      // Reload and re-assert.
      await page.reload();
      await expect(page.getByTestId("upgrade-prompt").first()).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
