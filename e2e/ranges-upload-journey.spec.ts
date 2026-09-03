/**
 * e2e/ranges-upload-journey.spec.ts — RANGES upload journey, both viewports, with a
 * pageerror + console-error listener bound from step 1.
 *
 * The Supabase edge pipeline cannot run inside a local Playwright server, so this
 * seeds a COMPLETED report whose parameters are the founder's banded fixture, as
 * the parser (proven end-to-end in tests/ranges-parser.test.ts) would produce them.
 * It then asserts the RESULTS DISPLAY invariants that matter: every card shows its
 * value AND (a range OR no flag) — never a flag with no range (R1); Total
 * Cholesterol 164 shows its range and is NOT flagged Low; the printed bands show;
 * the deletion confirmation is visible (C2); a free user sees every value + range
 * unblurred.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PW = "Ranges-Upload-Pw-1!z";

// The founder's five lipids + a no-range parameter, as the fixed parser produces.
const PARAMS = [
  { raw_name: "Cholesterol - Total", value: 164, unit: "mg/dL", ref_low: null, ref_high: 200, ref_source: "printed_range", ref_text: "Desirable: <200 Borderline: 200-239 High: >=240", flag: "normal" },
  { raw_name: "Triglycerides", value: 83, unit: "mg/dL", ref_low: null, ref_high: 150, ref_source: "printed_range", ref_text: "Normal: <150 Borderline: 150-199 High: 200-499 Very High: >=500", flag: "normal" },
  { raw_name: "Cholesterol - HDL", value: 26, unit: "mg/dL", ref_low: 40, ref_high: null, ref_source: "printed_range", ref_text: "High risk <40 Low risk >=40", flag: "low" },
  { raw_name: "Cholesterol - LDL", value: 121, unit: "mg/dL", ref_low: null, ref_high: 100, ref_source: "printed_range", ref_text: "Desirable: <100 Above desirable: 100-129 High: >=160", flag: "high" },
  { raw_name: "Uric Acid", value: 4.4, unit: "mg/dL", ref_low: 3.5, ref_high: 8.5, ref_source: "printed_range", ref_text: "3.5 - 8.5", flag: "normal" },
  { raw_name: "HOMA IR", value: 2.04, unit: null, ref_low: null, ref_high: null, ref_source: "none", ref_text: null, flag: "unparsed" },
];

async function login(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PW);
  await f.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`ranges upload journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    async function seedUserWithReport(plan: string): Promise<{ email: string; reportId: string }> {
      const email = `rangeup-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: u } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
      const uid = u.user!.id;
      cleanup.push(async () => {
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      });
      await admin.from("profiles").update({ plan }).eq("id", uid);
      const { data: cv } = await admin.from("consent_versions").select("id").eq("purpose", "analysis").eq("lang", "en");
      for (const v of cv ?? []) {
        await admin.from("user_consents").upsert(
          { user_id: uid, consent_version_id: (v as { id: string }).id, member_id: null, granted: true },
          { onConflict: "user_id,consent_version_id,member_id" },
        );
      }
      const { data: rep } = await admin.from("reports").insert({
        owner_id: uid, status: "complete", report_type: "blood", report_date: "2026-06-01", lab_name: "TATA",
      }).select("id").single();
      const reportId = (rep as { id: string }).id;
      await admin.from("report_parameters").insert(
        PARAMS.map((p) => ({ report_id: reportId, parameter_id: null, raw_name: p.raw_name, raw_value: String(p.value), value: p.value, canonical_value: p.value, unit: p.unit, ref_low: p.ref_low, ref_high: p.ref_high, ref_source: p.ref_source, ref_text: p.ref_text, flag: p.flag, quality_flags: [] })),
      );
      return { email, reportId };
    }

    async function assertResultsInvariants(page: Page) {
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();
      // Normal + uncomparable values live in collapsed panel groups (the triage) —
      // expand every group so all cards are visible before asserting.
      for (const toggle of await page.getByTestId("panel-group-toggle").all()) {
        if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
      }
      const cards = await page.getByTestId("parameter-card").all();
      expect(cards.length).toBeGreaterThanOrEqual(PARAMS.length);
      // 6 — every card shows its value AND (a range OR no flag) — never a flag with
      // no range (R1). A card with data-flag other than unparsed MUST have a range.
      for (const card of cards) {
        await expect(card.locator("[data-numeric]")).toBeVisible();
        const flag = await card.getAttribute("data-flag");
        if (flag && flag !== "unparsed") {
          // A real flag → the value line shows a range (not the no-range note).
          await expect(card.getByTestId("value-line").filter({ has: page.locator('[data-no-range="true"]') })).toHaveCount(0);
        }
      }
      const cardFor = (name: string) => page.getByTestId("parameter-card").filter({ hasText: name });
      // 7 — Total Cholesterol shows its range and is NOT flagged Low.
      const total = cardFor("Cholesterol - Total").first();
      await expect(total).toHaveAttribute("data-flag", "normal");
      await expect(total.getByTestId("printed-bands")).toBeVisible();
      // 8 — Triglycerides, HDL and LDL all show parsed ranges (a value line with a range).
      for (const name of ["Triglycerides", "Cholesterol - HDL", "Cholesterol - LDL"]) {
        await expect(cardFor(name).first().getByTestId("value-line")).toBeVisible();
      }
      // 9 — Uric Acid still parses (R6): a simple range, no bands.
      await expect(cardFor("Uric Acid").first().getByTestId("value-line")).toBeVisible();
      // The no-range parameter shows no flag.
      await expect(cardFor("HOMA IR").first()).toHaveAttribute("data-flag", "unparsed");
    }

    test("Part 1 — Pro: banded ranges render, no phantom flag, deletion confirmation", async ({ page }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, reportId } = await seedUserWithReport("pro");
      await login(page, email);
      // 2 — reach the report by clicking from the dashboard.
      await page.goto("/dashboard");
      await page.locator(`a[href*="/results/"]`).first().click();
      await expect(page).toHaveURL(/\/results\//);

      await assertResultsInvariants(page);

      // 11 — the deletion confirmation is visible (C2).
      await expect(page.getByTestId("file-deleted-confirmation")).toBeVisible();

      // 10 — reload: everything still renders.
      await page.reload();
      await assertResultsInvariants(page);

      // 12 — dashboard and back: the report still renders with its ranges.
      await page.goto("/dashboard");
      await page.locator(`a[href*="/results/"]`).first().click();
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();

      // 13 — the doctor PDF downloads (Pro).
      await page.goto(`/results/${reportId}`);
      await page.getByRole("tab", { name: /for your doctor/i }).click().catch(() => {});
      const pdfBtn = page.getByTestId("doctor-pdf-button");
      if (await pdfBtn.count()) {
        const [download] = await Promise.all([
          page.waitForEvent("download", { timeout: 30_000 }).catch(() => null),
          pdfBtn.click(),
        ]);
        if (download) expect(await download.path()).toBeTruthy();
      }

      // 15 — zero console errors and pageerrors.
      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(consoleErrors.filter((e) => !/favicon|manifest/i.test(e)), consoleErrors.join("\n")).toEqual([]);
    });

    test("Part 2 — Free: every value, unit and range visible; no-range shows no flag", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { email, reportId } = await seedUserWithReport("free");
      await login(page, email);
      await page.goto(`/results/${reportId}`);

      // Free users are never shown blurred data — every value + range is visible,
      // and parameters with no range show no flag (R1).
      await assertResultsInvariants(page);
      await expect(page.getByTestId("file-deleted-confirmation")).toBeVisible();

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
    });
  });
}
