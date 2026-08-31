/**
 * Phase 6 — the admin console user records (finding G).
 *
 * The privacy line is absolute: operational fields only, NEVER any health data.
 * These test the pure shaping + grant/revoke eligibility, the manual-grant
 * protection against the downgrade sweep, and structural guards that the RPC and
 * page never touch report content. The live grant/revoke/persist/audit and the
 * no-health-data RENDER are proven in e2e/admin-console.spec.ts.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import {
  shapeUserRecord,
  shapeUserRecords,
  searchUsers,
  sortUsers,
  mostActiveUsers,
  targetPlanFor,
  type AdminUserRow,
} from "@/lib/admin/users";
import { planDowngradeSweep } from "@/lib/plans/downgrade";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8");

const row = (over: Partial<AdminUserRow> = {}): AdminUserRow => ({
  id: "u1",
  email: "a@example.com",
  plan: "free",
  country_code: "IN",
  subscription_status: null,
  subscription_id: null,
  created_at: "2026-08-01",
  last_sign_in_at: "2026-08-20",
  report_count: 0,
  ...over,
});

describe("Phase 6 positive: operational shape + grant eligibility", () => {
  it("shapes only the permitted operational fields", () => {
    const vm = shapeUserRecord(row({ plan: "pro", report_count: 3 }));
    expect(Object.keys(vm).sort()).toEqual(
      [
        "canGrant",
        "canRevoke",
        "country",
        "email",
        "id",
        "isSubscriptionManaged",
        "lastLogin",
        "plan",
        "reportCount",
        "signupDate",
        "subscriptionStatus",
      ].sort(),
    );
    expect(vm.email).toBe("a@example.com");
    expect(vm.reportCount).toBe(3);
  });

  it("a free user can be granted Pro; a manual pro user can be revoked", () => {
    expect(shapeUserRecord(row({ plan: "free" })).canGrant).toBe(true);
    expect(shapeUserRecord(row({ plan: "pro" })).canRevoke).toBe(true);
    expect(targetPlanFor("grant_pro")).toBe("pro");
    expect(targetPlanFor("revoke_free")).toBe("free");
  });

  it("most-active ranks by report count; search + sort by email work", () => {
    const rows = shapeUserRecords([
      row({ id: "a", email: "zoe@x.com", report_count: 1 }),
      row({ id: "b", email: "amir@x.com", report_count: 5 }),
      row({ id: "c", email: "bob@x.com", report_count: 0 }),
    ]);
    expect(mostActiveUsers(rows, 5).map((u) => u.email)).toEqual(["amir@x.com", "zoe@x.com"]);
    expect(sortUsers(rows, "email").map((u) => u.email)).toEqual([
      "amir@x.com",
      "bob@x.com",
      "zoe@x.com",
    ]);
    expect(searchUsers(rows, "AMIR").map((u) => u.email)).toEqual(["amir@x.com"]);
  });
});

describe("Phase 6 negative (critical)", () => {
  it("the RPC + page expose NO health data (no report content selected/rendered)", () => {
    const sql = read("supabase/migrations/0024_admin_user_records.sql");
    const page = read("app/admin/users/page.tsx");
    // Health-data COLUMN/table names — selecting or rendering any is forbidden.
    const forbidden =
      /report_parameters|canonical_value|patient_name|\banalyses\b|analysis_text|raw_name|ref_low|ref_high|storage_path/;
    expect(sql).not.toMatch(forbidden);
    expect(page).not.toMatch(forbidden);
    // The shaped VM type carries only operational fields — no health field name.
    const vm = shapeUserRecord(row());
    for (const bad of ["value", "flag", "parameter", "patient", "analysis", "report_date"]) {
      expect(Object.keys(vm).join(",").toLowerCase()).not.toContain(bad);
    }
  });

  it("a non-admin is redirected BEFORE any user data is fetched", () => {
    const page = read("app/admin/users/page.tsx");
    const gateAt = page.indexOf('redirect("/dashboard")');
    const fetchAt = page.indexOf("fetchAdminUserRecords(service)"); // the call, not the import
    expect(gateAt).toBeGreaterThan(-1);
    expect(fetchAt).toBeGreaterThan(gateAt); // gate precedes the data fetch
  });

  it("a plan change REQUIRES confirmation (action guards + UI confirm step)", () => {
    const action = read("app/admin/actions.ts");
    expect(action).toContain('formData.get("confirm") === "true"');
    const control = read("components/AdminPlanControl.tsx");
    expect(control).toContain('data-testid="plan-confirm"');
    expect(control).toContain('name="confirm"');
  });

  it("a manual Pro grant is NOT undone by the downgrade sweep", () => {
    // A grant sets plan=pro and leaves subscription_id null → 'review_manual_pro'.
    const res = planDowngradeSweep([
      { id: "g", plan: "pro", subscriptionId: null, subscriptionStatus: null, currentPeriodEnd: null },
    ]);
    expect(res.downgrade).toEqual([]); // never downgraded
    expect(res.review).toEqual(["g"]); // flagged for humans, plan untouched
  });

  it("the grant action writes ONLY plan and never a subscription field", () => {
    const action = read("app/admin/actions.ts");
    // It updates plan…
    expect(action).toMatch(/update\(\{ plan: target \}\)/);
    // …and never writes subscription_id / subscription_status (billing untouched).
    expect(action).not.toMatch(/update\(\{[^}]*subscription_/);
  });
});

describe("Phase 6 edge", () => {
  it("granting to a subscription-managed user is blocked (billing never corrupted)", () => {
    const vm = shapeUserRecord(row({ plan: "pro", subscription_id: "sub_123", subscription_status: "active" }));
    expect(vm.isSubscriptionManaged).toBe(true);
    expect(vm.canGrant).toBe(false);
    expect(vm.canRevoke).toBe(false); // never revoke a real subscription here
  });

  it("a user with no last login renders honestly as 'Never'", () => {
    expect(shapeUserRecord(row({ last_sign_in_at: null })).lastLogin).toBe("Never");
  });

  it("the list handles zero users", () => {
    expect(shapeUserRecords([])).toEqual([]);
    expect(searchUsers([], "x")).toEqual([]);
    expect(mostActiveUsers([], 5)).toEqual([]);
  });
});
