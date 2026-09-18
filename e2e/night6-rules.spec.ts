import { test, expect } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hasDb, adminClient, createUser, seedReport, signIn, setLang, trackErrors, type SeedParam } from "./night6-helpers";

/**
 * e2e/night6-rules.spec.ts — NIGHT6 Task 8 (CROSS-SURFACE). A Pro reader's report
 * with Homocysteine high + Vitamin B12 low + Folate low shows combination rule 82
 * in Part B of the report summary, cited, linking to its pattern page. Both viewports.
 */
const PARAMS: SeedParam[] = [
  { name: "Homocysteine", value: 22, unit: "µmol/L", low: 5, high: 15, flag: "high" },
  { name: "Vitamin B12", value: 150, unit: "pg/mL", low: 200, high: 900, flag: "low" },
  { name: "Folate", value: 2.1, unit: "ng/mL", low: 3, high: 17, flag: "low" },
  { name: "Hemoglobin", value: 13.6, unit: "g/dL", low: 12, high: 15, flag: "normal" },
];

test.describe("NIGHT6 Task 8 — rule 82 in Part B", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  let user: { uid: string; email: string };
  let reportId: string;
  test.beforeAll(async () => {
    admin = adminClient();
    user = await createUser(admin, "pro", "rules");
    reportId = await seedReport(admin, user.uid, PARAMS);
  });
  test.afterAll(async () => {
    if (admin && user) await admin.auth.admin.deleteUser(user.uid).catch(() => {});
  });

  for (const vp of [{ name: "mobile", width: 390, height: 844 }, { name: "desktop", width: 1280, height: 800 }]) {
    test(`Homocysteine + B12 + Folate → Part B statement + pattern link (${vp.name})`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await signIn(page, user.email);
      await setLang(page, "en");
      await page.goto(`/results/${reportId}`);
      const partB = page.getByTestId("summary-part-b");
      await expect(partB).toBeVisible();
      await expect(partB).toContainText("homocysteine with vitamin B12 and folate");
      await expect(partB).toContainText("American Heart Association");
      const link = partB.locator('a[href="/patterns/high-homocysteine-low-b12-low-folate"]');
      await expect(link.first()).toBeVisible();
      await partB.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `screenshots/night6/task8-rule82-partb-${vp.name}.png`, fullPage: false });
      expect(errors, errors.join("\n")).toHaveLength(0);
    });
  }
});
