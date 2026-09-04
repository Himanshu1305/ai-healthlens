/**
 * e2e/fixes4-annual-review.spec.ts — finding O: the annual review says WHAT
 * changed and WHAT it relates to, grouped, with movement shown against the range
 * (ValueLine), and no verdict on the reader. A single-report user sees the honest
 * state. Both viewports, no horizontal scroll at 390px, zero console errors.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Fixes4-Annual-Pw-9!v";

async function paramId(admin: SupabaseClient, name: string): Promise<string | null> {
  const { data } = await admin.from("parameters").select("id").eq("display_name", name);
  return data?.[0]?.id ?? null;
}

async function makeUser(admin: SupabaseClient) {
  const email = `fixes4-annual-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  return { uid: data.user!.id, email };
}

async function addReport(
  admin: SupabaseClient,
  uid: string,
  createdAt: string,
  rows: Array<{ pid: string | null; raw: string; value: number; lo: number; hi: number; unit: string }>,
) {
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: createdAt.slice(0, 10), lab_name: "MedPlus", created_at: createdAt,
  });
  for (const r of rows) {
    const flag = r.value < r.lo ? "low" : r.value > r.hi ? "high" : "normal";
    await admin.from("report_parameters").insert({
      report_id: rid, parameter_id: r.pid, raw_name: r.raw,
      value: r.value, canonical_value: r.value, unit: r.unit,
      ref_low: r.lo, ref_high: r.hi, ref_source: "printed_range", flag, quality_flags: [],
    });
  }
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
  test.describe(`Phase 9 annual review — ${vp.name}`, () => {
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

    test("grouped movement with a cited relation renders; no verdict", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const b12 = await paramId(admin, "Vitamin B12");
      const mcv = await paramId(admin, "MCV");
      const u = await makeUser(admin);
      uids.push(u.uid);
      // Two reports; B12 + MCV are a cited combination — they move over the year.
      await addReport(admin, u.uid, "2026-06-01T00:00:00Z", [
        { pid: b12, raw: "Vitamin B12", value: 150, lo: 200, hi: 900, unit: "pg/mL" },
        { pid: mcv, raw: "MCV", value: 102, lo: 80, hi: 100, unit: "fL" },
      ]);
      await addReport(admin, u.uid, "2026-08-01T00:00:00Z", [
        { pid: b12, raw: "Vitamin B12", value: 260, lo: 200, hi: 900, unit: "pg/mL" },
        { pid: mcv, raw: "MCV", value: 95, lo: 80, hi: 100, unit: "fL" },
      ]);

      await signIn(page, u.email);
      await expect(page).toHaveURL(/\/annual-review/);
      await expect(page.getByTestId("annual-review")).toBeVisible();
      await expect(page.getByTestId("annual-changed")).toBeVisible();

      if (b12 && mcv) {
        // A grouped, cited relation — names the markers + carries a citation.
        const relation = page.getByTestId("annual-relation").first();
        await expect(relation).toBeVisible();
        await expect(relation).toContainText("Vitamin B12");
        await expect(relation).toContainText(/read together/);
        await expect(relation).toContainText(/\[.+\]/);
        // Movement shown against the range (ValueLine).
        await expect(page.getByTestId("value-line").first()).toBeVisible();
      }

      // No verdict about the reader anywhere.
      const body = await page.locator("body").innerText();
      expect(body).not.toMatch(/your health has improved|you are healthier|your heart health/i);

      if (vp.width === 390) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test("a single-report user sees the honest state", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const b12 = await paramId(admin, "Vitamin B12");
      const u = await makeUser(admin);
      uids.push(u.uid);
      await addReport(admin, u.uid, "2026-08-01T00:00:00Z", [
        { pid: b12, raw: "Vitamin B12", value: 260, lo: 200, hi: 900, unit: "pg/mL" },
      ]);

      await signIn(page, u.email);
      await expect(page.getByTestId("annual-single-report")).toBeVisible();
      await expect(page.getByTestId("annual-changed")).toHaveCount(0);
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
