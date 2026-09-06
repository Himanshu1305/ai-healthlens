/**
 * e2e/regressions-dashboard-journey.spec.ts — REGRESSIONS findings D, E, G as the
 * connected walk the founder took, both viewports. Gated on Supabase service creds.
 *
 * D: the report list is visible on the Dashboard with the right count.
 * E: the card with a stored name shows it; the one without shows nothing (never "null").
 * G: /pricing shows the price checkout would charge, and the "Founding rate" tag
 *    agrees with the price.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { encryptName } from "../lib/profile/name";
import { planAmountsForDisplay } from "../lib/payments/plans";
import { formatMinor } from "../lib/pricing";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE; // CONTENT_NIGHT Task 8: a live/seeded/authed env (founder's live pass sets E2E_LIVE=1)
const PASSWORD = "Regr-Dash-Pw-1!z";

async function login(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PASSWORD);
  await f.getByRole("button", { name: /sign in/i }).click();
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`regressions dashboard journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session (redirects to /login locally)");
    let admin: SupabaseClient;
    const cleanup: Array<() => Promise<void>> = [];
    test.beforeAll(() => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => { for (const fn of cleanup) await fn().catch(() => {}); });

    test("report list (D), patient name (E) and pricing (G) as one walk", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // A confirmed, consented user with TWO complete reports: one named, one not.
      const email = `regr-dash-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      if (error) throw error;
      const uid = created.user!.id;
      cleanup.push(async () => { await admin.auth.admin.deleteUser(uid); });
      // Satisfy the consent gate so the dashboard is reachable.
      const { data: cv } = await admin.from("consent_versions").select("id,purpose");
      const analysis = (cv ?? []).find((r) => (r as { purpose: string }).purpose === "analysis") as { id: string } | undefined;
      if (analysis) await admin.from("user_consents").insert({ user_id: uid, consent_version_id: analysis.id, granted: true });

      const mk = (over: Record<string, unknown>) => ({
        owner_id: uid, member_id: null, status: "complete", report_date: "2026-08-01",
        lab_name: "MedPlus", panel_summary: [], ...over,
      });
      const { data: ins } = await admin.from("reports").insert([
        mk({ patient_name: encryptName("Himanshu Dixit"), report_date: "2026-08-01" }),
        mk({ patient_name: null, report_date: "2026-07-01" }),
      ]).select("id");
      cleanup.push(async () => { await admin.from("reports").delete().eq("owner_id", uid); });
      void ins;

      // D: the Dashboard lists BOTH reports.
      await login(page, email);
      await page.getByTestId("nav-dashboard").first().click().catch(async () => {
        await page.goto("/dashboard");
      });
      await expect(page).toHaveURL(/\/dashboard/);
      const cards = page.getByTestId("report-cards").locator("> li");
      await expect(cards).toHaveCount(2);

      // Each card shows a LABELLED date; the named card shows the name; neither says "null".
      const listText = (await page.getByTestId("report-cards").innerText());
      for (const card of await cards.all()) {
        const txt = await card.innerText();
        expect(txt).toMatch(/Tested|Uploaded/);
      }
      expect(listText).toContain("Himanshu Dixit"); // E: stored name shown
      expect(listText).not.toMatch(/\bnull\b/i);     // E: null renders nothing, never "null"

      // D: the list is NOT on Profile.
      await page.goto("/profile");
      await expect(page.getByTestId("report-cards")).toHaveCount(0);

      // G: /pricing shows the price checkout would charge, and the tag agrees.
      await page.goto("/pricing");
      const expected = planAmountsForDisplay();
      const inr = page.getByTestId("amount-INR").first();
      const usd = page.getByTestId("amount-USD").first();
      // Whichever currency is visible must equal amountFor for today.
      const visibleInr = await inr.isVisible();
      const shown = visibleInr ? await inr.innerText() : await usd.innerText();
      const cur = visibleInr ? "INR" : "USD";
      expect(shown.replace(/\s/g, "")).toContain(formatMinor(cur, expected.amounts[cur].monthly).replace(/\s/g, ""));
      // The "Founding rate" tag is present iff we are in the founding window.
      await expect(page.getByTestId("founding-tag")).toHaveCount(expected.founding ? 1 : 0);

      // Reload the Dashboard → still correct.
      await page.goto("/dashboard");
      await page.reload();
      await expect(page.getByTestId("report-cards").locator("> li")).toHaveCount(2);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
