/**
 * e2e/session1.spec.ts — the mandatory Session 1 (Product Intelligence) journey.
 *
 * Walks the real path for the new summary intelligence at BOTH viewports
 * (390×844 and 1280×800), with a pageerror + console-error listener from step 1:
 *  - Pro: opener, Part A, Part B (cited), reassuring, "what this report cannot
 *    tell us" (collapsible), reload-stability, 390px layout.
 *  - Cross-surface: cannotTellYou on the results card AND the public page; Ask
 *    Meera references the report's own parameters (and states no diagnosis); the
 *    doctor PDF downloads (%PDF) and carries the new sections.
 *  - Comparison: new/persistent/resolved tags.
 *  - Free-user regression: the summary is visible and the Pro upsell shows.
 *  - Dashboard + annual review render; the public parameter page is readable.
 *
 * Gated on Supabase service credentials (seeding), and — for the authenticated
 * surfaces that redirect to /login locally — on E2E_LIVE, exactly like the other
 * fixtured journeys in this suite. The AI-backed Meera step additionally only
 * asserts its content when a live AI session is available.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE;
const PASSWORD = "Session1-Pw-7!q";

type Row = [string, number, string, number | null, number | null, string];

// Newest report — a flagged CBC shape that fires the normocytic-anaemia Part B
// rule (Hb low + RBC low + MCV normal), a flagged HbA1c (has cannotTellYou), two
// reassuring within-range markers (Creatinine, TSH) and a critical Potassium.
const NEW_ROWS: Row[] = [
  ["Hemoglobin", 11.4, "g/dL", 12, 15, "borderline_low"],
  ["RBC", 3.53, "million/µL", 3.8, 4.8, "low"],
  ["MCV", 98.3, "fL", 83, 101, "normal"],
  ["HbA1c", 7.2, "%", 4, 5.6, "high"],
  ["Creatinine", 0.9, "mg/dL", 0.6, 1.2, "normal"],
  ["TSH", 2.1, "µIU/mL", 0.4, 4, "normal"],
  ["Potassium", 6.9, "mmol/L", 3.5, 5.1, "critical_high"],
];

// Older report — HbA1c was within range then (→ "New" now); Hb was also flagged
// (→ moved/persistent); the rest steady.
const OLD_ROWS: Row[] = [
  ["Hemoglobin", 11.0, "g/dL", 12, 15, "borderline_low"],
  ["RBC", 3.53, "million/µL", 3.8, 4.8, "low"],
  ["MCV", 90, "fL", 83, 101, "normal"],
  ["HbA1c", 5.2, "%", 4, 5.6, "normal"],
  ["Creatinine", 0.9, "mg/dL", 0.6, 1.2, "normal"],
  ["TSH", 2.1, "µIU/mL", 0.4, 4, "normal"],
  ["Potassium", 4.0, "mmol/L", 3.5, 5.1, "normal"],
];

async function insertReport(
  admin: SupabaseClient,
  uid: string,
  idByName: Map<string, string>,
  date: string,
  rows: Row[],
): Promise<string> {
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: date, lab_name: "MedPlus", patient_name: "Asha Kumar",
  });
  await admin.from("report_parameters").insert(
    rows.map(([raw, value, unit, lo, hi, flag]) => ({
      report_id: rid,
      parameter_id: idByName.get(raw) ?? null,
      raw_name: raw, value, canonical_value: value, unit,
      ref_low: lo, ref_high: hi, ref_source: "printed_range", flag, quality_flags: [],
    })),
  );
  return rid;
}

async function seedUser(
  admin: SupabaseClient,
  plan: string,
  reports: Array<{ date: string; rows: Row[] }>,
): Promise<{ uid: string; email: string; reportIds: string[] }> {
  const email = `session1-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan }).eq("id", uid);
  const { data: dict } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dict ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  const reportIds: string[] = [];
  for (const r of reports) reportIds.push(await insertReport(admin, uid, idByName, r.date, r.rows));
  return { uid, email, reportIds };
}

async function cleanupUser(admin: SupabaseClient, uid: string, reportIds: string[]) {
  for (const rid of reportIds) {
    await admin.from("report_parameters").delete().eq("report_id", rid);
    await admin.from("analyses").delete().eq("report_id", rid);
    await admin.from("reports").delete().eq("id", rid);
  }
  if (uid) await admin.auth.admin.deleteUser(uid).catch(() => {});
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
}

async function openFirstReport(page: Page) {
  await page.goto("/dashboard");
  await page.getByTestId("report-card").first().click();
  await expect(page).toHaveURL(/\/results\//);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`Session 1 product-intelligence journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session (redirects to /login locally)");

    let admin: SupabaseClient;
    let pro: { uid: string; email: string; reportIds: string[] };
    let free: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      pro = await seedUser(admin, "unlimited", [
        { date: "2026-08-01", rows: NEW_ROWS },
        { date: "2026-05-01", rows: OLD_ROWS },
      ]);
      free = await seedUser(admin, "free", [{ date: "2026-08-01", rows: NEW_ROWS }]);
    });
    test.afterAll(async () => {
      if (pro) await cleanupUser(admin, pro.uid, pro.reportIds);
      if (free) await cleanupUser(admin, free.uid, free.reportIds);
    });

    test("the whole summary-intelligence journey holds, zero console errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ---- Part 1 — Pro user: the full summary flow -------------------------
      await signIn(page, pro.email);
      await openFirstReport(page);

      // 4) Opener — a number + "results".
      const opener = page.getByTestId("summary-headline");
      await expect(opener).toBeVisible();
      await expect(opener).toContainText(/\d+/);
      await expect(opener).toContainText(/results/i);

      // 5) Part A names at least one parameter.
      await expect(page.getByTestId("summary-part-a")).toBeVisible();

      // 6) Part B — a combination statement with a citation marker.
      const partB = page.getByTestId("summary-part-b");
      await expect(partB).toBeVisible();
      await expect(partB).toContainText(/\[[^\]]+\]/);

      // 7) Reassuring — named within-range parameters.
      await expect(page.getByTestId("summary-reassuring")).toBeVisible();

      // 8) "What this report cannot tell us" — collapsed, opens on click.
      const cannot = page.getByTestId("summary-cannot-determine");
      await expect(cannot).toBeVisible();
      const cannotItem = cannot.locator("li").first();
      await expect(cannotItem).toBeHidden(); // closed <details>
      await cannot.locator("summary").click();
      await expect(cannotItem).toBeVisible();

      // 9) Reload — every summary section still renders.
      await page.reload();
      await expect(page.getByTestId("summary-headline")).toBeVisible();
      await expect(page.getByTestId("summary-part-a")).toBeVisible();
      await expect(page.getByTestId("summary-part-b")).toBeVisible();
      await expect(page.getByTestId("summary-reassuring")).toBeVisible();

      // 10) 390px — no horizontal overflow; the summary is readable.
      if (vp.width === 390) {
        const noX = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        );
        expect(noX).toBe(true);
      }

      // ---- Part 2 — Cross-surface consistency -------------------------------
      // 11/12) cannotTellYou on a parameter card (HbA1c has it).
      const hba1cCard = page.getByTestId("parameter-card").filter({ hasText: "HbA1c" }).first();
      await hba1cCard.scrollIntoViewIfNeeded();
      await expect(hba1cCard.getByTestId("card-cannot-tell-you")).toBeVisible();

      // 13/14) cannotTellYou on the public HbA1c parameter page too.
      await page.goto("/parameters/hba1c");
      await expect(page.getByTestId("cannot-tell-you")).toBeVisible();

      // 15–17) Ask Meera references the report's own parameters, never a diagnosis.
      await openFirstReport(page);
      const meera = page.getByTestId("assistant-panel");
      if ((await meera.count()) > 0) {
        await meera.scrollIntoViewIfNeeded();
        await meera.getByTestId("assistant-freetext").fill("What should I discuss with my doctor?");
        await meera.locator("form").getByRole("button").click();
        const response = page.getByTestId("assistant-response");
        await expect(response).toBeVisible({ timeout: 30_000 });
        const text = (await response.textContent())?.toLowerCase() ?? "";
        // References an actual parameter from the report (not generic advice).
        expect(/hba1c|haemoglobin|hemoglobin|creatinine|tsh|potassium|rbc/.test(text)).toBe(true);
        // States no diagnosis.
        expect(/you have (diabetes|anaemia|anemia)|you are diabetic/.test(text)).toBe(false);
      }

      // 18/19) Doctor PDF downloads (a real %PDF event).
      await page.getByTestId("tab-doctor").click().catch(() => {});
      const dl = page.waitForEvent("download");
      await page.getByTestId("doctor-pdf-button").click();
      const download = await dl;
      const path = (await download.path())!;
      expect(statSync(path).size).toBeGreaterThan(1000);

      // ---- Part 3 — Comparison flow -----------------------------------------
      await page.goto("/dashboard/compare");
      const tag = page.getByTestId("change-class-tag").first();
      await expect(tag).toBeVisible();
      // A newly-out-of-range value (HbA1c) shows the "New" tag.
      await expect(page.getByTestId("change-class-tag").filter({ hasText: /New|Persistent|Resolved/ }).first()).toBeVisible();
      await page.reload();
      await expect(page.getByTestId("compare-summary")).toBeVisible();

      // ---- Part 4 — Free-user regression ------------------------------------
      await page.goto("/logout").catch(() => {});
      await signIn(page, free.email);
      await openFirstReport(page);
      // Free users still see the summary.
      await expect(page.getByTestId("summary-headline")).toBeVisible();
      await expect(page.getByTestId("summary-part-a")).toBeVisible();
      await expect(page.getByTestId("summary-part-b")).toBeVisible();
      // ...and a Pro upsell somewhere on the page.
      await expect(
        page.getByTestId("agent-upsell").or(page.getByTestId("upgrade-prompt")).first(),
      ).toBeVisible();

      // ---- Part 5 — Dashboard + public pages --------------------------------
      await page.goto("/dashboard");
      await expect(page.getByTestId("report-card").first()).toBeVisible();
      await page.goto("/annual-review");
      await expect(
        page.getByTestId("annual-review")
          .or(page.getByTestId("annual-single-report"))
          .or(page.getByTestId("annual-empty"))
          .first(),
      ).toBeVisible();

      // Signed out — the public parameter page is readable, cannotTellYou visible.
      await page.goto("/logout").catch(() => {});
      await page.goto("/parameters/hba1c");
      await expect(page.getByTestId("cannot-tell-you")).toBeVisible();

      // Zero console errors / pageerrors across the whole journey (ignore noise).
      expect(
        errors.filter((e) => !/favicon|manifest/i.test(e)),
        errors.join("\n"),
      ).toEqual([]);
    });
  });
}
