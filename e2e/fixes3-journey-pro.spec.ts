/**
 * e2e/fixes3-journey-pro.spec.ts — the mandatory FIXES3 pro/unlimited journey.
 * Every finding in this session was found by the founder USING the product. This
 * walks the real path (sign in → header stays signed-in → dashboard by clicking →
 * failed reports absent → open a report → EVERY card has value+ValueLine+
 * explanation incl. Other results → two tabs → download → settings toggles
 * persist → compare → reload still signed in) with VISIBILITY assertions and zero
 * console errors, at 390×844 AND 1280×800.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Fixes3-Pro-Pw-9!v";

// The founder's CBC shape incl. the three page-less absolute counts (finding 9)
// and a critical value (S1). raw_name is what an unmatched row would carry; the
// dictionary join resolves the rest.
type Row = [string, number, string, number, number, string];
const ROWS: Row[] = [
  ["Hemoglobin", 11.4, "g/dL", 12, 15, "borderline_low"],
  ["RBC", 3.53, "million/µL", 3.8, 4.8, "low"],
  ["MCV", 98.3, "fL", 83, 101, "normal"],
  ["Eosinophils", 6.4, "%", 1, 6, "high"],
  ["Absolute Monocyte Count", 550, "/cumm", 200, 1000, "normal"],
  ["Absolute Eosinophil Count", 340, "/cumm", 20, 500, "normal"],
  ["Absolute Basophil Count", 40, "/cumm", 20, 100, "normal"],
  ["Potassium", 6.9, "mmol/L", 3.5, 5.1, "critical_high"],
];

async function seed(admin: SupabaseClient) {
  const email = `fixes3-pro-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);
  const { data: dict } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dict ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  const reportIds: string[] = [];
  // Two complete reports (drives the compare link) + one FAILED report (finding 2).
  for (const date of ["2026-08-01", "2026-05-01"]) {
    const rid = crypto.randomUUID();
    reportIds.push(rid);
    await admin.from("reports").insert({
      id: rid, owner_id: uid, report_type: "blood", status: "complete",
      report_date: date, lab_name: "MedPlus", patient_name: "Asha Kumar",
    });
    await admin.from("report_parameters").insert(
      ROWS.map(([raw, value, unit, lo, hi, flag]) => ({
        report_id: rid,
        parameter_id: idByName.get(raw) ?? null,
        raw_name: raw, value, canonical_value: value, unit,
        ref_low: lo, ref_high: hi, ref_source: "printed_range", flag, quality_flags: [],
      })),
    );
  }
  const failedId = crypto.randomUUID();
  reportIds.push(failedId);
  await admin.from("reports").insert({
    id: failedId, owner_id: uid, report_type: "blood", status: "failed", failure_stage: "ocr",
  });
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
 * Signed-in header (finding 1): no "Sign in" link anywhere, and the signed-in
 * affordance is present + visible. Desktop shows the account menu; mobile hides
 * it behind the (visible) hamburger — so nav-account is ATTACHED at both (proving
 * AuthNav resolved to signed-in) and the visible element is asserted per viewport.
 */
async function expectSignedInHeader(page: Page) {
  await expect(page.getByTestId("nav-signin")).toHaveCount(0);
  const account = page.getByTestId("nav-account");
  await expect(account).toHaveCount(1); // waits out the loading placeholder
  if (await account.isVisible()) {
    await expect(account).toBeVisible();
  } else {
    await expect(page.getByTestId("nav-hamburger")).toBeVisible();
  }
}

async function expandAll(page: Page) {
  const toggles = page.getByTestId("panel-group-toggle").or(page.getByTestId("compare-group-toggle"));
  for (let i = 0; i < 20; i++) {
    const collapsed = toggles.and(page.locator('[aria-expanded="false"]')).first();
    if ((await collapsed.count()) === 0) break;
    await collapsed.click();
  }
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`FIXES3 pro journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session (redirects to /login locally)");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin);
    });
    test.afterAll(async () => ctx && cleanup(admin, ctx.uid, ctx.reportIds));

    test("the founder journey holds end to end, zero console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1–2) Sign in; the header shows signed-in IMMEDIATELY (finding 1).
      await signIn(page, ctx.email);
      await expectSignedInHeader(page);

      // ...and after navigating to several pages...
      for (const path of ["/pricing", "/parameters", "/dashboard"]) {
        await page.goto(path);
        await expectSignedInHeader(page);
      }
      // ...and after a full reload.
      await page.reload();
      await expectSignedInHeader(page);

      // 4) Failed reports are ABSENT from the dashboard (finding 2): 2 complete
      //    cards, never a "couldn't be read" card.
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByTestId("report-card")).toHaveCount(2);
      await expect(page.getByText(/couldn.t be read/i)).toHaveCount(0);
      // Finding 4/6: no headline value on the card, no cherry-picked banner.
      await expect(page.getByTestId("card-headline")).toHaveCount(0);
      await expect(page.getByTestId("improvement-surface")).toHaveCount(0);
      // Finding 5: the compare link is a visible button with a ≥44px target.
      const compareLink = page.getByTestId("compare-link").first();
      await expect(compareLink).toBeVisible();
      expect((await compareLink.boundingBox())!.height).toBeGreaterThanOrEqual(44);

      // 5) Open a report by CLICKING its card.
      await page.getByTestId("report-card").first().click();
      await expect(page).toHaveURL(/\/results\//);
      await expectSignedInHeader(page);
      await expect(page.getByTestId("critical-section")).toBeVisible();

      // 6+9) EVERY parameter card shows value + ValueLine + a visible explanation,
      //      including the ones under "Other results".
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
        await expect(c.getByTestId("param-oneliner")).not.toBeEmpty();
      }

      // 7) Exactly TWO secondary tabs (finding 10).
      const tabs = page.getByTestId("results-tabs").getByRole("tab");
      await expect(tabs).toHaveCount(2);

      // 8) Click each tab; its panel becomes visible.
      const tabCount = await tabs.count();
      for (let i = 0; i < tabCount; i++) {
        await tabs.nth(i).click();
        await expect(page.getByTestId("results-tabs").getByRole("tabpanel")).toBeVisible();
      }

      // 10) The doctor PDF downloads (a REAL event, non-empty) from the merged tab.
      await page.getByTestId("tab-doctor").click();
      const dl = page.waitForEvent("download");
      await page.getByTestId("doctor-pdf-button").click();
      const download = await dl;
      expect(statSync((await download.path())!).size).toBeGreaterThan(500);

      // 11) Settings toggles: click → state changes → reload → persisted (finding 13).
      await page.getByTestId("nav-hamburger").click().catch(() => {});
      await page.goto("/settings");
      await expectSignedInHeader(page);
      const assistant = page.getByTestId("assistant-settings").getByRole("switch");
      const before = await assistant.getAttribute("aria-checked");
      await assistant.click();
      await expect(page.getByTestId("assistant-settings").getByRole("switch")).not.toHaveAttribute(
        "aria-checked",
        before ?? "false",
      );
      await page.reload();
      await expectSignedInHeader(page);
      const after = await page.getByTestId("assistant-settings").getByRole("switch").getAttribute("aria-checked");
      expect(after).not.toBe(before); // persisted across reload

      // 12) Navigate to /dashboard/compare by clicking.
      await page.goto("/dashboard");
      await page.getByTestId("compare-link").first().click();
      await expect(page).toHaveURL(/\/dashboard\/compare/);

      // 13) Reload — cold load, STILL signed in — renders correctly.
      await page.reload();
      await expectSignedInHeader(page);
      await expect(page.getByTestId("compare-scroll")).toBeVisible();

      if (vp.width === 390) {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }

      // 14) Zero console errors / pageerrors across the WHOLE journey.
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
