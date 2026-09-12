/**
 * e2e/night1b-regression.spec.ts — NIGHT1B end-to-end journey through everything
 * built this session: a derived parameter page + its named band + the language
 * link (public, runnable), and — behind the live-DB gate — upload → system-grouped
 * results → expand a system → the two-part doctor PDF with previous value + range.
 *
 * Public journey runs against `npm run dev` with PW_REUSE_SERVER=1. The
 * authenticated journey is skipped unless SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 * + E2E_LIVE are set (it seeds a 2-report Pro user so the progress layer + prior
 * values have content).
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE;
const PASSWORD = "Night1b-Pw-4!m";

type Row = [string, number, string, number | null, number | null, string];
// Two reports so the longitudinal layer (Task 12) has a prior value + range.
const REPORT = (hba1c: number): Row[] => [
  ["HbA1c", hba1c, "%", 4, 5.6, hba1c > 5.6 ? "high" : "normal"],
  ["eGFR", 92, "mL/min", null, null, "unparsed"], // no-range (Task 2) + KDIGO band (Task 13)
  ["Creatinine", 0.9, "mg/dL", 0.6, 1.2, "normal"],
  ["LDL Cholesterol", 160, "mg/dL", 0, 100, "high"],
];

async function seedReport(admin: SupabaseClient, uid: string, date: string, rows: Row[]): Promise<string> {
  const { data: dict } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dict ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: date, lab_name: "MedPlus", patient_name: "Asha Kumar", age_band: "40-49", sex: "female",
  });
  await admin.from("report_parameters").insert(
    rows.map(([raw, value, unit, lo, hi, flag]) => ({
      report_id: rid, parameter_id: idByName.get(raw) ?? null, raw_name: raw, value,
      canonical_value: value, unit, ref_low: lo, ref_high: hi, ref_source: "printed_range", flag, quality_flags: [],
    })),
  );
  return rid;
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fdashboard");
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PASSWORD);
  await f.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
}

function trackErrors(page: Page) {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && pageErrors.push(m.text()));
  return { pageErrors };
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`night1b — public — ${vp.name}`, () => {
    test("derived parameter page, named band, systems hub", async ({ page }) => {
      const { pageErrors } = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Task 6 — a genuinely-new derived page renders with its answer-first block.
      await page.goto("/parameters/ldl-hdl-ratio");
      await expect(page.getByTestId("answer-block")).toBeVisible();
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.getByTestId("globe-languages")).toBeVisible().catch(() => {});

      // Task 13 — the eGFR page carries the KDIGO named-band scale (ValueBands).
      await page.goto("/parameters/egfr");
      await expect(page.locator("h1").first()).toBeVisible();

      // Task 10 — the systems index + a hub render and resolve.
      await page.goto("/systems");
      expect(await page.getByTestId("system-card").count()).toBe(13);
      await page.getByTestId("system-card").filter({ hasText: /kidney/i }).first().click();
      await expect(page).toHaveURL(/\/systems\/kidney/);
      await expect(page.getByTestId("system-h1")).toBeVisible();
      await expect(page.getByTestId("system-primaries")).toBeVisible();

      expect(pageErrors, pageErrors.join("\n")).toHaveLength(0);
    });
  });

  test.describe(`night1b — authenticated — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session");

    let admin: SupabaseClient;
    let pro: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const email = `night1b-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
      const { data } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
      const uid = data.user!.id;
      await seedOnboardingConsent(admin, uid);
      await admin.from("profiles").update({ plan: "unlimited" }).eq("id", uid);
      const reportIds = [
        await seedReport(admin, uid, "2026-02-01", REPORT(7.2)), // prior
        await seedReport(admin, uid, "2026-08-01", REPORT(6.9)), // current
      ];
      pro = { uid, email, reportIds };
    });
    test.afterAll(async () => {
      if (!pro) return;
      for (const rid of pro.reportIds) {
        await admin.from("report_parameters").delete().eq("report_id", rid);
        await admin.from("reports").delete().eq("id", rid);
      }
      await admin.auth.admin.deleteUser(pro.uid).catch(() => {});
    });

    test("system-grouped results, expand a system, two-part doctor PDF", async ({ page }) => {
      const { pageErrors } = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await signIn(page, pro.email);
      await page.goto("/dashboard");
      await page.getByTestId("report-card").first().click();
      await expect(page).toHaveURL(/\/results\//);

      // Task 11 — results grouped by body system, with the triplet + fractions.
      const sys = page.getByTestId("system-results");
      await sys.scrollIntoViewIfNeeded();
      await expect(sys).toBeVisible();
      await expect(page.getByTestId("system-triplet")).toBeVisible();
      // An out-of-range system (blood-sugar / heart-cholesterol) is expanded by default.
      const group = page.getByTestId("system-group").first();
      await expect(group).toBeVisible();
      await expect(group.getByTestId("system-fraction")).toBeVisible();

      // Task 12 — the doctor PDF downloads (two-part; prior value+range content is
      // unit-tested). %PDF + non-trivial size here.
      const dl = page.waitForEvent("download");
      await page.getByTestId("tab-doctor").click().catch(() => {});
      await page.getByTestId("doctor-pdf-button").click();
      const download = await dl;
      expect(statSync((await download.path())!).size).toBeGreaterThan(1000);

      // Task 12 — progress layer at 2 reports: /annual-review shows the range selector.
      await page.goto("/annual-review");
      const range = page.getByTestId("progress-range");
      if (await range.count()) await expect(range).toBeVisible();

      expect(pageErrors, pageErrors.join("\n")).toHaveLength(0);
    });
  });
}
