/**
 * e2e/resultsfix-scroll.spec.ts — PHASE 4. A gated box no longer clips its content
 * with no scrollbar. A free user viewing the founder-shape report sees the
 * report-summary unlock panel; the whole panel (heading through CTA) fits inside
 * the box — nothing is cut off — and the content starts from the top. This is a
 * mobile-density-sensitive bug, so it is checked at 390 AND 1280.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_V3_ANALYSIS, FOUNDER_ROWS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Resultsfix-Scr-Pw-7!v";

test.describe("PHASE 4 — gated boxes grow to fit their content, never clip", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  test.skip(!liveEnv, "needs a fully-processed, plan-gated report (the gated panel needs a free/paid session)");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    // A FREE user, so the report-summary lock (the tall unlock panel) shows.
    email = `resultsfix-scroll-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);

    reportId = crypto.randomUUID();
    await admin.from("reports").insert({ id: reportId, owner_id: uid, report_type: "blood", status: "complete" });
    await admin.from("report_parameters").insert(
      FOUNDER_ROWS.map((r) => ({
        report_id: reportId,
        parameter_id: null,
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
    test(`${vp.name}: the unlock panel fits inside its box (nothing clipped, content from top)`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${reportId}`);

      const lock = page.getByTestId("report-summary-lock");
      await expect(lock).toBeVisible();
      const panel = lock.getByTestId("upgrade-prompt");
      const cta = lock.getByTestId("upgrade-cta");
      await expect(panel).toBeVisible();
      await expect(cta).toBeVisible();

      const lockBox = await lock.boundingBox();
      const panelBox = await panel.boundingBox();
      const ctaBox = await cta.boundingBox();
      expect(lockBox && panelBox && ctaBox).toBeTruthy();
      // The whole panel — including its LAST element, the CTA — sits within the
      // box's bounds. Before the fix the box was ~fixed-height and the CTA fell
      // below its clipped edge. (2px tolerance for sub-pixel rounding.)
      expect(ctaBox!.y + ctaBox!.height).toBeLessThanOrEqual(lockBox!.y + lockBox!.height + 2);
      // Content starts from the TOP of the box (not vertically centered then clipped).
      expect(panelBox!.y - lockBox!.y).toBeLessThanOrEqual(24);

      // No horizontal scroll introduced at mobile width.
      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
