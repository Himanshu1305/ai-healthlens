/**
 * tests/regressions-toggle-defaults.test.ts — REGRESSIONS finding F. TWO
 * categories, deliberately NOT conflated:
 *   • Newsletter + retest reminders are PREFERENCES → default ON for entitled
 *     users (FIXES4 Phase 4).
 *   • The three privacy consents + the results assistant (ai_chat) are health-data
 *     CONSENTS → stay OFF and are presented as an affirmative act (R1 / DPDP).
 *
 * Live check (Phase 6): a brand-new profile created today has newsletter=true AND
 * retest_reminders=true, so the column defaults ARE applied to new signups — F is
 * working. This test locks the mechanism so it cannot silently regress.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { entitlementsFor } from "@/lib/entitlements";
import { canEnableReminders } from "@/lib/engagement/preferences";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("finding F — positive: newsletter + reminders default ON for entitled users", () => {
  it("the column DEFAULTS are true (applies to every new signup)", () => {
    expect(read("scripts/fixes4-newsletter-default-on.sql")).toMatch(/alter column newsletter set default true/i);
    expect(read("scripts/default-reminders-on.sql")).toMatch(/alter column retest_reminders set default true/i);
  });

  it("paid plans are ENTITLED to retest reminders; free is not", () => {
    expect(entitlementsFor("pro").retestReminders).toBe(true);
    expect(entitlementsFor("unlimited").retestReminders).toBe(true);
    expect(entitlementsFor("free").retestReminders).toBe(false);
  });
});

describe("finding F — negative (critical): consents are NOT defaulted on", () => {
  it("the three privacy consents render unticked (affirmative act — R1)", () => {
    const form = read("components/ConsentForm.tsx");
    expect((form.match(/useState\(false\)/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(form).not.toMatch(/defaultChecked/);
  });

  it("the results assistant (ai_chat) does NOT default on — it is consent-gated", () => {
    // Settings reads it from consent (hasAiChatConsent), never a column default.
    expect(read("app/(app)/settings/page.tsx")).toMatch(/hasAiChatConsent\(supabase, user\.id\)/);
    // ai_chat is a consent purpose, not a profiles preference column.
    expect(read("lib/engagement/preferences.ts")).not.toMatch(/ai_chat.*default true/i);
  });

  it("reminders can only be ENABLED with email consent (never silently sent)", () => {
    expect(canEnableReminders(true)).toBe(true);
    expect(canEnableReminders(false)).toBe(false);
  });
});

describe("finding F — edge", () => {
  it("the newsletter default was set WITHOUT backfilling existing rows (no silent overwrite)", () => {
    const sql = read("scripts/fixes4-newsletter-default-on.sql");
    // It alters the DEFAULT for new rows only; it must not UPDATE existing rows.
    expect(sql).toMatch(/alter column newsletter set default true/i);
    expect(sql).not.toMatch(/update .*profiles.*set newsletter/i);
  });

  it("setReminderPreference respects the email-consent gate (enable is downgraded without it)", () => {
    // enable && canEnableReminders(emailConsent) — asserted at the source.
    const src = read("lib/engagement/preferences.ts");
    expect(src).toMatch(/const effective = enabled && canEnableReminders\(emailConsent\)/);
  });

  it("a free user is not entitled to reminders (correct locked state)", () => {
    expect(entitlementsFor("free").retestReminders).toBe(false);
    expect(entitlementsFor("free").assistant).toBe(false);
  });
});
