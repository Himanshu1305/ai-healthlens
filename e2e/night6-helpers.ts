import { expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedOnboardingConsent } from "./seed-consent";

/**
 * e2e/night6-helpers.ts — shared seeding for the NIGHT6 authenticated journeys.
 * Creates a throwaway user (Pro or free) + a complete report with the given
 * parameters via the service client, signs in through the real login form, and
 * sets the reader's language (localStorage + cookie, as LangCookieSync does).
 * Every spec deletes its user in afterAll (cascade removes the report rows).
 */
export const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const PASSWORD = "Night6-E2E-Pw-1!x";

export interface SeedParam {
  name: string; // canonical display name, e.g. "Hemoglobin"
  value: number;
  unit: string;
  low: number;
  high: number;
  flag: "low" | "high" | "normal";
}

export function adminClient(): SupabaseClient {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function createUser(admin: SupabaseClient, plan: "pro" | "free", tag: string) {
  const email = `n6-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const uid = data.user!.id;
  await seedOnboardingConsent(admin, uid);
  await admin.from("profiles").update({ plan, display_name: "Night Six" }).eq("id", uid);
  return { uid, email };
}

export async function seedReport(admin: SupabaseClient, uid: string, params: SeedParam[]): Promise<string> {
  const reportId = crypto.randomUUID();
  const { error } = await admin.from("reports").insert({
    id: reportId, owner_id: uid, report_type: "blood", status: "complete",
    report_date: "2026-09-10", lab_name: "MedPlus", member_id: null,
  });
  if (error) throw error;
  const { data: rows } = await admin.from("parameters").select("id, display_name").in("display_name", params.map((p) => p.name));
  const idOf = new Map((rows ?? []).map((r) => [r.display_name as string, r.id as string]));
  const { error: pe } = await admin.from("report_parameters").insert(
    params.map((p) => ({
      report_id: reportId, parameter_id: idOf.get(p.name) ?? null, raw_name: p.name,
      value: p.value, canonical_value: p.value, unit: p.unit,
      ref_low: p.low, ref_high: p.high, ref_source: "printed_range", flag: p.flag, quality_flags: [],
    })),
  );
  if (pe) throw pe;
  return reportId;
}

export async function signIn(page: Page, email: string, next = "/dashboard") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  const form = page.getByTestId("password-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(PASSWORD);
  await form.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(new RegExp(next.replace(/\//g, "\\/")));
}

/** Set rmr_lang_pref exactly as the app does (localStorage → LangCookieSync → cookie). */
export async function setLang(page: Page, code: string) {
  await page.evaluate((c) => {
    if (c === "en") window.localStorage.removeItem("rmr_lang_pref");
    else window.localStorage.setItem("rmr_lang_pref", c);
  }, code);
  const url = new URL(page.url());
  if (code === "en") await page.context().clearCookies({ name: "rmr_lang_pref" });
  else await page.context().addCookies([{ name: "rmr_lang_pref", value: code, domain: url.hostname, path: "/" }]);
}

export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

/** Delete throwaway users (afterAll). Cascades remove their reports/profile rows. */
export async function deleteUsers(admin: SupabaseClient, uids: (string | undefined)[]) {
  for (const uid of uids) if (uid) await admin.auth.admin.deleteUser(uid).catch(() => {});
}
