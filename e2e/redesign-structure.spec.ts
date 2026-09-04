/**
 * e2e/redesign-structure.spec.ts — PHASE 4. Triage by attention, on screen:
 *  - out-of-range cards are VISIBLE without any interaction
 *  - within-range groups are collapsed, header shows the count
 *  - clicking a collapsed header reveals the full card incl. its one-liner
 *  - a critical value's urgent message is visible immediately, above everything,
 *    as a FREE (anonymous) user
 *  - page height at 390px is recorded; no horizontal scroll; zero console errors
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_ROWS, FOUNDER_V3_ANALYSIS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Redesign-Struct-Pw-7!v";

async function seedParams(admin: SupabaseClient, reportId: string) {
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
}

test.describe("PHASE 4 — results page triaged by attention", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let mixedReportId = "";
  let criticalReportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `redesign-struct-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);

    mixedReportId = crypto.randomUUID();
    await admin.from("reports").insert({ id: mixedReportId, owner_id: uid, report_type: "blood", status: "complete" });
    await seedParams(admin, mixedReportId);
    await admin.from("analyses").insert({
      report_id: mixedReportId,
      output: FOUNDER_V3_ANALYSIS,
      language: "en",
      model: "seed",
      prompt_version: "v3",
    });

    // A critical report, ANONYMOUS (owner null) so a FREE / signed-out viewer can
    // load it — critical safety is never gated.
    criticalReportId = crypto.randomUUID();
    await admin.from("reports").insert({ id: criticalReportId, owner_id: null, report_type: "blood", status: "complete" });
    await admin.from("report_parameters").insert({
      report_id: criticalReportId,
      raw_name: "Potassium",
      value: 6.9,
      canonical_value: 6.9,
      unit: "mmol/L",
      ref_low: 3.5,
      ref_high: 5.1,
      ref_source: "printed_range",
      flag: "critical_high",
      quality_flags: [],
    });
  });

  test.afterAll(async () => {
    for (const id of [mixedReportId, criticalReportId]) {
      if (!id) continue;
      await admin.from("report_parameters").delete().eq("report_id", id);
      await admin.from("analyses").delete().eq("report_id", id);
      await admin.from("reports").delete().eq("id", id);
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

  function cardFor(page: Page, name: string) {
    return page
      .getByTestId("parameter-card")
      .filter({ has: page.getByRole("heading", { name, exact: true }) })
      .first();
  }

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`${vp.name}: out-of-range expanded, within-range collapsed, expand reveals full card`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${mixedReportId}`);

      // Out-of-range card is visible WITHOUT any interaction (Eosinophils, high).
      await expect(page.getByTestId("attention-section")).toBeVisible();
      await expect(cardFor(page, "Eosinophils")).toBeVisible();

      // A within-range group header is visible with its count; the CBC group is
      // collapsed, so an in-range card (MCV) is hidden until expanded.
      const cbcToggle = page
        .getByTestId("panel-group-toggle")
        .filter({ hasText: /Complete Blood Count/ })
        .first();
      await expect(cbcToggle).toBeVisible();
      await expect(cbcToggle).toContainText(/results, all within range/);
      await expect(cardFor(page, "MCV")).toBeHidden();

      // Expand → the SAME full card becomes visible, one-liner included.
      await cbcToggle.click();
      const mcv = cardFor(page, "MCV");
      await expect(mcv).toBeVisible();
      await expect(mcv.getByTestId("param-oneliner")).toBeVisible();

      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      console.log(`[height] redesigned results (18 params, ${vp.name}): ${h}px`);
      if (vp.width === 390) {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test(`${vp.name}: a critical value is visible immediately, above everything, as a FREE user`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      // NOT signed in → a free / anonymous viewer.
      await page.goto(`/results/${criticalReportId}`);

      // The urgent message renders immediately.
      await expect(page.getByTestId("urgent-callout")).toBeVisible();
      // The critical card is inside the critical section (never gated/collapsed).
      const critSection = page.getByTestId("critical-section");
      await expect(critSection).toBeVisible();
      const pot = cardFor(page, "Potassium");
      await expect(pot).toBeVisible();
      expect(await pot.getAttribute("data-flag")).toBe("critical_high");
      // It is NOT inside a locked section or a collapsed group.
      expect(await pot.locator("xpath=ancestor::*[@data-locked='true']").count()).toBe(0);
      expect(await pot.locator('xpath=ancestor::*[@data-testid="panel-group"]').count()).toBe(0);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
