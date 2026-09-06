/**
 * e2e/resultsfix-inrange.spec.ts — PHASE 3. An in-range (normal) parameter renders
 * its explanation like a flagged one. On the founder-shape report, Platelet Count
 * (flagContext "normal") shows its stored explanation text; it is not hidden.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_V3_ANALYSIS, FOUNDER_ROWS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Resultsfix-Inr-Pw-7!v";

test.describe("PHASE 3 — in-range parameters render their explanation", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs a fully-processed report seeded for an owned session");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `resultsfix-inrange-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);

    reportId = crypto.randomUUID();
    await admin.from("reports").insert({ id: reportId, owner_id: uid, report_type: "blood", status: "complete" });
    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map((dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
    await admin.from("report_parameters").insert(
      FOUNDER_ROWS.map((r) => ({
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
      })),
    );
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
    test(`${vp.name}: Platelet Count (normal) shows its explanation`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${reportId}`);

      // Redesign Phase 4: in-range results are collapsed by panel — expand so the
      // (normal) Platelet Count card is on screen. Expanding shows the SAME full
      // card, its explanation included.
      const collapsed = () => page.locator('[data-testid="panel-group-toggle"][aria-expanded="false"]');
      for (let guard = 0; (await collapsed().count()) > 0 && guard < 30; guard++) await collapsed().first().click();

      // The Platelet Count card is in-range (normal)…
      const card = page
        .locator("[data-flag]")
        .filter({ has: page.getByRole("heading", { name: "Platelet Count", exact: true }) })
        .first();
      await expect(card).toBeVisible();
      expect(await card.getAttribute("data-flag")).toBe("normal");

      // …and it renders the stored explanation (not hidden/collapsed).
      const explanation = card.getByTestId("ai-explanation");
      await expect(explanation).toBeVisible();
      await expect(explanation).toContainText("1.51");

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
