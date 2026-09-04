/**
 * e2e/fixes2-journey.spec.ts — FIXES2 mandatory end-to-end journeys that MIMIC the
 * founder's manual testing. Every finding in this session was found by the founder
 * USING the product after the area had been reported "verified". These specs walk
 * the real path (sign in → click into the dashboard → open a report by clicking →
 * read every card → click tabs → download → compare → reload), assert VISIBILITY
 * (never mere presence), compare bounding boxes where order matters, use exact
 * counts, and collect console errors from the very start.
 *
 * Two journeys: a pro/unlimited user (everything unlocked) and a free user (the
 * gating line holds — values/ranges/flags/one-liners visible, only interpretation
 * locked, a critical value never hidden).
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes2-Journey-Pw-9!v";

// The founder's real shape (Hb borderline-low, RBC low, MCV normal, Platelet
// normal) PLUS a critical value (S1) — two reports from the SAME lab with
// identical ranges (→ the comparison shows a shared range column).
type Row = [string, number, string, number, number, string];
function rows(hb: number, k: number, kFlag: string): Row[] {
  return [
    ["Hemoglobin", hb, "g/dL", 12, 15, hb < 12 ? "borderline_low" : "normal"],
    ["RBC", 3.5, "million/µL", 3.8, 4.8, "low"],
    ["MCV", 88, "fL", 83, 101, "normal"],
    ["Platelet Count", 250, "10^3/µL", 150, 410, "normal"],
    ["Potassium", k, "mmol/L", 3.5, 5.1, kFlag],
  ];
}
const REPORTS = [
  { date: "2026-08-01", lab: "MedPlus", rows: rows(11.4, 6.2, "critical_high") },
  { date: "2026-05-01", lab: "MedPlus", rows: rows(11.9, 4.4, "normal") },
];

async function seed(admin: SupabaseClient, plan: string) {
  const email = `fixes2-journey-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan }).eq("id", uid);
  const { data: dictParams } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  const reportIds: string[] = [];
  for (const rep of REPORTS) {
    const rid = crypto.randomUUID();
    reportIds.push(rid);
    await admin.from("reports").insert({
      id: rid,
      owner_id: uid,
      report_type: "blood",
      status: "complete",
      report_date: rep.date,
      lab_name: rep.lab,
      age_band: "40-49",
      sex: "Male",
      patient_name: "Asha Kumar",
    });
    await admin.from("report_parameters").insert(
      rep.rows.map(([display, value, unit, lo, hi, flag]) => ({
        report_id: rid,
        parameter_id: idByName.get(display) ?? null,
        raw_name: display,
        value,
        canonical_value: value,
        unit,
        ref_low: lo,
        ref_high: hi,
        ref_source: "printed_range",
        flag,
        quality_flags: [],
      })),
    );
  }
  return { uid, email, reportIds };
}

async function cleanup(admin: SupabaseClient, uid: string, reportIds: string[]) {
  for (const rid of reportIds) {
    await admin.from("report_parameters").delete().eq("report_id", rid);
    await admin.from("analyses").delete().eq("report_id", rid);
    await admin.from("reports").delete().eq("id", rid);
  }
  if (uid) await admin.auth.admin.deleteUser(uid);
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/**
 * Expand every collapsed CONTENT group so hidden cards become visible (lesson
 * #55). Scoped to the results/compare group toggles by testid — NEVER the whole
 * page, whose nav "Learn" dropdown is also aria-expanded=false and would loop
 * forever (lesson #55 corollary).
 */
async function expandAll(page: Page) {
  const toggles = page
    .getByTestId("panel-group-toggle")
    .or(page.getByTestId("compare-group-toggle"));
  for (let i = 0; i < 16; i++) {
    const collapsed = toggles.and(page.locator('[aria-expanded="false"]')).first();
    if ((await collapsed.count()) === 0) break;
    await collapsed.click();
  }
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`FIXES2 pro journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin, "unlimited");
    });
    test.afterAll(async () => ctx && cleanup(admin, ctx.uid, ctx.reportIds));

    test("the full founder journey holds, zero console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1) Sign in, 2) reach the dashboard.
      await signIn(page, ctx.email);

      // 3) Open a report by CLICKING its card (not by URL).
      const card = page.getByTestId("report-card").first();
      await expect(card).toBeVisible();
      await card.click();
      await expect(page).toHaveURL(/\/results\//);

      // A critical value renders first, expanded, ungated (S1).
      await expect(page.getByTestId("critical-section")).toBeVisible();

      // 4) EVERY parameter card shows a visible value, ValueLine and explanation.
      await expandAll(page);
      const cards = page.getByTestId("parameter-card");
      const n = await cards.count();
      expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const c = cards.nth(i);
        await expect(c).toBeVisible();
        await expect(c.locator("[data-numeric]")).toBeVisible();
        await expect(c.getByTestId("value-line")).toBeVisible();
        await expect(c.getByTestId("param-oneliner")).toBeVisible();
      }

      // 6) Click each tab; its panel content becomes visible.
      const tabs = page.getByTestId("results-tabs").getByRole("tab");
      const tabCount = await tabs.count();
      for (let i = 0; i < tabCount; i++) {
        await tabs.nth(i).click();
        await expect(page.getByTestId("results-tabs").getByRole("tabpanel")).toBeVisible();
      }

      // 5) Exactly ONE "About retesting" SECTION (exact count, not >0) — the
      //    founder counted sections. The cross-report set is now a DISTINCT
      //    "Changes since your last report" group, so the duplicate is gone.
      //    (The Disclosure renders its title in both a mobile button and a desktop
      //    heading, so raw text would count 2; the SECTION is the honest unit.)
      //    FIXES3 finding 10: questions + the doctor PDF now live in ONE
      //    "For your doctor" tab (tab-doctor).
      await page.getByTestId("tab-doctor").click();
      await expect(page.getByTestId("qgroup-about_retesting")).toHaveCount(1);
      await expect(page.getByText("Changes since your last report").first()).toBeVisible();

      // 8) The doctor sheet downloads (a REAL download event, non-empty file) —
      //    same merged "For your doctor" tab.
      await page.getByTestId("tab-doctor").click();
      const dlPromise = page.waitForEvent("download");
      await page.getByTestId("doctor-pdf-button").click();
      const download = await dlPromise;
      expect(download.suggestedFilename()).toMatch(/^for-your-doctor/);
      expect(statSync((await download.path())!).size).toBeGreaterThan(500);

      // 9) Navigate to /dashboard/compare by CLICKING.
      await page.getByTestId("tab-overall").click();
      await page.getByTestId("compare-link").click();
      await expect(page).toHaveURL(/\/dashboard\/compare/);

      // 10) Parameter name + value render ABOVE the explanation (bounding boxes).
      const oneLinerRow = page.getByTestId("compare-oneliner-row").first();
      await expect(oneLinerRow).toBeVisible();
      const valueRow = page.getByTestId("compare-row").first();
      const vb = await valueRow.boundingBox();
      const ob = await oneLinerRow.boundingBox();
      expect(vb!.y).toBeLessThan(ob!.y);

      // 11) The shared range column is visible (both reports = same lab MedPlus).
      await expect(page.getByTestId("compare-range-header")).toBeVisible();
      await expect(page.getByTestId("compare-range-cell").first()).toBeVisible();

      // 12) Reload — a cold load, still signed in — renders correctly (the exact
      //     scenario that produced the earlier client-side crash).
      await page.reload();
      await expect(page.getByTestId("compare-scroll")).toBeVisible();
      await expect(page.getByTestId("compare-range-header")).toBeVisible();

      // No horizontal scroll at 390px.
      if (vp.width === 390) {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }

      // 13) Zero console errors / pageerrors across the ENTIRE journey.
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });

  test.describe(`FIXES2 free journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin, "free");
    });
    test.afterAll(async () => ctx && cleanup(admin, ctx.uid, ctx.reportIds));

    test("the gating line holds; a critical value is never hidden", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page, ctx.email);
      await page.getByTestId("report-card").first().click();
      await expect(page).toHaveURL(/\/results\//);

      // A critical value renders first, expanded, visible to a FREE user (S1/S5).
      await expect(page.getByTestId("critical-section")).toBeVisible();
      await expect(page.getByTestId("urgent-callout")).toBeVisible();

      // Data is visible for a free user: every value, ValueLine and one-liner.
      await expandAll(page);
      const cards = page.getByTestId("parameter-card");
      const n = await cards.count();
      for (let i = 0; i < n; i++) {
        await expect(cards.nth(i).locator("[data-numeric]")).toBeVisible();
        await expect(cards.nth(i).getByTestId("value-line")).toBeVisible();
        await expect(cards.nth(i).getByTestId("param-oneliner")).toBeVisible();
      }

      // Only INTERPRETATION is gated: the report-summary shows the unlock, not text.
      await expect(page.getByTestId("report-summary-lock")).toBeVisible();

      // Compare — ranges + values stay visible to a free user (data never gated).
      await page.goto("/dashboard/compare");
      await expect(page.getByTestId("compare-scroll")).toBeVisible();
      await expect(page.getByTestId("compare-range-header")).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
