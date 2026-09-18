/**
 * tests/night6-notifications.test.ts — NIGHT6 Task 10. Educational-email opt-in
 * (signup, default ON), the Settings toggle, the dormant-safe digest sender and
 * the admin-only trigger. Resend is MOCKED — no email is ever sent from tests.
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";

// Hard guard: if anything reaches the real Resend client, the test fails.
const resendSend = vi.fn();
vi.mock("resend", () => ({
  Resend: vi.fn().mockImplementation(() => ({ emails: { send: resendSend } })),
}));

import {
  readEducationalEmailPreference,
  setEducationalEmailPreference,
  effectiveEducationalPreference,
  educationalOptInFromForm,
  EDUCATIONAL_EMAIL_COLUMN,
} from "@/lib/profile/notifications";
import {
  runEducationalDigest,
  sendEducationalDigest,
  digestLogLine,
  type EducationalDigestContent,
} from "@/lib/email/educational-digest";
import en from "@/locales/en.json";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

type Row = Record<string, boolean | null> | null;
/** A minimal Supabase double: profiles select/update + auth.admin.getUserById. */
function fakeSupabase(opts: { row?: Row; selectError?: boolean; email?: string | null }) {
  const updates: Record<string, unknown>[] = [];
  const client = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () =>
            opts.selectError ? { data: null, error: { message: "column does not exist" } } : { data: opts.row ?? null, error: null },
        }),
      }),
      update: (v: Record<string, unknown>) => {
        updates.push(v);
        return { eq: async () => ({ error: null }) };
      },
    }),
    auth: { admin: { getUserById: async () => ({ data: { user: opts.email === null ? null : { email: opts.email ?? "reader@example.com" } } }) } },
  };
  return { client: client as unknown as SupabaseClient, updates };
}

const CONTENT: EducationalDigestContent = {
  subject: "Monsoon and your iron levels",
  headline: "Why iron-rich foods matter in the rainy season",
  body: "Leafy greens, pulses and jaggery are common iron sources. Pairing them with vitamin C helps absorption.",
  bodyHtml: "<p>Leafy greens, pulses and jaggery are common iron sources.</p>",
};

beforeEach(() => resendSend.mockReset());

describe("NIGHT6 Task 10 — POSITIVE", () => {
  it("signup form shows the educational-email checkbox, checked by default, with the spec copy", () => {
    const form = read("components/SignupForm.tsx");
    expect(form).toContain('name="notification_email_educational"');
    expect(form).toMatch(/type="checkbox"[\s\S]{0,120}defaultChecked/);
    expect(en.signup.educationalEmailsLabel).toBe("Send me health education emails");
    expect(en.signup.educationalEmailsHint).toBe(
      "Tips, seasonal health advice, and insights from medical experts. You can unsubscribe anytime from Settings.",
    );
  });

  it("the signup action stores the preference server-side (separate, non-fatal update)", () => {
    const action = read("app/signup/actions.ts");
    expect(action).toContain("setEducationalEmailPreference(");
    expect(action).toContain("educationalOptInFromForm(formData)");
    const fd = new FormData();
    fd.set(EDUCATIONAL_EMAIL_COLUMN, "on");
    expect(educationalOptInFromForm(fd)).toBe(true);
  });

  it("Settings has a Notifications section with the toggle + copy", () => {
    const s = read("components/SettingsSections.tsx");
    expect(s).toContain('data-testid="notification-settings"');
    expect(s).toContain('data-testid="educational-emails-toggle"');
    expect(s).toContain("setEducationalEmailPreferenceAction");
    expect(en.settings.notificationsTitle).toBe("Notifications");
    expect(en.settings.notificationsEmailUpdates).toBe("Email updates");
    expect(en.settings.educationalEmailsToggle).toBe("Health education emails");
    expect(en.settings.educationalEmailsBody).toBe(
      "Seasonal tips, disease awareness, and expert insights. These are general — not specific to your reports.",
    );
  });

  it("toggling OFF writes false; toggling ON writes true (to notification_email_educational)", async () => {
    const off = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: true } });
    expect(await setEducationalEmailPreference(off.client, "u1", false)).toBe(true);
    expect(off.updates).toEqual([{ notification_email_educational: false }]);
    const on = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: false } });
    await setEducationalEmailPreference(on.client, "u1", true);
    expect(on.updates).toEqual([{ notification_email_educational: true }]);
    // The action flips the value carried by the hidden field.
    const action = read("app/(app)/settings/actions.ts");
    expect(action).toMatch(/const enabled = formData\.get\("enabled"\) === "true";\s*await setEducationalEmailPreference\(supabase, user\.id, enabled\);/);
  });

  it("sendEducationalDigest sends to an opted-in user via the (mocked) sender", async () => {
    const { client } = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: true } });
    const sendEmail = vi.fn().mockResolvedValue({ success: true });
    const outcome = await runEducationalDigest("user-123456789", CONTENT, { service: client, sendEmail, log: () => {} });
    expect(outcome).toBe("sent");
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const arg = sendEmail.mock.calls[0][0];
    expect(arg.to).toBe("reader@example.com");
    expect(arg.template).toBe("educational-digest");
    expect(arg.html).toContain("/settings");
  });

  it("NOTES_NOTIFICATION_PREFERENCES.sql exists with the exact DDL + comment", () => {
    expect(existsSync(join(root, "NOTES_NOTIFICATION_PREFERENCES.sql"))).toBe(true);
    const sql = read("NOTES_NOTIFICATION_PREFERENCES.sql");
    expect(sql).toMatch(/ALTER TABLE public\.profiles\s+ADD COLUMN IF NOT EXISTS\s+notification_email_educational boolean NOT NULL DEFAULT true;/);
    expect(sql).toContain("Default true so all existing users are opted in.");
    expect(sql).toContain("Users can opt out from Settings.");
  });
});

describe("NIGHT6 Task 10 — NEGATIVE", () => {
  it("sendEducationalDigest silently returns for an opted-out user (no send, no throw)", async () => {
    const { client } = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: false } });
    const sendEmail = vi.fn();
    await expect(sendEducationalDigest("user-1", CONTENT, { service: client, sendEmail, log: () => {} })).resolves.toBeUndefined();
    expect(sendEmail).not.toHaveBeenCalled();
    expect(await runEducationalDigest("user-1", CONTENT, { service: client, sendEmail, log: () => {} })).toBe("opted_out");
  });

  it("dormant-safe: column not provisioned → nothing sent; missing Resend key → logged, not thrown", async () => {
    const missingCol = fakeSupabase({ selectError: true });
    const sendEmail = vi.fn();
    expect(await runEducationalDigest("user-1", CONTENT, { service: missingCol.client, sendEmail, log: () => {} })).toBe("not_provisioned");
    expect(sendEmail).not.toHaveBeenCalled();

    const ok = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: true } });
    const lines: string[] = [];
    const saved = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      // Default sender (lib/email/send) with no key → no_api_key → not_configured.
      expect(await runEducationalDigest("user-abcdefgh", CONTENT, { service: ok.client, log: (l) => lines.push(l) })).toBe("not_configured");
    } finally {
      if (saved !== undefined) process.env.RESEND_API_KEY = saved;
    }
    expect(resendSend).not.toHaveBeenCalled(); // no real email
    expect(lines[0]).toMatch(/^- \d{4}-\d{2}-\d{2} \[educational-digest\] user=user-abc outcome=not_configured$/);

    const throwing = vi.fn().mockRejectedValue(new Error("boom"));
    expect(await runEducationalDigest("user-1", CONTENT, { service: ok.client, sendEmail: throwing, log: () => {} })).toBe("failed");
  });

  it("verify:pii boundary — the preference never touches localStorage, a URL or a client log", () => {
    for (const f of ["components/SignupForm.tsx", "components/SettingsSections.tsx", "lib/profile/notifications.ts", "lib/email/educational-digest.ts"]) {
      const src = read(f);
      expect(/localStorage|sessionStorage|document\.cookie/.test(src), f).toBe(false);
      expect(/console\.(log|info|warn|error)\([^)]*notification_email_educational/.test(src), f).toBe(false);
      expect(/searchParams|\?notification_email_educational=/.test(src), f).toBe(false);
    }
    // The digest log line carries no address and no content.
    const line = digestLogLine(new Date("2026-09-18T00:00:00Z"), "0123456789abcdef", "sent");
    expect(line).toBe("- 2026-09-18 [educational-digest] user=01234567 outcome=sent");
    expect(line).not.toMatch(/@/);
  });

  it("content that crosses the T2 line is refused (never sent)", async () => {
    const { client } = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: true } });
    const sendEmail = vi.fn();
    const bad = { ...CONTENT, body: "A high TSH suggests hypothyroidism." };
    expect(await runEducationalDigest("u", bad, { service: client, sendEmail, log: () => {} })).toBe("blocked_content");
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("the trigger endpoint is admin / internal-secret only", () => {
    const r = read("app/api/send-educational-digest/route.ts");
    expect(r).toContain("canAccessAdmin(");
    expect(r).toContain("process.env.INTERNAL_API_SECRET");
    expect(r).toMatch(/status: auth/);
    expect(r).toContain("dryRun");
  });

  it("T2: every new user-facing string passes both checkers", () => {
    const strings = [
      en.signup.educationalEmailsLabel, en.signup.educationalEmailsHint,
      en.settings.notificationsTitle, en.settings.notificationsEmailUpdates,
      en.settings.educationalEmailsToggle, en.settings.educationalEmailsBody,
    ];
    for (const s of strings) {
      expect(diagnosticInferenceViolations(s), s).toHaveLength(0);
      expect(predictionViolations(s), s).toHaveLength(0);
    }
  });
});

describe("NIGHT6 Task 10 — EDGE", () => {
  it("a user with no preference set (NULL) is treated as opted in", async () => {
    expect(effectiveEducationalPreference(null)).toBe(true);
    expect(effectiveEducationalPreference(undefined)).toBe(true);
    expect(effectiveEducationalPreference(false)).toBe(false);
    const { client } = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: null } });
    expect(await readEducationalEmailPreference(client, "u")).toEqual({ provisioned: true, enabled: true });
    const sendEmail = vi.fn().mockResolvedValue({ success: true });
    expect(await runEducationalDigest("u", CONTENT, { service: client, sendEmail, log: () => {} })).toBe("sent");
  });

  it("an unticked signup checkbox (field absent) opts out", () => {
    expect(educationalOptInFromForm(new FormData())).toBe(false);
  });

  it("Settings shows the default (ON) while the column is not yet provisioned", async () => {
    const { client } = fakeSupabase({ selectError: true });
    expect(await readEducationalEmailPreference(client, "u")).toEqual({ provisioned: false, enabled: true });
    expect(read("app/(app)/settings/page.tsx")).toContain("educationalEmails={educational.enabled}");
  });

  it("a user with no email address is skipped", async () => {
    const { client } = fakeSupabase({ row: { [EDUCATIONAL_EMAIL_COLUMN]: true }, email: null });
    const sendEmail = vi.fn();
    expect(await runEducationalDigest("u", CONTENT, { service: client, sendEmail, log: () => {} })).toBe("no_email");
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
