/**
 * e2e/redesign-tabs.spec.ts — PHASE 5. The secondary sections are tabs; the
 * parameters are not. Switching panels works, the default view keeps the results
 * visible, keyboard navigation works, tap targets are ≥44px, and no tab contains a
 * parameter/critical value. Both viewports, zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_ROWS, FOUNDER_V3_ANALYSIS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Redesign-Tabs-Pw-7!v";

test.describe("PHASE 5 — tabs for the secondary sections", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `redesign-tabs-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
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
    test(`${vp.name}: tabs switch panels; results stay visible; keyboard works`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${reportId}`);

      // The results (parameter cards) are visible on load WITHOUT touching a tab —
      // parameters are never behind a tab.
      await expect(page.getByTestId("attention-section")).toBeVisible();
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();

      const tabs = page.getByTestId("results-tabs");
      await expect(tabs.getByRole("tablist")).toBeVisible();
      const roleTabs = tabs.getByRole("tab");
      // OVERNIGHT tab order: THREE secondary tabs — Report summary (id overall),
      // Ask Meera (id agent) and For your doctor (id doctor), in that order.
      await expect(roleTabs).toHaveCount(3);

      // Default: the first tab (Report summary) is selected; its panel is visible,
      // the others hidden.
      await expect(page.getByTestId("tab-overall")).toHaveAttribute("aria-selected", "true");
      await expect(page.getByTestId("tabpanel-overall")).toBeVisible();
      await expect(page.getByTestId("tabpanel-doctor")).toBeHidden();

      // The doctor tab carries BOTH the questions and the PDF.
      await page.getByTestId("tab-doctor").click();
      await expect(page.getByTestId("tabpanel-doctor")).toBeVisible();
      await expect(page.getByTestId("tabpanel-overall")).toBeHidden();
      await expect(page.getByTestId("doctor-questions")).toBeVisible();
      // Unlimited user → the real download button (not a lock), in the same tab.
      await expect(page.getByTestId("doctor-pdf-button")).toBeVisible();

      // No tab contains a parameter card (parameters are never tabbed).
      expect(await tabs.getByTestId("parameter-card").count()).toBe(0);

      // Keyboard: focus the first tab (Report summary), ArrowRight → Ask Meera.
      await page.getByTestId("tab-overall").focus();
      await page.keyboard.press("ArrowRight");
      await expect(page.getByTestId("tab-agent")).toHaveAttribute("aria-selected", "true");

      // Tap targets ≥44px at mobile width.
      if (vp.width === 390) {
        const box = await page.getByTestId("tab-doctor").boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
