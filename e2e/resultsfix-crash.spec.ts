/**
 * e2e/resultsfix-crash.spec.ts — PHASE 1. THE test that proves the crash is
 * fixed: an unlimited user signs in, navigates /upload → /results/[id] for a
 * report seeded to the founder report's EXACT v3 shape, and the page settles on
 * results with ZERO pageerrors and ZERO console errors — no cycling through
 * /login → / → /pricing → /upload, and a direct cold reload does not crash
 * either.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_V3_ANALYSIS, FOUNDER_ROWS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Resultsfix-E2E-Pw-7!v";

test.describe("PHASE 1 — results page no longer crashes on the v3 shape", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs the /upload -> /results flow against a seeded, owned report");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `resultsfix-crash-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    // The founder is on `unlimited` — assert the real plan value, not just 'pro'.
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);

    reportId = crypto.randomUUID();
    await admin.from("reports").insert({
      id: reportId,
      owner_id: uid,
      report_type: "blood",
      status: "complete",
    });

    // Resolve dictionary ids so the 3 analysed params match (enrichment path).
    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map(
      (dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]),
    );
    const rows = FOUNDER_ROWS.map((r) => ({
      report_id: reportId,
      parameter_id: idByName.get(r.parameters?.display_name ?? "") ?? null,
      raw_name: r.raw_name,
      value: r.value,
      canonical_value: r.canonical_value,
      unit: r.unit,
      ref_low: r.ref_low,
      ref_high: r.ref_high,
      ref_source: r.ref_source,
      flag: r.flag,
      quality_flags: [],
    }));
    await admin.from("report_parameters").insert(rows);
    await admin.from("analyses").insert({
      report_id: reportId,
      output: FOUNDER_V3_ANALYSIS,
      language: "en",
      model: "seed",
      prompt_version: "v3",
    });
  });

  test.afterAll(async () => {
    if (reportId) {
      await admin.from("report_parameters").delete().eq("report_id", reportId);
      await admin.from("analyses").delete().eq("report_id", reportId);
      await admin.from("reports").delete().eq("id", reportId);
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

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`${vp.name} ${vp.width}x${vp.height}: /upload → /results settles with zero pageerrors`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);

      // Reproduce the founder's navigation: through /upload, then to results.
      await page.goto("/upload");
      await expect(page).toHaveURL(/\/upload/);

      const resp = await page.goto(`/results/${reportId}`);
      expect(resp?.status()).toBe(200);

      // The page settles ON results — it does not silently redirect through the
      // /login → / → /pricing → /upload chain before landing.
      await expect(page).toHaveURL(new RegExp(`/results/${reportId}$`));
      expect(await page.locator("h1").count()).toBe(1);
      await expect(page.getByTestId("results-summary")).toBeVisible();

      // A direct COLD reload (bookmark/refresh) does not crash either.
      const reloadResp = await page.reload();
      expect(reloadResp?.status()).toBe(200);
      await expect(page).toHaveURL(new RegExp(`/results/${reportId}$`));
      await expect(page.getByTestId("results-summary")).toBeVisible();

      // No horizontal scroll at mobile width.
      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
      }

      // PRIMARY assertion for this session: zero console errors and pageerrors.
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
