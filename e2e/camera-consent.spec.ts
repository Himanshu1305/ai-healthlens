import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Camera-Consent-E2E-9!x";

/**
 * Phase 5 Playwright: the third-party attestation on the upload page. Two
 * checkboxes, NEITHER pre-ticked, a typed signature; the upload button is
 * disabled until the attestation is complete; the minor checkbox appears only
 * for a minor. Tested at 390px (mobile feature) and 1280px.
 */
test.describe("camera: third-party upload consent", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `camera-consent-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("family_members").insert([
      { owner_id: uid, label: "Dad", year_of_birth: 1965, sex: "male" },
      { owner_id: uid, label: "Kiddo", year_of_birth: 2015, sex: "male", minor_consent_confirmed_at: new Date().toISOString() },
    ]);
  });

  test.afterAll(async () => {
    if (uid) {
      await admin.from("reports").delete().eq("owner_id", uid);
      await admin.auth.admin.deleteUser(uid);
    }
  });

  async function signInAndOpenUpload(page: Page) {
    await page.goto("/login?next=%2Fupload");
    const form = page.getByTestId("password-form");
    await form.locator('input[name="email"]').fill(email);
    await form.locator('input[name="password"]').fill(PASSWORD);
    await form.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/upload/);
    await expect(page.getByTestId("upload-form")).toBeVisible();
  }

  async function pickFile(page: Page) {
    await page.getByTestId("file-input").setInputFiles({
      name: "report.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 minimal"),
    });
    await expect(page.getByTestId("file-selected")).toBeVisible();
  }

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`attestation gates the upload at ${vp.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signInAndOpenUpload(page);

      // Selector present; default is "Mine" → no attestation.
      await expect(page.getByTestId("who-selector")).toBeVisible();
      await expect(page.getByTestId("attestation")).toHaveCount(0);

      // Choose the adult family member → attestation appears, nothing pre-ticked.
      await page.getByLabel("Whose report is this?").selectOption({ label: "Dad" });
      await expect(page.getByTestId("attestation")).toBeVisible();
      await expect(page.getByTestId("attest-permission")).not.toBeChecked();
      // The minor checkbox is absent for an adult.
      await expect(page.getByTestId("attest-minor")).toHaveCount(0);

      // With a file but an incomplete attestation, the upload is blocked.
      await pickFile(page);
      await expect(page.getByTestId("upload-submit")).toBeDisabled();

      // Complete it → upload becomes available (do NOT submit — avoids a real run).
      await page.getByTestId("attest-permission").check();
      await page.getByTestId("attest-signature").fill("Amit Rao");
      await expect(page.getByTestId("upload-submit")).toBeEnabled();

      // Touch target: the permission checkbox row is ≥ 44px tall.
      const box = await page.getByTestId("attest-permission").locator("..").boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("the minor checkbox appears only for a minor member", async ({ page }) => {
    await signInAndOpenUpload(page);
    await page.getByLabel("Whose report is this?").selectOption({ label: "Kiddo" });
    await expect(page.getByTestId("attest-minor")).toBeVisible();
    // Switching back to the adult hides it (and resets the ticks).
    await page.getByLabel("Whose report is this?").selectOption({ label: "Dad" });
    await expect(page.getByTestId("attest-minor")).toHaveCount(0);
    // Switching to "Mine" removes the attestation entirely.
    await page.getByLabel("Whose report is this?").selectOption({ label: "Mine" });
    await expect(page.getByTestId("attestation")).toHaveCount(0);
  });
});
