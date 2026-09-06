/**
 * e2e/resultsfix-summary.spec.ts — PHASE 2. The report-level summary renders for
 * an unlimited-plan account on the real-shape report (the founder's own plan),
 * and is locked for a free account. Zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_V3_ANALYSIS, FOUNDER_ROWS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Resultsfix-Sum-Pw-7!v";

test.describe("PHASE 2 — report-level summary renders for paid, locked for free", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs a plan-gated report (paid sees the summary, free sees the lock) — an owned, paid session");

  let admin: SupabaseClient;
  const users: Record<"unlimited" | "free", { uid: string; email: string }> = {
    unlimited: { uid: "", email: "" },
    free: { uid: "", email: "" },
  };
  const reports: Record<"unlimited" | "free", string> = { unlimited: "", free: "" };

  async function seedUserAndReport(plan: "unlimited" | "free") {
    const email = `resultsfix-sum-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    const uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    if (plan !== "free") await admin.from("profiles").update({ plan }).eq("id", uid);
    users[plan] = { uid, email };

    const reportId = crypto.randomUUID();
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
    reports[plan] = reportId;
  }

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await seedUserAndReport("unlimited");
    await seedUserAndReport("free");
  });

  test.afterAll(async () => {
    for (const plan of ["unlimited", "free"] as const) {
      if (reports[plan]) {
        await admin.from("report_parameters").delete().eq("report_id", reports[plan]);
        await admin.from("analyses").delete().eq("report_id", reports[plan]);
        await admin.from("reports").delete().eq("id", reports[plan]);
      }
      if (users[plan].uid) await admin.auth.admin.deleteUser(users[plan].uid);
    }
  });

  async function signIn(page: Page, email: string) {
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
    test(`${vp.name}: unlimited sees the summary; free sees the lock`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Unlimited: the real summary is rendered and visible.
      await signIn(page, users.unlimited.email);
      await page.goto(`/results/${reports.unlimited}`);
      await expect(page.getByTestId("report-summary")).toBeVisible();
      // Redesign Phase 2: the deterministic enriched Part A is shown (names each
      // out-of-range parameter with its body-role one-liner + value).
      await expect(page.getByTestId("report-summary")).toContainText("below your lab's range");
      // Not locked for the paid tier.
      await expect(page.getByTestId("report-summary-lock")).toHaveCount(0);

      // Free: the summary content is NOT in the DOM; the lock is shown instead.
      await signIn(page, users.free.email);
      await page.goto(`/results/${reports.free}`);
      await expect(page.getByTestId("report-summary-lock")).toBeVisible();
      await expect(page.getByTestId("report-summary")).toHaveCount(0);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
