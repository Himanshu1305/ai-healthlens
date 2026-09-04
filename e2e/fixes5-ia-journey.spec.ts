/**
 * e2e/fixes5-ia-journey.spec.ts — the information architecture, walked by a human.
 *
 * Reports live on the Dashboard (list + deletion). Profile owns identity — no
 * report list. Settings owns preferences — no report list. A deletion persists
 * across a reload, and the person selector still filters after the IA change. Both
 * viewports; zero console errors; every journey reloads.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes5-IA-Pw-2!k";

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function navTo(page: Page, mobile: boolean, dest: "dashboard" | "profile" | "settings") {
  const target = mobile
    ? dest === "dashboard" ? "mobile-nav-dashboard" : dest === "profile" ? "mobile-profile" : "mobile-nav-settings"
    : dest === "dashboard" ? "nav-dashboard" : dest === "profile" ? "nav-profile" : "nav-settings";
  await page.getByTestId(mobile ? "nav-hamburger" : "nav-account").click();
  const link = page.getByTestId(target);
  await expect(link).toBeVisible(); // wait for the menu to open before clicking
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/${dest}`));
}

for (const vp of [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "desktop", width: 1280, height: 800, mobile: false },
]) {
  test.describe(`fixes5 IA journey — ${vp.name}`, () => {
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
        await admin.from("family_members").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      }
    });

    test("Dashboard owns reports + deletion; Profile/Settings do not; person selector still filters", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const email = `fixes5-ia-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      uids.push(uid);
      // Pro (so the Profile family section shows) + a family member + reports.
      await admin.from("profiles").update({ plan: "pro" }).eq("id", uid);
      const { data: mem } = await admin.from("family_members")
        .insert({ owner_id: uid, label: "Mum", year_of_birth: 1960, sex: "female" }).select("id").single();
      await admin.from("reports").insert([
        { owner_id: uid, member_id: null, report_type: "blood", status: "complete", lab_name: "Self Lab A" },
        { owner_id: uid, member_id: null, report_type: "blood", status: "complete", lab_name: "Self Lab B" },
        { owner_id: uid, member_id: mem!.id, report_type: "blood", status: "complete", lab_name: "Mum Lab" },
      ]);

      await signIn(page, email); // lands on the Dashboard

      // 2) The report list is visible ON THE DASHBOARD (self view → 2 own reports).
      await expect(page.getByTestId("report-cards")).toBeVisible();
      await expect(page.getByTestId("report-card")).toHaveCount(2);

      // 3) Profile: NO report list; name, plan and family are present.
      await navTo(page, vp.mobile, "profile");
      await expect(page.getByTestId("profile-reports")).toHaveCount(0);
      await expect(page.locator('input[name="display_name"]')).toBeVisible();
      await expect(page.getByTestId("profile-plan")).toBeVisible();
      await expect(page.getByTestId("profile-family")).toBeVisible();

      // 4) Settings: consents + toggles + invoices; NO report list.
      await navTo(page, vp.mobile, "settings");
      await expect(page.getByTestId("consent-analysis")).toBeVisible();
      await expect(page.getByTestId("newsletter-toggle")).toBeVisible();
      await expect(page.getByTestId("invoices-section")).toBeVisible();
      await expect(page.getByTestId("profile-reports")).toHaveCount(0);
      await expect(page.getByTestId("report-cards")).toHaveCount(0);

      // 5) Return to Dashboard, delete a report → it disappears.
      await navTo(page, vp.mobile, "dashboard");
      await expect(page.getByTestId("report-card")).toHaveCount(2);
      await page.getByTestId("delete-report-start").first().click();
      await page.getByTestId("delete-report-confirm-button").click();
      await expect(page.getByTestId("report-card")).toHaveCount(1);

      // 6) Reload → still gone (a deletion that reverts on reload is worse than none).
      await page.reload();
      await expect(page.getByTestId("report-card")).toHaveCount(1);

      // 7) The person selector still filters after the IA change, and the selected
      //    name persists across a reload.
      await page.getByTestId("person-selector").locator("select").selectOption({ label: "Mum" });
      await expect(page).toHaveURL(/person=/);
      await expect(page.getByTestId("selected-person-heading")).toContainText(/Mum/);
      await expect(page.getByTestId("report-card")).toHaveCount(1); // Mum's one report
      await page.reload();
      await expect(page.getByTestId("selected-person-heading")).toContainText(/Mum/);
      await expect(page.getByTestId("report-card")).toHaveCount(1);

      if (vp.mobile) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
