/**
 * e2e/multipage-review.spec.ts — Phase 9: the extraction-review step, in a real
 * browser, at both viewports. The pipeline OUTCOME (a 'review'-paused report with
 * candidates) is seeded — the extraction itself is unit-tested — and this proves
 * what a human sees: the review renders with page-tagged values, a value can be
 * edited and the change is visible, and confirming fires the correction and moves
 * the report toward analysis. Zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Multipage-Review-Pw-9!q";

function candidate(name: string, id: string, value: string, page: number) {
  return {
    rawName: name, rawValue: value, unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17,
    confidence: 1, sourceLocation: "vision:0", qualityFlags: [], sourcePage: page,
    parameterId: id, canonicalName: name, category: "cbc", canonicalUnit: "g/dL",
    conversionFactor: null, canonicalValue: Number(value), refLow: 13, refHigh: 17,
    criticalLow: null, criticalHigh: null, refSource: "printed_range", flag: "normal", matchMethod: "exact",
  };
}

async function seedReview(admin: SupabaseClient, uid: string) {
  const rid = crypto.randomUUID();
  const matches = [
    candidate("Hemoglobin", "p1", "15.1", 1),
    candidate("RBC Count", "p2", "5.0", 1),
    candidate("Platelet Count", "p3", "250", 2),
  ];
  const { error } = await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "review",
    input_kind: "image", review_candidates: { matches, visionUsage: null },
  });
  if (error) throw error;
  return rid;
}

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
  test.describe(`multipage review — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const uids: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => {
      for (const uid of uids) {
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      }
    });

    test("review renders page-tagged values; edit is visible; confirm fires the correction", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `multipage-review-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      uids.push(uid);
      await signIn(page, email);
      const rid = await seedReview(admin, uid);

      // The review step renders, with a value per extracted parameter across pages.
      await page.goto(`/results/${rid}`);
      await expect(page.getByTestId("review-step")).toBeVisible();
      await expect(page.getByTestId("review-row")).toHaveCount(3);
      await expect(page.getByTestId("review-page")).toHaveCount(2); // two source pages
      for (const row of await page.getByTestId("review-row").all()) await expect(row).toBeVisible();

      // Edit one value and assert the change is visible + marked as corrected.
      const firstValue = page.getByTestId("review-value").first();
      await firstValue.fill("10.5");
      await expect(firstValue).toHaveValue("10.5");
      await expect(page.getByTestId("review-corrected").first()).toBeVisible();

      // Confirm → the correction is POSTed to confirm-review and analysis proceeds.
      const reqPromise = page.waitForRequest((r) => r.url().includes(`/confirm-review`) && r.method() === "POST");
      await page.getByTestId("review-confirm").click();
      const req = await reqPromise;
      expect(JSON.parse(req.postData() ?? "{}").corrections).toContainEqual({ index: 0, value: "10.5" });
      // We move off the review step toward processing/analysis.
      await expect(page).toHaveURL(/\/results\/.*processing=true/);

      // Simulate the analysis completing so the processing screen resolves cleanly.
      await admin.from("reports").update({ status: "complete", review_candidates: null }).eq("id", rid);

      if (vp.width < 500) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
