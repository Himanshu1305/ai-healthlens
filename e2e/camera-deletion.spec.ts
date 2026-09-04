import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Camera-Del-E2E-9!x";

/**
 * Phase 6 Playwright: deleting a FAMILY MEMBER's report requires the authority
 * attestation (checkbox + signature); deleting your OWN report does not.
 * Cancelling changes nothing.
 */
test.describe("camera: deletion attestation", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let memberId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `camera-del-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    const { data: mem } = await admin
      .from("family_members")
      .insert({ owner_id: uid, label: "Dad", year_of_birth: 1965, sex: "male" })
      .select("id")
      .single();
    memberId = mem!.id;
    // One report for the family member, one for the account holder.
    await admin.from("reports").insert([
      { owner_id: uid, member_id: mem!.id, report_type: "blood", status: "complete", lab_name: "Member Lab" },
      { owner_id: uid, member_id: null, report_type: "blood", status: "complete", lab_name: "Own Lab" },
    ]);
  });

  test.afterAll(async () => {
    if (uid) {
      await admin.from("reports").delete().eq("owner_id", uid);
      await admin.auth.admin.deleteUser(uid);
    }
  });

  async function signIn(page: Page) {
    await page.goto("/login?next=%2Fdashboard");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  }

  test("a family member's report shows the attestation; own report does not", async ({ page }) => {
    // FIXES5: reports + deletion live on the Dashboard, which is person-filtered —
    // the own report is under the account holder (self), the member's under "Dad".
    await signIn(page);

    // Own report (self view) → NO attestation; delete is immediately available.
    await page.goto("/dashboard");
    const ownCard = page.getByTestId("report-cards").locator("li").filter({ hasText: "Own Lab" });
    await expect(ownCard).toHaveCount(1);
    await ownCard.getByTestId("delete-report-start").click();
    await expect(ownCard.getByTestId("delete-attestation")).toHaveCount(0);
    await expect(ownCard.getByTestId("delete-report-confirm-button")).toBeEnabled();

    // Member report (Dad's view) → attestation appears; the delete button is
    // disabled until the checkbox + signature are complete.
    await page.goto(`/dashboard?person=${memberId}`);
    const memberCard = page.getByTestId("report-cards").locator("li").filter({ hasText: "Member Lab" });
    await expect(memberCard).toHaveCount(1);
    await memberCard.getByTestId("delete-report-start").click();
    await expect(memberCard.getByTestId("delete-attestation")).toBeVisible();
    await expect(memberCard.getByTestId("delete-attest-permission")).not.toBeChecked();
    await expect(memberCard.getByTestId("delete-report-confirm-button")).toBeDisabled();
    await memberCard.getByTestId("delete-attest-permission").check();
    await memberCard.getByTestId("delete-attest-signature").fill("Amit Rao");
    await expect(memberCard.getByTestId("delete-report-confirm-button")).toBeEnabled();

    // Cancel changes nothing (the report is still present).
    await memberCard.getByRole("button", { name: /cancel/i }).click();
    await expect(memberCard.getByTestId("delete-attestation")).toHaveCount(0);
    await expect(memberCard).toHaveCount(1);
  });
});
