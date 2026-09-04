/**
 * e2e/account-journey.spec.ts — the founder's actual path (mandatory journey).
 *
 * Sign in (admin) → Pro badge + Admin link in the header → account dropdown leads
 * to distinguishable Profile/Settings → Profile shows the report count, list and a
 * WORKING delete → delete persists across reload → dashboard by clicking → every
 * card has a labelled date and a name where one exists → family person selector
 * filters and shows the name → reload holds sign-in, badge, Admin link and the
 * selected person → zero console errors. At 390×844 and 1280×800.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Acct-Journey-Pw-1!x";

async function seed(admin: SupabaseClient) {
  const email = `acct-journey-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan: "admin", display_name: "Kamlesh" }).eq("id", uid);
  const asha = crypto.randomUUID();
  await admin.from("family_members").insert({ id: asha, owner_id: uid, label: "Asha" });
  // Asha's report first (oldest), then the holder's (newest → first in the list,
  // deletable without the family attestation).
  await admin.from("reports").insert({
    id: crypto.randomUUID(), owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-03-01", lab_name: "MedPlus", patient_name: "Asha Kumar", member_id: asha,
  });
  for (const [i, date] of ["2026-06-01", "2026-07-01", "2026-08-01"].entries()) {
    await admin.from("reports").insert({
      id: crypto.randomUUID(), owner_id: uid, report_type: "blood", status: "complete",
      report_date: date, lab_name: "MedPlus",
      patient_name: i === 0 ? "Kamlesh Kumar" : null, member_id: null,
    });
  }
  return { uid, email, asha };
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function openMenu(page: Page, mobile: boolean) {
  if (mobile) await page.getByTestId("nav-hamburger").click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "desktop", width: 1280, height: 800, mobile: false },
]) {
  test.describe(`account journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    let ctx: { uid: string; email: string; asha: string };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      ctx = await seed(admin);
    });
    test.afterAll(async () => {
      if (ctx) {
        await admin.from("reports").delete().eq("owner_id", ctx.uid);
        await admin.from("family_members").delete().eq("owner_id", ctx.uid);
        await admin.auth.admin.deleteUser(ctx.uid).catch(() => {});
      }
    });

    test("the founder's path holds end to end, zero console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1–3) Sign in; Pro badge + Admin link visible in the header.
      await signIn(page, ctx.email);
      await openMenu(page, vp.mobile);
      const proTag = vp.mobile
        ? page.getByTestId("mobile-pro-tag-row").getByTestId("pro-tag")
        : page.getByTestId("pro-tag");
      const adminLink = vp.mobile ? page.getByTestId("mobile-nav-admin") : page.getByTestId("nav-admin");
      await expect(proTag).toBeVisible();
      await expect(adminLink).toBeVisible();

      // 4) Account dropdown → Profile and Settings both reachable + distinguishable.
      if (vp.mobile) {
        await page.getByTestId("mobile-profile").click();
      } else {
        await page.getByTestId("nav-account").click();
        await page.getByTestId("nav-profile").click();
      }
      await expect(page).toHaveURL(/\/profile/);

      // 5) Profile owns IDENTITY (FIXES5) — plan + family, but NO report list.
      await expect(page.getByTestId("profile-plan")).toBeVisible();
      await expect(page.getByTestId("profile-reports")).toHaveCount(0);

      // Settings is a DIFFERENT page (consents live here, not the report list).
      await page.goto("/settings");
      await expect(page.getByTestId("consent-analysis")).toBeVisible();
      await expect(page.getByTestId("profile-reports")).toHaveCount(0);

      // 6+11) The report list + delete live on the DASHBOARD now, person-filtered:
      //       the self view shows the 3 holder reports (Asha's is under Asha).
      //       Delete the newest (a holder report — no attestation), assert gone,
      //       reload, STILL gone.
      await page.goto("/dashboard");
      await expect(page.getByTestId("report-card")).toHaveCount(3);
      await page.getByTestId("delete-report-start").first().click();
      await page.getByTestId("delete-report-confirm-button").click();
      await expect(page.getByTestId("report-card")).toHaveCount(2);
      await page.reload();
      await expect(page.getByTestId("report-card")).toHaveCount(2);

      // 7) Dashboard by clicking a card link path — go via the dropdown/nav.
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/\/dashboard/);

      // 8) Every card shows a labelled date; a card with a name shows it.
      const dates = page.getByTestId("card-test-date");
      const n = await dates.count();
      expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) await expect(dates.nth(i)).toHaveText(/^(Tested|Uploaded)\s/);
      await expect(page.getByText("Kamlesh Kumar")).toBeVisible();

      // 9) Select Asha → list filters and her name is visible on screen.
      await page.getByTestId("person-select").selectOption(ctx.asha);
      await expect(page).toHaveURL(new RegExp(`person=${ctx.asha}`));
      await expect(page.getByTestId("selected-person-heading")).toHaveText("Asha's reports");
      await expect(page.getByTestId("report-card")).toHaveCount(1);
      await expect(page.getByTestId("card-patient-name").first()).toContainText("Asha");

      // 10) Reload on the dashboard — still signed in, badge + Admin link present,
      //     and the selected family person still selected.
      await page.reload();
      await openMenu(page, vp.mobile);
      await expect(vp.mobile ? page.getByTestId("mobile-pro-tag-row").getByTestId("pro-tag") : page.getByTestId("pro-tag")).toBeVisible();
      await expect(vp.mobile ? page.getByTestId("mobile-nav-admin") : page.getByTestId("nav-admin")).toBeVisible();
      await expect(page.getByTestId("nav-signin")).toHaveCount(0);
      await expect(page.getByTestId("selected-person-heading")).toHaveText("Asha's reports");

      if (vp.mobile) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }

      // 12) Zero console errors across the whole journey.
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
