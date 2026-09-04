/**
 * e2e/fixes2-cancer.spec.ts — FIXES2 Part B Playwright (Phases 10 + 11),
 * visibility-not-presence. Covers the published tumour marker PAGES and a tumour
 * marker rendered WITHIN the redesigned results page.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PUBLISHED = ["psa", "free-psa", "free-to-total-psa-ratio", "ca-125"];

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`FIXES2 tumour marker pages — ${vp.name}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
    });

    for (const slug of PUBLISHED) {
      test(`/parameters/${slug}: leads with what it cannot tell you, banner (no red), benign before serious`, async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

        const resp = await page.goto(`/parameters/${slug}`);
        expect(resp?.status()).toBe(200);
        await expect(page.locator("h1")).toHaveCount(1);

        // C4 banner visible and uses NO red token.
        const banner = page.getByTestId("tumour-marker-banner");
        await expect(banner).toBeVisible();
        await expect(banner).toContainText("Tumour marker results are complex");

        // C1 — the cannot-tell-you block is the first substantive section, above the
        // benign/serious causes.
        const cannot = page.getByTestId("cannot-tell-you");
        await expect(cannot).toBeVisible();
        const benign = page.getByTestId("benign-causes");
        const serious = page.getByTestId("serious-causes");
        await expect(benign).toBeVisible();
        await expect(serious).toBeVisible();
        const cannotBox = await cannot.boundingBox();
        const benignBox = await benign.boundingBox();
        const seriousBox = await serious.boundingBox();
        // cannotTellYou above benign; benign above serious (DOM/visual order).
        expect(cannotBox!.y).toBeLessThan(benignBox!.y);
        expect(benignBox!.y).toBeLessThan(seriousBox!.y);

        // No horizontal scroll at 390px; zero console errors.
        if (vp.width === 390) {
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
          ).toBe(true);
        }
        expect(errors, errors.join("\n")).toEqual([]);
      });
    }

    test("each published marker is reachable by CLICKING from /parameters", async ({ page }) => {
      await page.goto("/parameters");
      const link = page.getByRole("link", { name: /^PSA\b/ }).first();
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL(/\/parameters\/psa/);
      await expect(page.getByTestId("cannot-tell-you")).toBeVisible();
    });
  });
}

// The banner never uses a red token (source-level guard, complements the visual).
test("the tumour banner component uses no critical-red token", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync("components/TumourMarkerBanner.tsx", "utf8");
  expect(src).not.toMatch(/status-critical|text-red|bg-red/);
});

test.describe("FIXES2 tumour marker within the results page", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  const reportIds: string[] = [];
  const PASSWORD = "Fixes2-Cancer-Pw-9!v";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `fixes2-cancer-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);
    const rid = crypto.randomUUID();
    reportIds.push(rid);
    await admin.from("reports").insert({
      id: rid, owner_id: uid, report_type: "blood", status: "complete",
      report_date: "2026-08-01", lab_name: "MedPlus", patient_name: "Asha Kumar",
    });
    // An IN-RANGE PSA (the exact case the founder flagged: "normal — what does it mean?")
    // plus an ordinary out-of-range value so triage has an attention row too.
    await admin.from("report_parameters").insert([
      { report_id: rid, raw_name: "PSA", value: 1.2, canonical_value: 1.2, unit: "ng/mL", ref_low: 0, ref_high: 4, ref_source: "printed_range", flag: "normal", quality_flags: [] },
      { report_id: rid, raw_name: "Hemoglobin", value: 10.5, canonical_value: 10.5, unit: "g/dL", ref_low: 12, ref_high: 15, ref_source: "printed_range", flag: "low", quality_flags: [] },
    ]);
  });

  test.afterAll(async () => {
    for (const rid of reportIds) {
      await admin.from("report_parameters").delete().eq("report_id", rid);
      await admin.from("reports").delete().eq("id", rid);
    }
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  async function signIn(page: Page) {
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
    test(`an in-range PSA shows its C1 framing without expanding a collapsed group (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.getByTestId("report-card").first().click();
      await expect(page).toHaveURL(/\/results\//);

      // The markers section is present and NOT collapsed; the C1 framing + banner
      // are visible WITHOUT any interaction (an in-range marker is never hidden).
      const section = page.getByTestId("markers-section");
      await expect(section).toBeVisible();
      await expect(section.getByTestId("card-cannot-tell-you").first()).toBeVisible();
      await expect(section.getByTestId("tumour-marker-banner").first()).toBeVisible();
      await expect(section.getByTestId("param-oneliner").first()).toBeVisible();

      if (vp.width === 390) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
