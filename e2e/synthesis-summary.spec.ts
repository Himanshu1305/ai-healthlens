import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/synthesis-summary.spec.ts — Phase 1 report-level summary.
 *
 * Pro sees the summary; free sees the lock; a free user with a critical value
 * sees the urgent message UNBLURRED above the locked summary. Both viewports,
 * zero console errors, no horizontal scroll.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Synthesis-E2E-Pw-3!z";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

interface Row {
  raw_name: string;
  value: number;
  unit: string;
  ref_low: number;
  ref_high: number;
  flag: string;
}

// A lipid pair (fires the tg-hdl Part B rule) — no critical value.
const LIPID_ROWS: Row[] = [
  { raw_name: "Triglycerides", value: 220, unit: "mg/dL", ref_low: 0, ref_high: 150, flag: "high" },
  { raw_name: "HDL Cholesterol", value: 32, unit: "mg/dL", ref_low: 40, ref_high: 60, flag: "low" },
  { raw_name: "Total Cholesterol", value: 180, unit: "mg/dL", ref_low: 0, ref_high: 200, flag: "normal" },
];
const CRITICAL_ROWS: Row[] = [
  { raw_name: "Potassium", value: 6.9, unit: "mmol/L", ref_low: 3.5, ref_high: 5.1, flag: "critical_high" },
];

test.describe("report-level summary", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.describe.configure({ mode: "serial" });

  let admin: SupabaseClient;
  const uids: string[] = [];
  let proEmail = "";
  let freeEmail = "";
  let proReportId = "";
  let freeReportId = "";
  let freeCriticalId = "";

  async function seedUserWithReport(plan: string, rowsList: Row[][]): Promise<{ email: string; ids: string[] }> {
    const email = `synth-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error || !data.user) throw new Error(`create ${plan}: ${error?.message}`);
    uids.push(data.user.id);
    await admin.from("profiles").update({ plan }).eq("id", data.user.id);
    const ids: string[] = [];
    for (const rows of rowsList) {
      const { data: rep, error: rErr } = await admin
        .from("reports")
        .insert({ owner_id: data.user.id, report_type: "blood", status: "complete" })
        .select("id")
        .single();
      if (rErr || !rep) throw new Error(`seed report: ${rErr?.message}`);
      ids.push(rep.id as string);
      const params = rows.map((r) => ({
        report_id: rep.id,
        raw_name: r.raw_name,
        raw_value: String(r.value),
        value: r.value,
        canonical_value: r.value,
        unit: r.unit,
        ref_low: r.ref_low,
        ref_high: r.ref_high,
        ref_source: "printed_range",
        flag: r.flag,
      }));
      const { error: pErr } = await admin.from("report_parameters").insert(params);
      if (pErr) throw new Error(`seed params: ${pErr.message}`);
    }
    return { email, ids };
  }

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const pro = await seedUserWithReport("pro", [LIPID_ROWS]);
    proEmail = pro.email;
    proReportId = pro.ids[0];
    const free = await seedUserWithReport("free", [LIPID_ROWS, CRITICAL_ROWS]);
    freeEmail = free.email;
    freeReportId = free.ids[0];
    freeCriticalId = free.ids[1];
  });

  test.afterAll(async () => {
    for (const id of uids) await admin.auth.admin.deleteUser(id).catch(() => {});
  });

  async function signIn(page: Page, email: string) {
    await page.goto("/login?next=%2Fdashboard");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  }

  function trackErrors(page: Page): string[] {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    return errors;
  }

  async function assertNoHScroll(page: Page) {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }

  for (const vp of VIEWPORTS) {
    test(`pro sees the unlocked summary (${vp.name})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const errors = trackErrors(page);
      await signIn(page, proEmail);
      await page.goto(`/results/${proReportId}`);
      // The gated wrapper is UNLOCKED for a pro user.
      await expect(page.getByTestId("report-summary-lock-unlocked")).toBeVisible();
      const summary = page.getByTestId("report-summary");
      await expect(summary).toBeVisible();
      await expect(summary).toContainText("Triglycerides");
      // Part B (read together) fired for the lipid pair, with its citation.
      await expect(page.getByTestId("summary-part-b")).toContainText("NCEP ATP III");
      // Part C (steady) names the within-range value.
      await expect(page.getByTestId("summary-part-c")).toBeVisible();
      await assertNoHScroll(page);
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test(`free sees the locked summary (${vp.name})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const errors = trackErrors(page);
      await signIn(page, freeEmail);
      await page.goto(`/results/${freeReportId}`);
      const lock = page.getByTestId("report-summary-lock");
      await expect(lock).toBeVisible();
      await expect(lock).toHaveAttribute("data-locked", "true");
      // The real summary text is NOT in the DOM while locked.
      await expect(page.getByTestId("report-summary")).toHaveCount(0);
      await assertNoHScroll(page);
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("free user with a critical value sees the urgent message unblurred above the lock", async ({ page }) => {
    const errors = trackErrors(page);
    await signIn(page, freeEmail);
    await page.goto(`/results/${freeCriticalId}`);
    const urgent = page.getByTestId("urgent-callout");
    await expect(urgent).toBeVisible();
    // The urgent callout is NOT inside any locked section (safety never paywalled).
    const insideLock = await urgent.evaluate((el) => !!el.closest('[data-locked="true"]'));
    expect(insideLock).toBe(false);
    // The interpretation summary is still locked.
    await expect(page.getByTestId("report-summary-lock")).toHaveAttribute("data-locked", "true");
    expect(errors, errors.join("\n")).toEqual([]);
  });
});
