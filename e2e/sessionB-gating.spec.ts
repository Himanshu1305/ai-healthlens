import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "SessionB-Gate-Pw-3!x";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

interface Seeded {
  id: string;
  email: string;
  newestReportId: string;
}

/**
 * Seed a user with two completed reports:
 *  - older: LDL 148 (high), Hemoglobin 14 (normal)
 *  - newer: LDL 135 (still high but improved), Hemoglobin 14, Potassium 6.9
 *    (critical_high)
 * This drives BOTH a comparison question (LDL changed) on the results page and a
 * genuine improvement (LDL moved closer to range) on the dashboard, plus a
 * critical safety value that must always be visible.
 */
async function seed(
  admin: SupabaseClient,
  plan: string,
  tag: string,
): Promise<Seeded> {
  const email = `sb-gate-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  const id = data.user!.id;
  await seedOnboardingConsent(admin, id);
  await admin.from("profiles").update({ plan }).eq("id", id);

  // The dashboard trend surface only builds a series for MATCHED parameters, so
  // attach the real LDL dictionary id (drives detectImprovement across reports).
  const { data: ldlDict } = await admin
    .from("parameters")
    .select("id, display_name, canonical_name")
    .or("display_name.ilike.%LDL%,canonical_name.ilike.%LDL%")
    .limit(1);
  const ldlId = (ldlDict?.[0]?.id as string | undefined) ?? null;

  const mkReport = async (createdISO: string, dateISO: string) => {
    const { data: r } = await admin
      .from("reports")
      .insert({
        owner_id: id,
        report_type: "blood",
        status: "complete",
        report_date: dateISO,
        lab_name: "MedPlus",
        panel_summary: ["lipids"],
        created_at: createdISO,
      })
      .select("id")
      .single();
    return r!.id as string;
  };

  const older = await mkReport(
    new Date(Date.UTC(2026, 0, 1)).toISOString(),
    "2024-01-01",
  );
  await admin.from("report_parameters").insert([
    { report_id: older, parameter_id: ldlId, raw_name: "LDL Cholesterol", value: 148, canonical_value: 148, unit: "mg/dL", flag: "high", ref_low: 0, ref_high: 130, ref_source: "printed_range" },
    { report_id: older, raw_name: "Hemoglobin", value: 14, canonical_value: 14, unit: "g/dL", flag: "normal", ref_low: 13, ref_high: 17, ref_source: "printed_range" },
  ]);

  const newer = await mkReport(
    new Date(Date.UTC(2026, 0, 2)).toISOString(),
    "2024-06-01",
  );
  await admin.from("report_parameters").insert([
    { report_id: newer, parameter_id: ldlId, raw_name: "LDL Cholesterol", value: 135, canonical_value: 135, unit: "mg/dL", flag: "high", ref_low: 0, ref_high: 130, ref_source: "printed_range" },
    { report_id: newer, raw_name: "Hemoglobin", value: 14, canonical_value: 14, unit: "g/dL", flag: "normal", ref_low: 13, ref_high: 17, ref_source: "printed_range" },
    { report_id: newer, raw_name: "Potassium", value: 6.9, canonical_value: 6.9, unit: "mmol/L", flag: "critical_high", ref_low: 3.5, ref_high: 5.1, ref_source: "printed_range" },
  ]);

  return { id, email, newestReportId: newer };
}

async function login(page: Page, email: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

test.describe("sessionB gating — data always visible, interpretation gated, safety never gated", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let free: Seeded;
  let pro: Seeded;

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    free = await seed(admin, "free", "free");
    pro = await seed(admin, "pro", "pro");
  });

  test.afterAll(async () => {
    for (const u of [free, pro]) {
      if (u?.id) await admin.auth.admin.deleteUser(u.id).catch(() => {});
    }
  });

  for (const vp of VIEWPORTS) {
    test(`free: values + critical visible, comparison questions locked & absent from DOM (${vp.name})`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const url = `/results/${free.newestReportId}`;
      await login(page, free.email, url);
      await expect(page).toHaveURL(new RegExp(free.newestReportId));
      await expect(page.locator("h1")).toHaveCount(1);

      // SAFETY: the critical value + urgent-care message are visible and NOT
      // wrapped in any locked section.
      const urgent = page.getByTestId("urgent-callout");
      await expect(urgent).toBeVisible();
      await expect(page.locator('[data-testid="urgent-callout"] [data-locked="true"]')).toHaveCount(0);
      // The critical number itself is on the page (never blurred). Redesign
      // Phase 4: a critical value renders in the critical section, above
      // everything, ungated. Target the visible value (data-numeric), not the
      // number line's screen-reader-only sentence.
      await expect(
        page.getByTestId("critical-section").locator("[data-numeric]").filter({ hasText: "6.9 mmol/L" }),
      ).toBeVisible();

      // DATA: values are rendered (never gated).
      expect(await page.locator("[data-numeric]").count()).toBeGreaterThan(0);

      // INTERPRETATION: the comparison-questions section is LOCKED with an
      // unlock panel; the real comparison-question text is NOT in the DOM.
      const lock = page.getByTestId("comparison-questions-lock");
      await expect(lock).toBeVisible();
      await expect(lock.getByTestId("upgrade-prompt")).toBeVisible();
      const body = await page.locator("body").innerText();
      // FIXES3 finding 12: the comparison question no longer reads values back; its
      // unique phrase is the interpretation, gated out of the DOM for a free user.
      expect(body).not.toContain("Which of these changes matter");
      // No value/flag element ever sits inside a locked section.
      expect(await page.locator('[data-locked="true"] [data-numeric]').count()).toBe(0);
      expect(await page.locator('[data-locked="true"] [data-flag]').count()).toBe(0);
      // The single-report (free) questions ARE shown.
      await expect(page.getByTestId("doctor-questions")).toBeVisible();

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test(`pro: no locks, comparison questions visible (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const url = `/results/${pro.newestReportId}`;
      await login(page, pro.email, url);
      await expect(page).toHaveURL(new RegExp(pro.newestReportId));

      await expect(page.getByTestId("comparison-questions-lock")).toHaveCount(0);
      await expect(page.getByTestId("comparison-questions")).toBeVisible();
      const body = await page.locator("body").innerText();
      // FIXES3 finding 12/11: the comparison question names the changed test
      // (LDL Cholesterol) without reading values back, first person ("my last
      // report"), and never the old "has changed from A to B" restatement.
      expect(body).toContain("Which of these changes matter");
      expect(body).toContain("LDL Cholesterol");
      expect(body).not.toContain("has changed from 148 mg/dL to 135 mg/dL");
      // Pro still sees the critical safety message.
      await expect(page.getByTestId("urgent-callout")).toBeVisible();
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("dashboard: the cherry-picked one-line improvement banner is gone (finding 6)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // Finding 6: the single "Moving in the right direction — your X has moved
    // from A to B" banner was noise (one arbitrary parameter, not a summary). It
    // is removed for EVERY user. Cross-report interpretation now lives on
    // /dashboard/compare (gated there, covered by the compare specs).
    for (const who of [free, pro]) {
      await login(page, who.email, "/dashboard");
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByTestId("improvement-surface")).toHaveCount(0);
      await expect(page.getByTestId("trend-summary-lock")).toHaveCount(0);
      const body = await page.locator("body").innerText();
      expect(body).not.toContain("has moved from");
      // The raw report values remain visible on the cards.
      await expect(page.getByTestId("report-cards")).toBeVisible();
    }
  });
});
