/**
 * e2e/account-annual-review.spec.ts — Phase 7: an improved but truthful year in
 * review. Several reports → the change-over-time section renders (values only).
 * A single report → an HONEST state, not a fabricated trend. No new claim or
 * score. Zero console errors; no horizontal scroll at 390px.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Acct-Annual-Pw-9!t";

async function hemoglobinId(admin: SupabaseClient): Promise<string | null> {
  const { data } = await admin.from("parameters").select("id, display_name").eq("display_name", "Hemoglobin");
  return data?.[0]?.id ?? null;
}

async function makeUser(admin: SupabaseClient) {
  const email = `acct-annual-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  return { uid: data.user!.id, email };
}

async function addHbReport(admin: SupabaseClient, uid: string, paramId: string | null, value: number) {
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-06-01", lab_name: "MedPlus",
  });
  await admin.from("report_parameters").insert({
    report_id: rid, parameter_id: paramId, raw_name: "Hemoglobin",
    value, canonical_value: value, unit: "g/dL",
    ref_low: 12, ref_high: 15, ref_source: "printed_range", flag: value < 12 ? "low" : "normal", quality_flags: [],
  });
  return rid;
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fannual-review");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`Phase 7 annual review — ${vp.name}`, () => {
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

    test("several reports show change over time; presentation is improved", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const paramId = await hemoglobinId(admin);
      const u = await makeUser(admin);
      uids.push(u.uid);
      await addHbReport(admin, u.uid, paramId, 11.0);
      await addHbReport(admin, u.uid, paramId, 13.0);

      await signIn(page, u.email);
      await expect(page).toHaveURL(/\/annual-review/);
      await expect(page.getByTestId("annual-review")).toBeVisible();
      await expect(page.getByTestId("annual-stats")).toBeVisible();
      // Change-over-time section renders (values only) when the dictionary resolved.
      if (paramId) {
        await expect(page.getByTestId("annual-changed")).toBeVisible();
        await expect(page.getByTestId("annual-changed-item").first()).toContainText("Hemoglobin");
      }
      // No fabricated single-report notice when there are two reports.
      await expect(page.getByTestId("annual-single-report")).toHaveCount(0);

      if (vp.width === 390) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test("a single report degrades honestly (no fabricated trend)", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const paramId = await hemoglobinId(admin);
      const u = await makeUser(admin);
      uids.push(u.uid);
      await addHbReport(admin, u.uid, paramId, 12.5);

      await signIn(page, u.email);
      await expect(page.getByTestId("annual-single-report")).toBeVisible();
      await expect(page.getByTestId("annual-changed")).toHaveCount(0);
      await expect(page.getByTestId("annual-single-report")).toContainText(/no trends|at least two/i);
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
