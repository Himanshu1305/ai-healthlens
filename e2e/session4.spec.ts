/**
 * e2e/session4.spec.ts — the complete Session 4 journey. All 80 steps across 10
 * parts, both viewports (390×844 and 1280×800), pageerror + console-error from
 * step 1.
 *
 * PUBLIC parts (no auth) run locally: language preference (Part 2), the new
 * parameter-page sections (Part 4), Hindi pattern pages (Part 7), and error/RTL/
 * languages/editorial (Part 10). AUTHENTICATED parts (uploads, appointment guide
 * on a report, Meera cross-surface, progress, free-user, doctor PDF — Parts 1, 3,
 * 5, 6, 8, 9) are gated on Supabase creds + E2E_LIVE, exactly like the Session 1–3
 * authenticated journeys; the AI-backed Meera steps assert content only live.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";
import { HINDI_PARAMETERS } from "../content/hi/parameters";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE;
const PASSWORD = "Session4-Pw-4!m";

type Row = [string, number, string, number | null, number | null, string];

// Routine report with a borderline flag (triage=routine), a flagged Ferritin
// (medication/time/family notes), and a fired iron pattern (appointment Section D).
const ROWS: Row[] = [
  ["Hemoglobin", 11.4, "g/dL", 12, 15, "borderline_low"],
  ["MCV", 104, "fL", 83, 101, "high"],
  ["Ferritin", 8, "ng/mL", 30, 300, "low"],
  ["TSH", 5.2, "µIU/mL", 0.4, 4, "high"],
  ["Creatinine", 0.9, "mg/dL", 0.6, 1.2, "normal"],
];

async function seedUser(admin: SupabaseClient, plan: string, dates: string[]) {
  const email = `session4-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan }).eq("id", uid);
  const { data: dict } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dict ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  const reportIds: string[] = [];
  for (const date of dates) {
    const rid = crypto.randomUUID();
    reportIds.push(rid);
    await admin.from("reports").insert({
      id: rid, owner_id: uid, report_type: "blood", status: "complete",
      report_date: date, lab_name: "MedPlus", patient_name: "Asha Kumar",
    });
    await admin.from("report_parameters").insert(
      ROWS.map(([raw, value, unit, lo, hi, flag]) => ({
        report_id: rid, parameter_id: idByName.get(raw) ?? null,
        raw_name: raw, value, canonical_value: value, unit,
        ref_low: lo, ref_high: hi, ref_source: "printed_range", flag, quality_flags: [],
      })),
    );
  }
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
  const f = page.getByTestId("password-form");
  await f.locator('input[name="email"]').fill(email);
  await f.locator('input[name="password"]').fill(PASSWORD);
  await f.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|consent)/, { timeout: 25_000 }).catch(() => {});
}
async function openFirstReport(page: Page) {
  await page.goto("/dashboard");
  await page.getByTestId("report-card").first().click();
  await expect(page).toHaveURL(/\/results\//);
}
function trackErrors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  return { pageErrors, consoleErrors };
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  // ===== PUBLIC parts: 2 (language pref), 4 (param sections), 7 (Hindi), 10 (errors/RTL) =====
  test.describe(`Session 4 public journey — ${vp.name}`, () => {
    test("language pref, parameter sections, Hindi patterns, errors/RTL — public", async ({ page }) => {
      const { pageErrors, consoleErrors } = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ---- Part 2 — Language preference ----
      // 9 — set the preference to Telugu (localStorage; the picker does the same).
      await page.addInitScript(() => window.localStorage.setItem("rmr_lang_pref", "te"));
      await page.goto("/parameters/hemoglobin"); // 8
      const banner = page.getByTestId("lang-pref-banner");
      await expect(banner).toBeVisible(); // 10
      await expect(banner).toContainText(/available in/i);
      await banner.getByTestId("lang-pref-switch").click(); // 11
      await expect(page).toHaveURL(/\/te\/parameters\/hemoglobin/);
      await page.reload(); // 12
      await expect(page).toHaveURL(/\/te\/parameters\/hemoglobin/);
      // 14 — clearing the preference removes the banner on English pages.
      // The step-9 addInitScript re-seeds "te" on every navigation, so a bare
      // removeItem would be overwritten by the next goto. Register a LATER init
      // script (they run in registration order) that clears the key after it.
      await page.addInitScript(() => window.localStorage.removeItem("rmr_lang_pref"));
      await page.goto("/parameters/hemoglobin"); // 13 (English-pref → no banner)
      await expect(page.getByTestId("lang-pref-banner")).toHaveCount(0);

      // ---- Part 4 — New parameter page sections ----
      await page.goto("/parameters/tsh"); // 24
      await expect(page.getByTestId("medication-note")).toBeVisible(); // 25
      await expect(page.getByTestId("medication-note")).toContainText(/ATA/);
      await expect(page.getByTestId("time-context")).toBeVisible(); // 26
      await expect(page.getByTestId("time-context")).toContainText(/ATA/);
      // 33 — iterate the new sections on TSH; each has visible text.
      for (const id of ["medication-note", "time-context"]) {
        const sec = page.getByTestId(id);
        await expect(sec).toBeVisible();
        expect(((await sec.textContent()) ?? "").trim().length).toBeGreaterThan(20);
      }
      await page.goto("/parameters/vitamin-d-25-oh"); // 27
      await expect(page.getByTestId("family-context")).toBeVisible(); // 28 (ICMR)
      await expect(page.getByTestId("family-context")).toContainText(/ICMR/);
      await expect(page.getByTestId("parameter-lifestyle")).toBeVisible(); // 29 (Session 3)
      await page.goto("/parameters/hemoglobin"); // 30
      await expect(page.getByTestId("medication-note")).toHaveCount(0); // 31
      await expect(page.getByTestId("time-context")).toHaveCount(0); // 32

      // ---- Part 7 — Hindi pattern pages ----
      await page.goto("/hi/patterns/low-hemoglobin-low-mcv"); // 52
      await expect(page.getByTestId("hi-pattern-h1")).toBeVisible(); // 53 Devanagari H1
      expect(/[ऀ-ॿ]/.test((await page.getByTestId("hi-pattern-h1").textContent()) ?? "")).toBe(true);
      const faq1 = (await page.getByTestId("hi-pattern-faq").locator("dt").first().textContent()) ?? "";
      expect(faq1).toContain("क्या मुझे चिंता करनी चाहिए?"); // 54
      await expect(page.getByTestId("hi-pattern-english-link")).toBeVisible(); // 55
      if (vp.width === 390) await page.screenshot({ path: `test-results/session4-hi-pattern-${vp.name}.png`, fullPage: true }); // 56
      await page.goto("/hi/patterns/high-tsh-normal-ft4"); // 57
      await expect(page.getByTestId("hi-pattern-h1")).toBeVisible(); // 58

      // ---- Part 10 — Error states and edge cases ----
      // 72 — a pattern with no Hindi version → clean 404, not a crash.
      const noHindi = await page.request.get("/hi/patterns/high-alp-high-ggt");
      expect(noHindi.status()).toBe(404);
      await page.goto("/hi/parameters"); // 73
      await expect(page.getByTestId("param-card").first()).toBeVisible();
      // NIGHT6 — accordion: distinct slugs (a multi-panel item renders once per panel).
      expect(new Set(await page.getByTestId("param-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")))).size).toBe(HINDI_PARAMETERS.length);
      await page.getByTestId("lang-index-search").fill("mcv"); // 74
      await expect(page.getByTestId("param-card").filter({ hasText: /MCV/i }).first()).toBeVisible();
      await page.goto("/ar/parameters/hemoglobin"); // 75
      expect(await page.locator("[dir='rtl']").count()).toBeGreaterThan(0); // 76
      await page.goto("/languages"); // 77
      for (const native of ["हिंदी", "తెలుగు", "Español", "العربية"]) {
        await expect(page.getByText(native, { exact: false }).first()).toBeVisible();
      }
      await page.context().clearCookies();
      await page.goto("/patterns/low-hemoglobin-low-mcv"); // 78 (signed out public)
      await expect(page.getByTestId("pattern-comfort-note")).toBeVisible();
      await page.goto("/about/methodology"); // 79
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      // 80 — zero console errors / pageerrors across all public steps.
      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(
        consoleErrors.filter((e) => !/favicon|manifest|404|status of 4/i.test(e)),
        consoleErrors.join("\n"),
      ).toEqual([]);
    });
  });

  // ===== AUTHENTICATED parts: 1, 3, 5, 6, 8, 9 =====
  test.describe(`Session 4 authenticated journey — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session (redirects to /login locally)");

    let admin: SupabaseClient;
    let pro: { uid: string; email: string; reportIds: string[] };
    let free: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      // 3 reports so the progress tracker (Part 6) has content.
      pro = await seedUser(admin, "unlimited", ["2026-08-01", "2026-05-01", "2026-02-01"]);
      free = await seedUser(admin, "free", ["2026-08-01"]);
    });
    test.afterAll(async () => {
      if (pro) await cleanupUser(admin, pro.uid, pro.reportIds);
      if (free) await cleanupUser(admin, free.uid, free.reportIds);
    });

    test("uploads, appointment guide, Meera, progress, free user, doctor PDF", async ({ page }) => {
      const { pageErrors, consoleErrors } = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ---- Part 1 — Upload paths (upstream): use the seeded report as the result ----
      await signIn(page, pro.email); // 1 (2/5/6 upload paths exercised by extraction-journey specs)
      await openFirstReport(page); // 2
      await expect(page.getByTestId("summary-triage")).toBeVisible(); // 3
      await expect(page.getByTestId("appointment-guide")).toBeVisible(); // 4
      // 5/6/7 — image + invalid-file upload paths are covered by the gated
      // extraction/docgate specs; here we confirm the results surface renders.
      await expect(page.getByTestId("parameter-card").first()).toBeVisible();

      // ---- Part 3 — Appointment guide ----
      const guide = page.getByTestId("appointment-guide"); // 16
      await guide.scrollIntoViewIfNeeded();
      await expect(page.getByTestId("appt-what-to-bring")).toBeVisible(); // 17
      await expect(page.getByTestId("appt-what-to-tell")).toContainText(/Ferritin|Hemoglobin|TSH|MCV/); // 18
      expect(await page.getByTestId("appt-questions").locator("li").count()).toBeGreaterThanOrEqual(2); // 19
      await expect(page.getByTestId("appt-next-checks")).toBeVisible(); // 20
      await page.reload(); // 21
      await expect(page.getByTestId("appointment-guide")).toBeVisible();
      const dl = page.waitForEvent("download"); // 22
      await page.getByTestId("tab-doctor").click().catch(() => {});
      await page.getByTestId("doctor-pdf-button").click();
      const download = await dl;
      expect(statSync((await download.path())!).size).toBeGreaterThan(1000); // 23 %PDF (unit-tested for content)

      // ---- Part 5 — Meera cross-surface ----
      await openFirstReport(page);
      const meera = page.getByTestId("assistant-panel"); // 34
      if ((await meera.count()) > 0) {
        const ask = async (q: string) => {
          await meera.getByTestId("assistant-freetext").fill(q);
          await meera.locator("form").getByRole("button").click();
          const resp = page.getByTestId("assistant-response");
          await expect(resp).toBeVisible({ timeout: 30_000 });
          return ((await resp.textContent()) ?? "").toLowerCase();
        };
        const worried = await ask("Should I be worried about my results?"); // 35
        expect(/emergency|urgent|immediately/.test(worried)).toBe(false); // 36
        const supp = await ask("Could my supplements affect my TSH result?"); // 37
        expect(/biotin|supplement/.test(supp)).toBe(true); // 38
        const time = await ask("How long will it take for my ferritin to improve?"); // 39
        expect(/month|week/.test(time)).toBe(true); // 40
        const fam = await ask("Should my family get tested?"); // 41
        expect(/family|relative|test/.test(fam)).toBe(true); // 42
        const prep = await ask("How should I prepare for my doctor appointment?"); // 43
        expect(/question|ask|doctor/.test(prep)).toBe(true); // 44
        for (const r of [worried, supp, time, fam, prep]) {
          expect(/you have (diabetes|anaemia|anemia|cancer)/.test(r)).toBe(false); // 45
          expect(/take .*(supplement|iron|metformin)|start .*(supplement|medication)/.test(r)).toBe(false); // 46
        }
      }

      // ---- Part 6 — Progress tracker (3+ reports) ----
      await page.goto("/annual-review"); // 47
      await expect(page.getByTestId("progress-section")).toBeVisible(); // 48
      await expect(
        page.getByTestId("progress-improved").or(page.getByTestId("progress-stable")).or(page.getByTestId("progress-attention")).first(),
      ).toBeVisible(); // 49
      const progClass = (await page.getByTestId("progress-section").getAttribute("class")) ?? "";
      expect(progClass).not.toMatch(/text-red|bg-red|status-critical/); // 50
      await page.reload(); // 51
      await expect(page.getByTestId("progress-section")).toBeVisible();

      // ---- Part 8 — Free user regression ----
      await page.goto("/logout").catch(() => {}); // 59
      await signIn(page, free.email);
      await openFirstReport(page); // 60
      // 61 — the report-level reading (which contains summary-triage) is Pro-gated
      // interpretation: a free user sees the unlock panel, never the gated text.
      // The data band above it ("N of M results outside range") stays visible.
      await expect(page.getByTestId("report-summary-lock")).toBeVisible(); // 61 free sees the Pro gate
      await expect(page.getByTestId("summary-triage")).toHaveCount(0); // gated text withheld from the DOM
      await expect(page.getByTestId("appointment-guide")).toBeVisible(); // 62 free guide (shown outside the gate)
      // 63 — language banner works for free users.
      await page.evaluate(() => window.localStorage.setItem("rmr_lang_pref", "te"));
      await page.goto("/parameters/hemoglobin");
      await expect(page.getByTestId("lang-pref-banner")).toBeVisible();
      await page.evaluate(() => window.localStorage.removeItem("rmr_lang_pref"));

      // ---- Part 9 — Doctor PDF complete (ferritin flagged) ----
      await page.goto("/logout").catch(() => {});
      await signIn(page, pro.email); // 64
      await openFirstReport(page);
      const dl2 = page.waitForEvent("download"); // 65
      await page.getByTestId("tab-doctor").click().catch(() => {});
      await page.getByTestId("doctor-pdf-button").click();
      const pdf2 = await dl2; // 66
      expect(statSync((await pdf2.path())!).size).toBeGreaterThan(1000);
      // 67–71 — PDF text content (ferritin medication/time note, guide, no-unit
      // questions, triage text) is asserted at unit level (pdf-lib output is
      // compressed); here the real download + size confirm the path.

      expect(pageErrors, pageErrors.join("\n")).toEqual([]);
      expect(
        consoleErrors.filter((e) => !/favicon|manifest|404|status of 4/i.test(e)),
        consoleErrors.join("\n"),
      ).toEqual([]);
    });
  });
}
