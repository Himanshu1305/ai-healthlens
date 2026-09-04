import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);
const PASSWORD = "SessionB-Pdf-Pw-2!x";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

interface Seeded {
  id: string;
  email: string;
  newestReportId: string;
}

async function seed(admin: SupabaseClient, plan: string, tag: string): Promise<Seeded> {
  const email = `sb-pdf-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  const id = data.user!.id;
  await seedOnboardingConsent(admin, id);
  await admin.from("profiles").update({ plan }).eq("id", id);

  let newest = "";
  for (let i = 0; i < 2; i++) {
    const { data: r } = await admin
      .from("reports")
      .insert({
        owner_id: id,
        report_type: "blood",
        status: "complete",
        report_date: `2024-0${i + 1}-01`,
        lab_name: "MedPlus",
        created_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
      })
      .select("id")
      .single();
    newest = r!.id as string;
    await admin.from("report_parameters").insert([
      { report_id: newest, raw_name: "LDL Cholesterol", value: 148 - i * 5, canonical_value: 148 - i * 5, unit: "mg/dL", flag: "high", ref_low: 0, ref_high: 130, ref_source: "printed_range" },
    ]);
  }
  return { id, email, newestReportId: newest };
}

async function login(page: Page, email: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
}

test.describe("sessionB doctor-visit PDF", () => {
  test.skip(!hasDb, "requires Supabase service credentials");

  let admin: SupabaseClient;
  let free: Seeded;
  let pro: Seeded;

  test.beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    free = await seed(admin, "free", "free");
    pro = await seed(admin, "pro", "pro");
  });

  test.afterAll(async () => {
    for (const u of [free, pro]) {
      if (u?.id) await admin.auth.admin.deleteUser(u.id).catch(() => {});
    }
  });

  for (const vp of VIEWPORTS) {
    test(`free: PDF button is inside a locked section on results + compare (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await login(page, free.email, `/results/${free.newestReportId}`);
      // Redesign Phase 5: the doctor PDF lives in the "For your doctor" tab.
      await page.getByTestId("tab-doctor").click();
      await expect(page.getByTestId("doctor-pdf-lock")).toBeVisible();
      await expect(page.getByTestId("doctor-pdf-lock").getByTestId("upgrade-prompt")).toBeVisible();
      await expect(page.getByTestId("doctor-pdf-button")).toHaveCount(0);

      await login(page, free.email, "/dashboard/compare");
      await expect(page.getByTestId("doctor-pdf-lock")).toBeVisible();
      await expect(page.getByTestId("doctor-pdf-button")).toHaveCount(0);

      if (vp.width === 390) {
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });

    test(`pro: PDF button is present + triggers a download on results + compare (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Mock the PDF endpoint (Browser Rendering has no creds in CI): return a
      // real %PDF- body as an attachment so the blob download fires.
      await page.route("**/doctor-summary", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/pdf",
          headers: { "Content-Disposition": 'attachment; filename="doctor-summary-2024-02-01.pdf"' },
          body: Buffer.from("%PDF-1.4\n%mock\n"),
        }),
      );

      await login(page, pro.email, `/results/${pro.newestReportId}`);
      // Redesign Phase 5: the doctor PDF lives in the "For your doctor" tab.
      await page.getByTestId("tab-doctor").click();
      const btn = page.getByTestId("doctor-pdf-button");
      await expect(btn).toBeVisible();
      await expect(page.getByTestId("doctor-pdf-lock")).toHaveCount(0);
      const dl = page.waitForEvent("download");
      await btn.click();
      await dl; // download event fired

      await login(page, pro.email, "/dashboard/compare");
      await expect(page.getByTestId("doctor-pdf-button")).toBeVisible();

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
