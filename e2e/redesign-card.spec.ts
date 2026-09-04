/**
 * e2e/redesign-card.spec.ts — PHASE 3. The test previous sessions missed: assert
 * the specific one-liner text is VISIBLE (not merely attached) for a named
 * IN-RANGE parameter. MCV is in range and shipped with no explanation on screen;
 * here its `inPlainWords` string must be visible. Both viewports, zero console
 * errors, no horizontal scroll at 390.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { FOUNDER_V3_ANALYSIS } from "../tests/fixtures/resultsfix";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Redesign-Card-Pw-7!v";

// The founder's real report SHAPE (all four have content pages, so every card
// carries a one-liner): RBC low, Hemoglobin borderline-low, Platelet normal, MCV normal.
const ROWS: Array<[raw: string, display: string, value: number, unit: string, lo: number, hi: number, flag: string]> = [
  ["Hemoglobin", "Hemoglobin", 11.4, "gm/dL", 12, 15, "borderline_low"],
  ["RBC COUNT", "RBC", 3.53, "Millions/cumm", 3.8, 4.8, "low"],
  ["Platelet Count", "Platelet Count", 1.51, "Lakhs/cumm", 1.5, 4, "normal"],
  ["MCV", "MCV", 98.3, "fL", 83, 101, "normal"],
];

// Distinctive substrings of the real content one-liners (content/parameters/data.ts).
const ONELINER = {
  Hemoglobin: "carries oxygen from your lungs",
  MCV: "average size of your red blood cells",
  "Platelet Count": "clump together to stop you bleeding",
};

/** Expand any collapsed in-range panel groups so every card is visible (Phase 4).
 * Click the first still-collapsed toggle until none remain (the set shrinks). */
async function expandAllGroups(page: Page) {
  const collapsed = () => page.locator('[data-testid="panel-group-toggle"][aria-expanded="false"]');
  for (let guard = 0; (await collapsed().count()) > 0 && guard < 30; guard++) {
    await collapsed().first().click();
  }
}

test.describe("PHASE 3 — every parameter shows its one-liner, in range or not", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let uid = "";
  let email = "";
  let reportId = "";

  test.beforeAll(async () => {
    admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    email = `redesign-card-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    uid = data.user!.id;
    await seedOnboardingConsent(admin, uid);
    await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);

    reportId = crypto.randomUUID();
    await admin.from("reports").insert({ id: reportId, owner_id: uid, report_type: "blood", status: "complete" });
    const { data: dictParams } = await admin.from("parameters").select("id, display_name");
    const idByName = new Map((dictParams ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
    await admin.from("report_parameters").insert(
      ROWS.map(([raw, display, value, unit, lo, hi, flag]) => ({
        report_id: reportId,
        parameter_id: idByName.get(display) ?? null,
        raw_name: raw,
        value,
        canonical_value: value,
        unit,
        ref_low: lo,
        ref_high: hi,
        ref_source: "printed_range",
        flag,
        quality_flags: [],
      })),
    );
    await admin.from("analyses").insert({
      report_id: reportId,
      output: FOUNDER_V3_ANALYSIS,
      language: "en",
      model: "seed",
      prompt_version: "v3",
    });
  });

  test.afterAll(async () => {
    if (reportId) {
      await admin.from("report_parameters").delete().eq("report_id", reportId);
      await admin.from("analyses").delete().eq("report_id", reportId);
      await admin.from("reports").delete().eq("id", reportId);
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

  function cardFor(page: Page, name: string) {
    return page
      .getByTestId("parameter-card")
      .filter({ has: page.getByRole("heading", { name, exact: true }) })
      .first();
  }

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`${vp.name}: one-liner visible on every card incl. in-range MCV`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page);
      await page.goto(`/results/${reportId}`);
      await expect(page.getByTestId("result-cards")).toBeVisible();
      await expandAllGroups(page);

      // Hemoglobin (flagged) one-liner is visible.
      await expect(cardFor(page, "Hemoglobin").getByTestId("param-oneliner")).toContainText(ONELINER.Hemoglobin);

      // MCV (IN RANGE) one-liner is visible — the exact case that shipped broken.
      const mcv = cardFor(page, "MCV");
      await expect(mcv).toBeVisible();
      expect(await mcv.getAttribute("data-flag")).toBe("normal");
      await expect(mcv.getByTestId("param-oneliner")).toBeVisible();
      await expect(mcv.getByTestId("param-oneliner")).toContainText(ONELINER.MCV);

      // Platelet Count (in range) shows its one-liner AND its AI value-meaning.
      const plt = cardFor(page, "Platelet Count");
      await expect(plt.getByTestId("param-oneliner")).toContainText(ONELINER["Platelet Count"]);
      await expect(plt.getByTestId("ai-explanation")).toContainText("1.51");

      // EVERY parameter card has visible one-liner text (iterate — do not sample).
      const cards = page.getByTestId("parameter-card");
      const n = await cards.count();
      expect(n).toBe(ROWS.length);
      for (let i = 0; i < n; i++) {
        await expect(cards.nth(i).getByTestId("param-oneliner")).toBeVisible();
      }

      if (vp.width === 390) {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
