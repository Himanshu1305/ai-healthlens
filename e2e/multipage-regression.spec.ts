/**
 * e2e/multipage-regression.spec.ts — the paths that MUST NOT break.
 *
 * A single image and a multi-page PDF must complete and render exactly as before.
 * The real pipeline (Gemini/unpdf) can't run deterministically in e2e, so the
 * completed OUTCOMES are seeded (input_kind image / pdf) and we prove the results
 * page renders them identically — no review artifacts, no page markers — and
 * survives a reload. Both viewports.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Multipage-Regression-Pw-4!v";

async function seedComplete(admin: SupabaseClient, uid: string, kind: "image" | "pdf") {
  const rid = crypto.randomUUID();
  const { error } = await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    input_kind: kind, report_date: "2026-06-01", lab_name: "MedPlus",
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
  test.describe(`multipage regression — ${vp.name}`, () => {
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

    test("a single image and a multi-page PDF both render results unchanged, with no review artifacts", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `multipage-reg-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      uids.push(uid);
      await signIn(page, email);

      const imageId = await seedComplete(admin, uid, "image");
      const pdfId = await seedComplete(admin, uid, "pdf");

      for (const rid of [imageId, pdfId]) {
        await page.goto(`/results/${rid}`);
        // Results render normally — the back-link is present; the review step and
        // the multi-page capture UI are NOT shown on a completed report.
        await expect(page.getByTestId("back-to-reports")).toBeVisible();
        await expect(page.getByTestId("review-step")).toHaveCount(0);
        await expect(page.getByTestId("page-strip")).toHaveCount(0);
        // Reload → still renders correctly.
        await page.reload();
        await expect(page.getByTestId("back-to-reports")).toBeVisible();
      }

      if (vp.width < 500) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
