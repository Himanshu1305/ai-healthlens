/**
 * e2e/account-report-list.spec.ts — Phase 3: labelled dates and patient names.
 *
 * Iterates EVERY report card and asserts each shows a LABELLED date (Tested /
 * Uploaded), never bare. A card whose report carries an extracted name shows it;
 * a card without one shows no name and no placeholder. A very long name does not
 * break the card at 390px. Zero console errors, both viewports.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Acct-List-Pw-3!w";
const LONG_NAME = "Bartholomew Alexander Fitzwilliam-Montgomery the Third";

async function seed(admin: SupabaseClient) {
  const email = `acct-list-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  const reportIds: string[] = [];
  // A report WITH a test date + a name; one WITHOUT a test date (upload-only)
  // and no name; one with a very long name.
  const rows: Array<{ date: string | null; name: string | null }> = [
    { date: "2024-10-24", name: "Asha Kumar" },
    { date: null, name: null },
    { date: "2025-06-15", name: LONG_NAME },
  ];
  for (const row of rows) {
    const rid = crypto.randomUUID();
    reportIds.push(rid);
    await admin.from("reports").insert({
      id: rid, owner_id: uid, report_type: "blood", status: "complete",
      report_date: row.date, lab_name: "MedPlus", patient_name: row.name,
    });
  }
  return { uid, email, reportIds };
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
  test.describe(`Phase 3 report list — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin);
    });
    test.afterAll(async () => {
      if (ctx) {
        await admin.from("reports").delete().eq("owner_id", ctx.uid);
        await admin.auth.admin.deleteUser(ctx.uid).catch(() => {});
      }
    });

    test("every card has a labelled date; names show where present", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await signIn(page, ctx.email);
      await expect(page).toHaveURL(/\/dashboard/);

      const dates = page.getByTestId("card-test-date");
      const n = await dates.count();
      expect(n).toBe(3);
      // EVERY card's date is labelled Tested/Uploaded — never bare.
      for (let i = 0; i < n; i++) {
        await expect(dates.nth(i)).toBeVisible();
        await expect(dates.nth(i)).toHaveText(/^(Tested|Uploaded)\s/);
      }

      // The named reports show their name; exactly two of the three have one.
      await expect(page.getByTestId("card-patient-name")).toHaveCount(2);
      await expect(page.getByText("Asha Kumar")).toBeVisible();

      // No placeholder leaked for the nameless report.
      await expect(page.getByText(/^(null|Unknown)$/)).toHaveCount(0);

      if (vp.width === 390) {
        // The long name must not cause horizontal overflow.
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
