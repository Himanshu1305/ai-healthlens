/**
 * e2e/account-compare.spec.ts — Phase 5: comparison availability (finding E).
 *
 * One report → the link is absent and an explanation appears. Two reports → the
 * link is present and navigates. With family, comparison scopes to the selected
 * person and never mixes people (the compare page names whose reports).
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Acct-Cmp-Pw-7!m";

async function newUser(admin: SupabaseClient, plan = "unlimited") {
  const email = `acct-cmp-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan, display_name: "Kamlesh" }).eq("id", uid);
  return { uid, email };
}

async function addReport(admin: SupabaseClient, uid: string, date: string, memberId: string | null) {
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: date, lab_name: "MedPlus", member_id: memberId,
  });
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

test.describe("Phase 5 comparison availability", () => {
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

  test("one report explains; two reports offers a working compare link", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

    const u = await newUser(admin);
    uids.push(u.uid);
    await addReport(admin, u.uid, "2026-08-01", null);

    // One report → explanation visible, no compare link.
    await signIn(page, u.email);
    await expect(page.getByTestId("compare-needs-two")).toBeVisible();
    await expect(page.getByTestId("compare-link")).toHaveCount(0);

    // Add a second → the link appears and navigates.
    await addReport(admin, u.uid, "2026-05-01", null);
    await page.reload();
    await expect(page.getByTestId("compare-needs-two")).toHaveCount(0);
    const link = page.getByTestId("compare-link");
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/dashboard\/compare/);
    await expect(page.getByTestId("compare-scroll")).toBeVisible();

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("comparison scopes to the selected person and never mixes people", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

    const u = await newUser(admin);
    uids.push(u.uid);
    const asha = crypto.randomUUID();
    await admin.from("family_members").insert({ id: asha, owner_id: u.uid, label: "Asha" });
    // Holder: 2 reports. Asha: 1 report.
    await addReport(admin, u.uid, "2026-08-01", null);
    await addReport(admin, u.uid, "2026-05-01", null);
    await addReport(admin, u.uid, "2026-07-01", asha);

    await signIn(page, u.email);
    // Holder (default) can compare their two.
    await expect(page.getByTestId("compare-link")).toBeVisible();

    // Switch to Asha (1 report) → explanation, no link (never borrows the
    // holder's reports to reach two).
    await page.getByTestId("person-select").selectOption(asha);
    await expect(page.getByTestId("compare-needs-two")).toBeVisible();
    await expect(page.getByTestId("compare-link")).toHaveCount(0);

    // Visiting Asha's compare URL directly still scopes to her (named), <2.
    await page.goto(`/dashboard/compare?person=${asha}`);
    await expect(page.getByTestId("compare-person")).toContainText("Asha");
    await expect(page.getByText(/at least two/i)).toBeVisible();

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
