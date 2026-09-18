import { test, expect } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hasDb, adminClient, createUser, deleteUsers, signIn, trackErrors } from "./night6-helpers";

/**
 * e2e/night6-notifications.spec.ts — NIGHT6 Task 10. The signup form shows the
 * educational-email checkbox ticked by default; Settings shows the Notifications
 * section with the toggle (free + Pro). The toggle's write round-trip runs only
 * once NOTES_NOTIFICATION_PREFERENCES.sql has been applied (manual DDL) — until
 * then it skips with that reason. No email is sent by any of these journeys.
 */
for (const vp of [{ name: "mobile", width: 390, height: 844 }, { name: "desktop", width: 1280, height: 800 }]) {
  test(`signup form shows the notification checkbox checked by default (${vp.name})`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/signup");
    const box = page.getByTestId("signup-educational-emails-checkbox");
    await expect(box).toBeVisible();
    await expect(box).toBeChecked();
    await expect(page.getByTestId("signup-educational-emails")).toContainText("Send me health education emails");
    await expect(page.getByTestId("signup-educational-emails")).toContainText("You can unsubscribe anytime from Settings.");
    // The reader can untick it.
    await box.uncheck();
    await expect(box).not.toBeChecked();
    // Stored server-side only: nothing about it lands in browser storage.
    const stored = await page.evaluate(() => JSON.stringify({ ...window.localStorage }) + document.cookie);
    expect(stored).not.toContain("notification_email_educational");
    await page.getByTestId("signup-educational-emails").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `screenshots/night6/task10-signup-${vp.name}.png`, fullPage: false });
    expect(errors, errors.join("\n")).toHaveLength(0);
  });
}

test.describe("Settings — Notifications section (free + Pro)", () => {
  test.skip(!hasDb, "requires Supabase service credentials");
  let admin: SupabaseClient;
  const users: { uid: string; email: string; plan: string }[] = [];
  let provisioned = false;

  test.beforeAll(async () => {
    admin = adminClient();
    for (const plan of ["free", "pro"] as const) users.push({ ...(await createUser(admin, plan, `notif-${plan}`)), plan });
    const { error } = await admin.from("profiles").select("notification_email_educational").limit(1);
    provisioned = !error;
  });
  test.afterAll(async () => {
    await deleteUsers(admin, users.map((u) => u.uid));
  });

  for (const vp of [{ name: "mobile", width: 390, height: 844 }, { name: "desktop", width: 1280, height: 800 }]) {
    test(`Settings shows the toggle, ON by default (${vp.name})`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const u of users) {
        await page.context().clearCookies();
        await signIn(page, u.email, "/settings");
        const section = page.getByTestId("notification-settings");
        await expect(section, u.plan).toBeVisible();
        await expect(section).toContainText("Notifications");
        await expect(section).toContainText("Email updates");
        await expect(section).toContainText("Health education emails");
        await expect(section).toContainText("Educational content about health topics — not specific to your reports.");
        await expect(page.getByTestId("educational-emails-toggle")).toHaveAttribute("aria-checked", "true");
        if (u.plan === "pro") {
          await section.scrollIntoViewIfNeeded();
          await page.screenshot({ path: `screenshots/night6/task10-settings-${vp.name}.png`, fullPage: false });
        }
      }
      expect(errors, errors.join("\n")).toHaveLength(0);
    });
  }

  test("toggling off writes false, toggling on writes true", async ({ page }) => {
    test.skip(!provisioned, "NOTES_NOTIFICATION_PREFERENCES.sql not yet applied (manual DDL)");
    const u = users[1];
    await signIn(page, u.email, "/settings");
    const toggle = page.getByTestId("educational-emails-toggle");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    const off = await admin.from("profiles").select("notification_email_educational").eq("id", u.uid).single();
    expect(off.data?.notification_email_educational).toBe(false);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    const on = await admin.from("profiles").select("notification_email_educational").eq("id", u.uid).single();
    expect(on.data?.notification_email_educational).toBe(true);
  });
});
