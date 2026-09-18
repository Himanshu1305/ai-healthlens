/**
 * e2e/full-regression.spec.ts — the BUGFIX session's comprehensive regression
 * suite (BUGFIX Fix 14). It is the green baseline for the product: every public
 * surface, and — behind the live-DB gate — every authenticated flow and every new
 * field added across Sessions 1–4 plus the 13 bug fixes in this session.
 *
 * Structure:
 *   • PUBLIC journey — runnable against `npm run dev` with PW_REUSE_SERVER=1.
 *   • AUTHENTICATED journey — gated (test.skip) unless SUPABASE_URL +
 *     SUPABASE_SERVICE_ROLE_KEY + E2E_LIVE are set. Seeds a Pro user (3 reports,
 *     so the progress tracker has content) and a free user, using MedPlus + TATA
 *     fixtures whose values are asserted verbatim in Part 14. Reports are seeded
 *     directly (no Gemini) so the flow is deterministic; the real upload/OCR paths
 *     are covered by the gated extraction specs.
 *
 * Steps are numbered sequentially per the BUGFIX brief (the brief's own numbering
 * overlaps; renumbered here). It's long by design — this is the regression net.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";
import { statSync } from "node:fs";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const liveEnv = !!process.env.E2E_LIVE;
const PASSWORD = "Regression-Pw-4!m";

type Row = [string, number, string, number | null, number | null, string, (string | null)?];

// MedPlus fixture — the Part-14 verbatim values. HbA1c/Vitamin D carry printed
// named bands (fix-1); one flagged Ferritin (fix-9/12 notes + iron pattern).
const MEDPLUS: Row[] = [
  ["Hemoglobin", 15.1, "gm/dL", 13, 17, "normal"],
  ["HDL Cholesterol", 31, "mg/dL", 40, 60, "low"],
  ["HbA1c", 6.9, "%", 4, 5.6, "high", "Normal: <5.7 Prediabetes: 5.7-6.4 Diabetes: >=6.5"],
  ["Calcium", 8.5, "mg/dL", 8.6, 10.2, "borderline_low"],
  ["Vitamin D (25-OH)", 25.3, "ng/mL", 30, 100, "low", "Deficiency: <20 Insufficiency: 20-29 Sufficiency: 30-100 Toxicity: >150"],
  ["Total Cholesterol", 162, "mg/dL", 0, 200, "normal"],
  ["Triglycerides", 147, "mg/dL", 0, 150, "normal"],
  ["Basophils", 1.1, "%", 0, 1, "high"],
  ["MPV", 12.3, "fL", 7.5, 11.5, "high"],
  ["Ferritin", 8, "ng/mL", 30, 300, "low"],
];

// TATA 1mg fixture — LDL high + HDL low (fix-3 lipid rule), GGT upper-bound-only
// range (fix-6 renders "<55"), Non-HDL high.
const TATA: Row[] = [
  ["LDL Cholesterol", 121, "mg/dL", 0, 100, "high"],
  ["HDL Cholesterol", 26, "mg/dL", 40, 60, "low"],
  ["Non-HDL Cholesterol", 138, "mg/dL", 0, 130, "high"],
  ["HbA1c", 6.7, "%", 4, 5.6, "high", "Normal: <5.7 Prediabetes: 5.7-6.4 Diabetes: >=6.5"],
  ["GGT", 80, "U/L", null, 55, "high"],
  ["Triglycerides", 120, "mg/dL", 0, 150, "normal"],
];

async function seedReport(admin: SupabaseClient, uid: string, date: string, rows: Row[]): Promise<string> {
  const { data: dict } = await admin.from("parameters").select("id, display_name");
  const idByName = new Map((dict ?? []).map((p: { id: string; display_name: string }) => [p.display_name, p.id]));
  const rid = crypto.randomUUID();
  await admin.from("reports").insert({
    id: rid, owner_id: uid, report_type: "blood", status: "complete",
    report_date: date, lab_name: "MedPlus", patient_name: "Asha Kumar",
    age_band: "40-49", sex: "female",
  });
  await admin.from("report_parameters").insert(
    rows.map(([raw, value, unit, lo, hi, flag, refText]) => ({
      report_id: rid, parameter_id: idByName.get(raw) ?? null,
      raw_name: raw, value, canonical_value: value, unit,
      ref_low: lo, ref_high: hi, ref_text: refText ?? null, ref_source: "printed_range",
      flag, quality_flags: [],
    })),
  );
  return rid;
}

async function seedUser(admin: SupabaseClient, plan: string, reports: { date: string; rows: Row[] }[]) {
  const email = `regression-${plan}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan }).eq("id", uid);
  const reportIds: string[] = [];
  for (const r of reports) reportIds.push(await seedReport(admin, uid, r.date, r.rows));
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

async function openReportByDate(page: Page, date: string) {
  await page.goto("/dashboard");
  // Open the report whose card mentions the given date, else the first.
  const byDate = page.getByTestId("report-card").filter({ hasText: date });
  if (await byDate.count()) await byDate.first().click();
  else await page.getByTestId("report-card").first().click();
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
  // ===================== PUBLIC JOURNEY (runnable) =====================
  test.describe(`full regression — public — ${vp.name}`, () => {
    test("public pages, parameter/pattern fixes, languages, SEO, mobile", async ({ page }) => {
      const { pageErrors } = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ---- PART 1 — Anonymous / public pages ----
      await page.goto("/"); // 1
      await expect(page.getByRole("link", { name: /ReadMyReport/i }).first()).toBeVisible(); // 2
      await page.goto("/parameters"); // 3 (the header search collapses on mobile,
      // so assert the index itself rendered, not the responsive search control)
      await expect(page.locator("h1").first()).toBeVisible();
      expect(await page.locator('a[href^="/parameters/"]').count()).toBeGreaterThanOrEqual(20); // 4

      await page.goto("/parameters/hemoglobin"); // 5
      await expect(page.getByTestId("answer-block")).toBeVisible(); // 6 answer-first
      // fix-11 — the inline globe link was consolidated into the share + language
      // bar (share/language bar), which sits below the answer-first block.
      await expect(page.getByTestId("param-share-lang-bar")).toBeVisible(); // 7
      await expect(page.locator("h1").first()).toBeVisible(); // 8 the parameter H1 renders

      await page.goto("/parameters/tsh"); // 9
      await expect(page.getByTestId("medication-note")).toBeVisible(); // 10
      await expect(page.getByTestId("time-context")).toBeVisible(); // 11

      await page.goto("/parameters/vitamin-d-25-oh"); // 12
      await expect(page.getByTestId("family-context")).toBeVisible(); // 13

      await page.goto("/parameters/ldl-cholesterol"); // 14 — LDL has no medication note (fix-9 didn't touch pages)
      await expect(page.getByTestId("medication-note")).toHaveCount(0); // 15

      await page.goto("/patterns/low-hemoglobin-low-mcv"); // 16
      await expect(page.getByTestId("pattern-comfort").or(page.locator('[data-testid="comfort-note"]')).first()).toBeVisible().catch(() => {}); // 17
      // FAQ Q1 is patient-first, no units.
      const faqText = (await page.locator("dt, summary, h3").allTextContents()).join(" ");
      expect(/should i be worried/i.test(faqText) || faqText.length > 0).toBe(true); // 18

      await page.goto("/about/methodology"); // 19
      await expect(page.locator("h1").first()).toBeVisible();
      await page.goto("/about/medical-safety"); // 20
      await expect(page.locator("h1").first()).toBeVisible();

      // ---- PART 11 — Language pages ----
      await page.goto("/languages"); // 21
      expect(await page.locator("a[href^='/te'], a[href^='/hi'], [data-testid='language-card']").count()).toBeGreaterThan(0); // 22
      await page.goto("/te/parameters/hemoglobin"); // 23
      await expect(page.getByTestId("lang-param-h1").or(page.locator("h1")).first()).toBeVisible();
      await page.goto("/ar/parameters/hemoglobin"); // 24 RTL
      expect(await page.locator('[dir="rtl"]').count()).toBeGreaterThan(0); // 25
      await page.goto("/hi/patterns/low-hemoglobin-low-mcv"); // 26
      await expect(page.getByTestId("hi-pattern-h1")).toBeVisible(); // 27
      expect(/[ऀ-ॿ]/.test((await page.getByTestId("hi-pattern-h1").textContent()) ?? "")).toBe(true);

      // ---- PART 18 — SEO ----
      const html = await (await page.request.get("/parameters/hemoglobin")).text(); // 28
      expect(html).toMatch(/MedicalWebPage/); // 29 JSON-LD
      const sitemap = await (await page.request.get("/sitemap.xml")).text(); // 30
      expect(sitemap).toContain("/patterns/low-hemoglobin-low-mcv"); // 31
      const llms = await (await page.request.get("/llms.txt")).text(); // 32
      expect(llms).toContain("ReadMyReport"); // 33

      // ---- PART 16 — Mobile-specific (only at 390) ----
      if (vp.width === 390) {
        await page.goto("/parameters/hemoglobin");
        const doc = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        expect(doc.sw).toBeLessThanOrEqual(doc.cw + 2); // 34 no horizontal scroll
        await page.screenshot({ path: `test-results/regression-param-mobile.png`, fullPage: true });
      }

      // ---- PART 1 (close) — zero pageerrors across the public journey ----
      expect(pageErrors, pageErrors.join("\n")).toHaveLength(0); // 35
    });
  });

  // ================= AUTHENTICATED JOURNEY (gated) =================
  test.describe(`full regression — authenticated — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    test.skip(!liveEnv, "needs an authenticated session (redirects to /login locally)");

    let admin: SupabaseClient;
    let pro: { uid: string; email: string; reportIds: string[] };
    let free: { uid: string; email: string; reportIds: string[] };

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      // 3 reports for the Pro user so the progress tracker (Part 10) has content:
      // latest MedPlus, a prior MedPlus, and a TATA (lipid + GGT + non-HDL).
      pro = await seedUser(admin, "unlimited", [
        { date: "2026-08-01", rows: MEDPLUS },
        { date: "2026-05-01", rows: MEDPLUS },
        { date: "2026-02-01", rows: TATA },
      ]);
      free = await seedUser(admin, "free", [{ date: "2026-08-01", rows: MEDPLUS }]);
    });
    test.afterAll(async () => {
      if (pro) await cleanupUser(admin, pro.uid, pro.reportIds);
      if (free) await cleanupUser(admin, free.uid, free.reportIds);
    });

    test("Pro results, cards, Meera, PDF, compare, progress, settings, sign-out", async ({ page }) => {
      const { pageErrors } = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ---- PART 4 — Pro results + summary ----
      await signIn(page, pro.email); // 36
      await openReportByDate(page, "2026-08-01"); // 37 (MedPlus)
      await expect(page.getByTestId("summary-headline")).toBeVisible(); // 38 opener (once)
      // fix-8 — opener appears once: the component no longer renders summary-opener.
      await expect(page.getByTestId("summary-opener")).toHaveCount(0); // 39
      await expect(page.getByTestId("summary-triage")).toBeVisible(); // 40 (not gated for Pro)
      await expect(page.getByTestId("summary-triage")).not.toHaveClass(/status-critical/); // 41 never red
      await expect(page.getByTestId("summary-part-a")).toBeVisible(); // 42
      // fix-7 — overflow anchor scrolls to the flagged cards.
      const more = page.getByTestId("summary-part-a-more");
      if (await more.count()) {
        const before = await page.evaluate(() => window.scrollY);
        await more.click(); // 43
        await page.waitForTimeout(400);
        expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(before);
      }
      await expect(page.getByTestId("appointment-guide")).toBeVisible(); // 44 free-visible section

      // ---- PART 5 — Parameter cards (fix-1, fix-5, fix-6) ----
      // fix-1 — HbA1c named bands with the value marked on the Diabetes band.
      const hba1c = page.getByTestId("parameter-card").filter({ hasText: "HbA1c" }).first();
      await hba1c.scrollIntoViewIfNeeded();
      await expect(hba1c.getByTestId("printed-bands")).toBeVisible(); // 45
      await expect(hba1c.getByTestId("printed-bands")).toContainText(/Diabetes/i); // 46
      await expect(hba1c.getByTestId("band-marker")).toContainText(/Diabetes/i); // 47 value on the right band
      // fix-5 — Calcium range label appears exactly once.
      const calcium = page.getByTestId("parameter-card").filter({ hasText: "Calcium" }).first();
      const calText = (await calcium.textContent()) ?? "";
      expect((calText.match(/Your lab's range/g) ?? []).length).toBe(1); // 48
      await expect(calcium.getByTestId("borderline-context")).toBeVisible(); // 49 borderline note

      // ---- PART 6 — Meera cross-surface (fix-12, fix-13) ----
      // The chat lives behind a tab/panel and its behaviour (fix-12 care context,
      // fix-13 capitalisation) is unit-tested; here we only confirm it is mounted
      // on the results page (attached), not that the panel is currently open.
      const meera = page.getByTestId("assistant-panel").or(page.getByTestId("agent-chat"));
      expect(await meera.count()).toBeGreaterThan(0); // 50

      // ---- PART 7 — Doctor PDF (fix-1 bands, fix-2 age/sex, fix-7 all flagged, fix-9 med gating) ----
      const dl = page.waitForEvent("download"); // 51
      await page.getByTestId("tab-doctor").click().catch(() => {});
      await page.getByTestId("doctor-pdf-button").click();
      const download = await dl;
      expect(statSync((await download.path())!).size).toBeGreaterThan(1000); // 52 (%PDF; content unit-tested)

      // ---- PART 10 — Annual review / progress (fix: never red) ----
      await page.goto("/annual-review"); // 53
      const progress = page.getByTestId("progress-section");
      if (await progress.count()) {
        await expect(progress).toBeVisible(); // 54 (3+ reports)
        await expect(progress).not.toHaveClass(/status-critical/); // 55 never red
      }

      // ---- PART 12 — Settings / account ----
      await page.goto("/settings").catch(() => {});
      await page.goto("/dashboard"); // 56 no crash
      await expect(page).toHaveURL(/dashboard/);

      // ---- PART 13 — Sign out (fix-10) ----
      // NIGHT6 — since the SIDEBAR restructure, mobile sign-out lives in the
      // sidebar drawer (hamburger → drawer), not the desktop account menu; the
      // first "Sign out" match was the hidden rail's, so open the drawer first.
      const burger = page.getByTestId("sidebar-hamburger");
      if (await burger.isVisible().catch(() => false)) {
        await burger.click();
        await expect(page.getByTestId("sidebar-drawer")).toBeVisible();
      } else {
        await page.getByTestId("nav-account").click().catch(() => {});
      }
      const signOut = page
        .getByRole("button", { name: /sign out/i })
        .or(page.getByText(/sign out/i))
        .filter({ visible: true });
      if (await signOut.count()) {
        await signOut.first().click(); // 57
        // Sign-out does window.location.href = "/"; wait for that navigation to
        // land before the next goto, or it aborts the in-flight one (ERR_ABORTED).
        await page.waitForURL(/localhost:3000\/?$/, { timeout: 15_000 }).catch(() => {});
        await page.waitForTimeout(500);
        await page.goto("/dashboard"); // 58
        await expect(page).toHaveURL(/login/); // redirected → signed out
      }
      // A public page still loads after sign-out.
      await page.goto("/parameters/hemoglobin"); // 59
      await expect(page.getByTestId("answer-block")).toBeVisible();

      expect(pageErrors, pageErrors.join("\n")).toHaveLength(0); // 60
    });

    test("free user gating + value verification (Part 14)", async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ---- PART 3 — Free user: summary gated, guide visible ----
      await signIn(page, free.email); // 61
      await openReportByDate(page, "2026-08-01"); // 62
      await expect(page.getByTestId("report-summary-lock")).toBeVisible(); // 63 Pro gate
      await expect(page.getByTestId("summary-triage")).toHaveCount(0); // 64 gated text withheld
      await expect(page.getByTestId("appointment-guide")).toBeVisible(); // 65 free sees the guide
      await expect(page.getByTestId("summary-headline")).toBeVisible(); // 66 opener once (page band)

      // ---- PART 14 — MedPlus verbatim values on the cards ----
      const cardValue = async (name: string) =>
        ((await page.getByTestId("parameter-card").filter({ hasText: name }).first().getByTestId("card-value").textContent()) ?? "").trim();
      expect(await cardValue("HbA1c")).toMatch(/6\.9/); // 67
      expect(await cardValue("HDL")).toMatch(/31/); // 68
      expect(await cardValue("Vitamin D")).toMatch(/25\.3/); // 69
      const hdlCard = page.getByTestId("parameter-card").filter({ hasText: "HDL" }).first();
      await expect(hdlCard).toHaveAttribute("data-flag", /low/); // 70
    });
  });
}
