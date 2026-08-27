/**
 * tests/fixtures/plans.ts — shared plan/gating fixtures (Session B).
 *
 * Every gating test needs a `free` user and a `pro` user. This helper seeds
 * throwaway users against the STAGING DB via the service-role client and cleans
 * them up after. Deleting the auth user cascades profiles → reports → params →
 * family_members, so cleanup is one call per user.
 *
 * DO NOT hand-edit the founder account here — it is `unlimited` and is the live
 * account used for manual verification.
 *
 * The five canonical fixtures (Session B testing standard):
 *   - a free user with 0 reports
 *   - a free user with 2 reports (at the limit)
 *   - a pro user with 3+ reports
 *   - a free user whose report contains a critical_high flag
 *   - a free user who previously had family members (downgrade case)
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const PLAN_FIXTURE_PASSWORD = "SessionB-Fixture-Pw-7Qx!z";

export interface SeededUser {
  id: string;
  email: string;
  plan: string;
  reportIds: string[];
  memberIds: string[];
}

export interface SeedOpts {
  plan?: string;
  /** How many ordinary `complete` reports to create. */
  reports?: number;
  /** Also create a report carrying a `critical_high` flagged parameter. */
  criticalReport?: boolean;
  /** How many family members to create (downgrade / cap tests). */
  familyMembers?: number;
  emailPrefix?: string;
}

export function hasFixtureDb(): boolean {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function serviceClient(): SupabaseClient {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

let counter = 0;
function uniqueEmail(prefix: string): string {
  // Date.now()/Math.random() are fine in tests (not workflow scripts).
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}-${Math.floor(
    Math.random() * 1e6,
  )}@example.com`;
}

async function insertReport(
  admin: SupabaseClient,
  ownerId: string,
): Promise<string> {
  const { data, error } = await admin
    .from("reports")
    .insert({ owner_id: ownerId, report_type: "blood", status: "complete" })
    .select("id")
    .single();
  if (error || !data) throw new Error(`seed report: ${error?.message}`);
  return data.id as string;
}

/**
 * Seed one throwaway user with the requested plan, reports and family members.
 * Returns the ids for assertions and later cleanup.
 */
export async function seedUser(
  admin: SupabaseClient,
  opts: SeedOpts = {},
): Promise<SeededUser> {
  const plan = opts.plan ?? "free";
  const email = uniqueEmail(opts.emailPrefix ?? `sb-${plan}`);
  const { data: created, error: cErr } = await admin.auth.admin.createUser({
    email,
    password: PLAN_FIXTURE_PASSWORD,
    email_confirm: true,
  });
  if (cErr || !created.user) throw new Error(`create user: ${cErr?.message}`);
  const id = created.user.id;

  // The handle_new_user trigger created the profile row; set the plan via the
  // service role (which the guard trigger permits).
  const { error: pErr } = await admin
    .from("profiles")
    .update({ plan })
    .eq("id", id);
  if (pErr) throw new Error(`set plan: ${pErr.message}`);

  const reportIds: string[] = [];
  for (let i = 0; i < (opts.reports ?? 0); i += 1) {
    reportIds.push(await insertReport(admin, id));
  }

  if (opts.criticalReport) {
    const rid = await insertReport(admin, id);
    reportIds.push(rid);
    const { error: rpErr } = await admin.from("report_parameters").insert({
      report_id: rid,
      raw_name: "Potassium",
      raw_value: "6.9",
      value: 6.9,
      canonical_value: 6.9,
      unit: "mmol/L",
      ref_low: 3.5,
      ref_high: 5.1,
      ref_source: "printed_range",
      flag: "critical_high",
    });
    if (rpErr) throw new Error(`seed critical param: ${rpErr.message}`);
  }

  const memberIds: string[] = [];
  for (let i = 0; i < (opts.familyMembers ?? 0); i += 1) {
    const { data, error } = await admin
      .from("family_members")
      .insert({ owner_id: id, label: `Member ${i + 1}`, year_of_birth: 1990 })
      .select("id")
      .single();
    if (error || !data) throw new Error(`seed family member: ${error?.message}`);
    memberIds.push(data.id as string);
  }

  return { id, email, plan, reportIds, memberIds };
}

/** Delete seeded users (cascades to all their data). Never throws. */
export async function cleanupUsers(
  admin: SupabaseClient,
  users: SeededUser[],
): Promise<void> {
  for (const u of users) {
    await admin.auth.admin.deleteUser(u.id).catch(() => {});
  }
}
