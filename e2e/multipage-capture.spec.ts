/**
 * e2e/multipage-capture.spec.ts — Phase 7: the multi-image capture UI, walked as
 * a human does. This is a MOBILE feature, so it runs at 390×844 and 1280×800.
 *
 * Add three pages by clicking, assert three thumbnails; reorder two and assert the
 * VISIBLE order changed; remove one → two; submit → the processing state (never an
 * error state). Zero console errors; no horizontal scroll at 390px.
 *
 * The fixtures are minimal valid PNGs — enough for the capture UI. The real
 * multi-page extraction is unit-tested (multipage-capture / multipage-extraction);
 * the pipeline OUTCOME for the review + results is seeded in multipage-journey.
 */
import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const PASSWORD = "Multipage-Capture-Pw-8!k";

function pngBytes(width = 1240, height = 1754, totalLen = 4000): Buffer {
  const buf = Buffer.alloc(Math.max(24, totalLen));
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}
const pageFile = (name: string) => ({ name, mimeType: "image/png", buffer: pngBytes() });

async function makeFreeUser(admin: SupabaseClient) {
  const email = `multipage-cap-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  return { uid: data.user!.id, email };
}

async function signIn(page: Page, email: string) {
  await page.goto("/login?next=%2Fupload");
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/upload/);
}

for (const vp of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`multipage capture — ${vp.name}`, () => {
    test.skip(!hasDb, "requires Supabase service credentials");
    let admin: SupabaseClient;
    const uids: string[] = [];

    test.beforeAll(async () => {
      admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    });
    test.afterAll(async () => {
      for (const uid of uids) {
        await admin.from("reports").delete().eq("owner_id", uid);
        await admin.auth.admin.deleteUser(uid).catch(() => {});
      }
    });

    test("add three pages, reorder, remove one, submit → processing", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const u = await makeFreeUser(admin);
      uids.push(u.uid);
      await signIn(page, u.email);

      // 3: the page explains multi-page capture.
      await expect(page.getByTestId("multipage-hint")).toBeVisible();

      // 4/5: add three pages (distinct names) and assert three visible thumbnails.
      const input = page.getByTestId("file-input");
      await input.setInputFiles([pageFile("alpha.png")]);
      await input.setInputFiles([pageFile("bravo.png")]);
      await input.setInputFiles([pageFile("charlie.png")]);
      const thumbs = page.getByTestId("page-thumb");
      await expect(thumbs).toHaveCount(3);
      for (const th of await thumbs.all()) await expect(th).toBeVisible();

      // Names in capture order.
      const nameOrder = async () =>
        Promise.all((await thumbs.all()).map((t) => t.getAttribute("data-page-name")));
      expect(await nameOrder()).toEqual(["alpha.png", "bravo.png", "charlie.png"]);

      // 6: reorder — move page 1 later, assert the VISIBLE order changed.
      await thumbs.nth(0).getByTestId("reorder-down").click();
      expect(await nameOrder()).toEqual(["bravo.png", "alpha.png", "charlie.png"]);

      // 7: remove one → two remain.
      await thumbs.nth(1).getByTestId("remove-page").click();
      await expect(thumbs).toHaveCount(2);
      expect(await nameOrder()).toEqual(["bravo.png", "charlie.png"]);

      // 8: submit → the processing state appears, never an error state.
      await page.getByTestId("upload-submit").click();
      await expect(page).toHaveURL(/\/results\/.*processing=true/);
      await expect(page.getByTestId("processing-screen")).toBeVisible();
      await expect(page.getByTestId("upload-error")).toHaveCount(0);

      if (vp.width < 500) {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  });
}
