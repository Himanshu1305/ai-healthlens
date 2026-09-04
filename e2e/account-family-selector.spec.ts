/**
 * e2e/account-family-selector.spec.ts — Phase 4: the family person selector.
 *
 * With family members: a dropdown selects a person, the list filters, and the
 * selected name is visible on screen (heading, outside the dropdown — S4). The
 * selection lives in the URL so a reload holds it. With no family: the selector
 * is absent. Zero console errors, no horizontal scroll at 390px.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Acct-Fam-Pw-5!k";

async function seedWithFamily(admin: SupabaseClient) {
  const email = `acct-fam-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan: "unlimited", display_name: "Kamlesh" }).eq("id", uid);
  // Two family members.
  const asha = crypto.randomUUID();
  const ravi = crypto.randomUUID();
  await admin.from("family_members").insert([
    { id: asha, owner_id: uid, label: "Asha" },
    { id: ravi, owner_id: uid, label: "Ravi" },
  ]);
  // Reports: 2 for the holder, 1 for Asha, 0 for Ravi.
  const reportIds: string[] = [];
  const rows = [
    { member_id: null, date: "2026-08-01" },
    { member_id: null, date: "2026-05-01" },
    { member_id: asha, date: "2026-07-01" },
  ];
  for (const r of rows) {
    const rid = crypto.randomUUID();
    reportIds.push(rid);
    await admin.from("reports").insert({
      id: rid, owner_id: uid, report_type: "blood", status: "complete",
      report_date: r.date, lab_name: "MedPlus", member_id: r.member_id,
    });
  }
  return { uid, email, asha, ravi };
}

async function seedNoFamily(admin: SupabaseClient) {
  const email = `acct-nofam-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-06-01", lab_name: "MedPlus",
  });
  return { uid, email };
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
  test.describe(`Phase 4 family selector — ${vp.name}`, () => {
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

    test("selecting a person filters the list and shows their name; reload holds", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const ctx = await seedWithFamily(admin);
      uids.push(ctx.uid);
      await signIn(page, ctx.email);

      // Default: the account holder's own reports (2), selector present.
      await expect(page.getByTestId("person-selector")).toBeVisible();
      await expect(page.getByTestId("selected-person-heading")).toHaveText("Your reports");
      await expect(page.getByTestId("report-card")).toHaveCount(2);

      // Select Asha → list filters to 1, and her name is visible on screen.
      await page.getByTestId("person-select").selectOption(ctx.asha);
      await expect(page).toHaveURL(new RegExp(`person=${ctx.asha}`));
      await expect(page.getByTestId("selected-person-heading")).toHaveText("Asha's reports");
      await expect(page.getByTestId("report-card")).toHaveCount(1);
      await expect(page.getByTestId("card-patient-name").first()).toContainText("Asha");

      // Reload — the selection is in the URL, so it holds.
      await page.reload();
      await expect(page.getByTestId("selected-person-heading")).toHaveText("Asha's reports");
      await expect(page.getByTestId("report-card")).toHaveCount(1);

      // Select Ravi (no reports) → a person-named empty state, name still shown.
      await page.getByTestId("person-select").selectOption(ctx.ravi);
      await expect(page.getByTestId("person-empty")).toBeVisible();
      await expect(page.getByTestId("person-empty")).toContainText("Ravi");
      await expect(page.getByTestId("selected-person-heading")).toHaveText("Ravi's reports");

      if (vp.width === 390) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test("with no family, the selector is absent", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const ctx = await seedNoFamily(admin);
      uids.push(ctx.uid);
      await signIn(page, ctx.email);

      await expect(page.getByTestId("report-card")).toHaveCount(1);
      await expect(page.getByTestId("person-selector")).toHaveCount(0);
      await expect(page.getByTestId("selected-person-heading")).toHaveCount(0);
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
