/**
 * FIXES4 Phase 4 — toggle defaults (finding G, part one).
 *
 * Newsletter + retest reminders default ON for new users (S4 — preferences, not
 * health-data consent). The three privacy consents stay OFF (S3 — affirmative),
 * and the results assistant does NOT default on (it sends data to Gemini). A
 * changed default must never overwrite an existing user's stored choice (4.3).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { getNewsletterPreference, setNewsletterPreference } from "@/lib/profile/newsletter";
import { getReminderPreference } from "@/lib/engagement/preferences";
import { hasAiChatConsent } from "@/lib/ai/assistant-consent";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8");

/** A minimal chainable fake supabase returning a fixed profile row. */
function fakeProfileClient(row: Record<string, unknown> | null) {
  const updates: Record<string, unknown>[] = [];
  const client = {
    from() {
      return {
        select() {
          return { eq() { return { maybeSingle: async () => ({ data: row }) }; } };
        },
        update(patch: Record<string, unknown>) {
          updates.push(patch);
          return { eq: async () => ({ error: null }) };
        },
      };
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { client: client as any, updates };
}

/** A fake returning zero user_consents rows (nothing granted). */
function noConsentsClient() {
  const client = {
    from() {
      return { select() { return { eq: async () => ({ data: [] }) }; } };
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return client as any;
}

describe("FIXES4 P4 positive: newsletter + reminders default on for new users", () => {
  it("the column defaults are TRUE (set by post-migration scripts)", () => {
    expect(read("scripts/fixes4-newsletter-default-on.sql")).toMatch(
      /alter column newsletter set default true/i,
    );
    expect(read("scripts/default-reminders-on.sql")).toMatch(
      /alter column retest_reminders set default true/i,
    );
  });

  it("the getters return the stored value (a new user reads true from the default)", async () => {
    expect(await getNewsletterPreference(fakeProfileClient({ newsletter: true }).client, "u")).toBe(true);
    expect(await getReminderPreference(fakeProfileClient({ retest_reminders: true }).client, "u")).toBe(true);
  });

  it("turning newsletter off writes exactly false (the choice is respected)", async () => {
    const { client, updates } = fakeProfileClient({ newsletter: true });
    await setNewsletterPreference(client, "u", false);
    expect(updates).toEqual([{ newsletter: false }]);
  });
});

describe("FIXES4 P4 negative (critical)", () => {
  it("the three privacy consents are NOT pre-ticked (no default-granted rows)", () => {
    // No script/migration inserts a granted user_consents row for the three
    // onboarding consents. The consent UI renders each from its STORED value.
    const settingsUi = read("components/SettingsSections.tsx");
    expect(settingsUi).toContain("const granted = consents[p]"); // stored, never a literal true
    // The consent state is derived from the query, initialised to false (never
    // pre-ticked); only a stored granted row flips it on.
    const settingsPage = read("app/(app)/settings/page.tsx");
    expect(settingsPage).toMatch(/analysis:\s*false/);
    expect(settingsPage).toMatch(/longitudinal_storage:\s*false/);
    expect(settingsPage).toMatch(/email:\s*false/);
  });

  it("the results assistant does NOT default on (opt-in, no consent row → false)", async () => {
    expect(await hasAiChatConsent(noConsentsClient(), "u")).toBe(false);
    // The reminders default-on script explicitly excludes the assistant.
    expect(read("scripts/default-reminders-on.sql")).not.toMatch(/ai_chat/i);
  });
});

describe("FIXES4 P4 edge", () => {
  it("changing the newsletter default does NOT overwrite existing users (no backfill)", () => {
    const sql = read("scripts/fixes4-newsletter-default-on.sql");
    expect(sql).not.toMatch(/update\s+public\.profiles/i);
    expect(sql).toMatch(/never|not.*overwrit/i); // documented intent
  });

  it("an existing user's explicit OFF is respected (getter returns the stored false)", async () => {
    expect(await getNewsletterPreference(fakeProfileClient({ newsletter: false }).client, "u")).toBe(false);
    expect(await getReminderPreference(fakeProfileClient({ retest_reminders: false }).client, "u")).toBe(false);
  });
});
