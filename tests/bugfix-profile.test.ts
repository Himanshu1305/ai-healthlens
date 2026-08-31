/**
 * tests/bugfix-profile.test.ts — BUG 8/9: dashboard empty state + profile page.
 *
 * The empty-dashboard content and the interactive profile flows are proven in
 * e2e/bugfix-profile.spec.ts. Here: the pure report-deletion rules, the
 * newsletter opt-in default, and the "no duplicated account-delete" guarantee.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canDeleteReport, deleteReport } from "@/lib/settings/reports";
import { setNewsletterPreference } from "@/lib/profile/newsletter";

const root = process.cwd();

// A minimal chainable fake of the supabase client that records delete targets.
function fakeClient(reportRow: { id: string; owner_id: string | null } | null) {
  const deletes: Array<{ table: string; col: string; val: string }> = [];
  const updates: Array<{ table: string; patch: Record<string, unknown> }> = [];
  const client = {
    from(table: string) {
      return {
        select() {
          return {
            eq() {
              return { maybeSingle: async () => ({ data: reportRow }) };
            },
          };
        },
        delete() {
          return {
            eq(col: string, val: string) {
              deletes.push({ table, col, val });
              return Promise.resolve({ error: null });
            },
          };
        },
        update(patch: Record<string, unknown>) {
          return {
            eq() {
              updates.push({ table, patch });
              return Promise.resolve({ error: null });
            },
          };
        },
      };
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { client: client as any, deletes, updates };
}

describe("bugfix-profile: report deletion ownership (pure)", () => {
  it("only the owner may delete a report", () => {
    expect(canDeleteReport("user-1", "user-1")).toBe(true);
    expect(canDeleteReport("user-2", "user-1")).toBe(false);
    expect(canDeleteReport(null, "user-1")).toBe(false);
    expect(canDeleteReport(undefined, "user-1")).toBe(false);
  });
});

describe("bugfix-profile: deleteReport cascade (positive/negative)", () => {
  it("deletes ONLY the target report and its derived rows", async () => {
    const { client, deletes } = fakeClient({ id: "r1", owner_id: "user-1" });
    const res = await deleteReport(client, "user-1", "r1");
    expect(res).toBe("deleted");
    // report_parameters + analyses (by report_id) and the report (by id).
    expect(deletes).toEqual([
      { table: "report_parameters", col: "report_id", val: "r1" },
      { table: "analyses", col: "report_id", val: "r1" },
      { table: "reports", col: "id", val: "r1" },
    ]);
    // Every delete targets r1 — never another report.
    expect(deletes.every((d) => d.val === "r1")).toBe(true);
  });

  it("refuses to delete a report the user does not own (nothing deleted)", async () => {
    const { client, deletes } = fakeClient({ id: "r1", owner_id: "someone-else" });
    const res = await deleteReport(client, "user-1", "r1");
    expect(res).toBe("forbidden");
    expect(deletes).toEqual([]);
  });

  it("a missing report is not_found, nothing deleted", async () => {
    const { client, deletes } = fakeClient(null);
    const res = await deleteReport(client, "user-1", "r1");
    expect(res).toBe("not_found");
    expect(deletes).toEqual([]);
  });
});

describe("bugfix-profile: newsletter is a preference (FIXES4 S4 — defaults ON)", () => {
  it("the effective column default is now TRUE (a preference, not consent)", () => {
    // FIXES4 flipped the newsletter default to on for new users (S4 — a
    // communication preference, not health-data consent). The original migration
    // still records the historical `default false`; the effective default is set
    // by the post-migration script.
    const sql = readFileSync(join(root, "scripts/fixes4-newsletter-default-on.sql"), "utf8");
    expect(sql).toMatch(/alter column newsletter set default true/i);
    // No backfill UPDATE — an existing user's stored choice is never overwritten.
    expect(sql).not.toMatch(/update\s+public\.profiles/i);
  });

  it("the toggle writes exactly the requested value (no coercion)", async () => {
    const { client, updates } = fakeClient({ id: "x", owner_id: "u" });
    await setNewsletterPreference(client, "u", true);
    await setNewsletterPreference(client, "u", false);
    expect(updates).toEqual([
      { table: "profiles", patch: { newsletter: true } },
      { table: "profiles", patch: { newsletter: false } },
    ]);
  });

  it("the newsletter UI never pre-ticks (renders from the stored value only)", () => {
    // Phase 2 moved the newsletter preference from Profile to Settings (Settings
    // owns preferences). The opt-in guarantee is unchanged — assert it there.
    const src = readFileSync(join(root, "components/SettingsSections.tsx"), "utf8");
    expect(src).toContain('aria-checked={newsletter}');
    // The hidden field flips relative to the CURRENT value — no default-on.
    expect(src).toContain('value={newsletter ? "false" : "true"}');
  });
});

describe("bugfix-profile: account deletion is surfaced, NOT reimplemented", () => {
  it("exactly one deleteAccountAction implementation exists (in settings)", () => {
    // The profile page reuses the settings action rather than defining its own.
    const settings = readFileSync(
      join(root, "app/(app)/settings/actions.ts"),
      "utf8",
    );
    const profileActions = readFileSync(
      join(root, "app/(app)/profile/actions.ts"),
      "utf8",
    );
    expect(settings).toContain("export async function deleteAccountAction");
    expect(profileActions).not.toContain("function deleteAccountAction");
    // The profile UI imports the ONE action from the settings module.
    const ui = readFileSync(join(root, "components/ProfileSections.tsx"), "utf8");
    expect(ui).toContain("deleteAccountAction");
    expect(ui).toContain("@/app/(app)/settings/actions");
  });
});
