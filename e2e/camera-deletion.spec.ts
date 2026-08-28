import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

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

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `camera-del-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    const { data: mem } = await admin
      .from("family_members")
      .insert({ owner_id: uid, label: "Dad", year_of_birth: 1965, sex: "male" })
      .select("id")
      .single();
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

  async function signInAndOpenProfile(page: Page) {
    await page.goto("/login?next=%2Fprofile");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/profile/);
    await expect(page.getByTestId("profile-reports")).toBeVisible();
  }

  test("a family member's report shows the attestation; own report does not", async ({ page }) => {
    await signInAndOpenProfile(page);
    const rows = page.getByTestId("profile-report-row");
    await expect(rows).toHaveCount(2);

    // Find the member report row (contains "Member Lab") and the own row.
    const memberRow = rows.filter({ hasText: "Member Lab" });
    const ownRow = rows.filter({ hasText: "Own Lab" });

    // Member report → attestation appears; the delete button is disabled until
    // the checkbox + signature are complete.
    await memberRow.getByTestId("delete-report-start").click();
    await expect(memberRow.getByTestId("delete-attestation")).toBeVisible();
    await expect(memberRow.getByTestId("delete-attest-permission")).not.toBeChecked();
    await expect(memberRow.getByTestId("delete-report-confirm-button")).toBeDisabled();
    await memberRow.getByTestId("delete-attest-permission").check();
    await memberRow.getByTestId("delete-attest-signature").fill("Amit Rao");
    await expect(memberRow.getByTestId("delete-report-confirm-button")).toBeEnabled();

    // Cancel changes nothing (both reports still present).
    await memberRow.getByRole("button", { name: /cancel/i }).click();
    await expect(memberRow.getByTestId("delete-attestation")).toHaveCount(0);
    await expect(rows).toHaveCount(2);

    // Own report → NO attestation; delete is immediately available.
    await ownRow.getByTestId("delete-report-start").click();
    await expect(ownRow.getByTestId("delete-attestation")).toHaveCount(0);
    await expect(ownRow.getByTestId("delete-report-confirm-button")).toBeEnabled();
  });
});
