/**
 * scripts/verify-rls.ts — live positive/negative RLS test against Supabase.
 *
 * Creates two throwaway users (admin API), then asserts as those users that
 * row-level security and the guard/immutability triggers actually hold:
 *   P1  user A can insert + read its own report
 *   N1  user B sees ZERO of user A's reports
 *   N2  user B cannot insert a report owned by user A (RLS WITH CHECK)
 *   N3  user A cannot change its own profiles.plan (guard trigger)
 *   P2  the service role CAN change plan (guard allows service role)
 *   N4  audit_log UPDATE is rejected (append-only trigger)
 *   N5  audit_log DELETE is rejected (append-only trigger)
 * Cleans up after itself. Exits non-zero if any assertion FAILs.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { loadDevVars, requireEnv } from "./_env";

loadDevVars();
const URL = requireEnv("SUPABASE_URL");
const ANON = requireEnv("SUPABASE_ANON_KEY");
const SERVICE = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const DB_URL = requireEnv("SUPABASE_DB_URL");

const PASSWORD = "Rls-Test-Pw-9f3K!x";
const results: { name: string; pass: boolean; detail: string }[] = [];

function assert(name: string, pass: boolean, detail: string) {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}

async function signInClient(email: string): Promise<SupabaseClient> {
  const c = createClient(URL, ANON, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`sign-in failed for ${email}: ${error.message}`);
  return c;
}

async function main() {
  const admin = createClient(URL, SERVICE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const sql = postgres(DB_URL, { max: 1, ssl: "require", onnotice: () => {} });

  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const emailA = `rls-a-${stamp}@example.com`;
  const emailB = `rls-b-${stamp}@example.com`;
  let userAId = "";
  let userBId = "";

  try {
    const { data: a, error: aErr } = await admin.auth.admin.createUser({
      email: emailA,
      password: PASSWORD,
      email_confirm: true,
    });
    if (aErr) throw new Error(`create A: ${aErr.message}`);
    userAId = a.user.id;

    const { data: b, error: bErr } = await admin.auth.admin.createUser({
      email: emailB,
      password: PASSWORD,
      email_confirm: true,
    });
    if (bErr) throw new Error(`create B: ${bErr.message}`);
    userBId = b.user.id;

    const clientA = await signInClient(emailA);
    const clientB = await signInClient(emailB);

    // P1 — A inserts and reads its own report.
    const { data: ins, error: insErr } = await clientA
      .from("reports")
      .insert({ owner_id: userAId, report_type: "blood", status: "queued" })
      .select()
      .single();
    assert(
      "P1 A inserts+reads own report",
      !insErr && !!ins?.id,
      insErr ? insErr.message : `report ${ins?.id}`,
    );
    const reportId = ins?.id as string | undefined;

    // N1 — B sees zero of A's reports.
    const { data: bView, error: bViewErr } = await clientB
      .from("reports")
      .select("*");
    assert(
      "N1 B sees zero of A's reports",
      !bViewErr && Array.isArray(bView) && bView.length === 0,
      bViewErr ? bViewErr.message : `rows visible to B: ${bView?.length}`,
    );

    // N2 — B cannot insert a report owned by A.
    const { error: xInsErr } = await clientB
      .from("reports")
      .insert({ owner_id: userAId, report_type: "blood", status: "queued" })
      .select();
    assert(
      "N2 B cannot insert report owned by A",
      !!xInsErr,
      xInsErr ? xInsErr.message : "insert unexpectedly succeeded",
    );

    // N3 — A cannot change its own plan (guard trigger).
    const { error: planErr } = await clientA
      .from("profiles")
      .update({ plan: "pro" })
      .eq("id", userAId)
      .select();
    assert(
      "N3 A cannot change own plan (guard)",
      !!planErr,
      planErr ? planErr.message : "plan update unexpectedly succeeded",
    );

    // P2 — service role CAN change plan.
    const { error: svcPlanErr } = await admin
      .from("profiles")
      .update({ plan: "pro" })
      .eq("id", userAId)
      .select();
    assert(
      "P2 service role can change plan",
      !svcPlanErr,
      svcPlanErr ? svcPlanErr.message : "service role set plan=pro",
    );

    // N4 / N5 — audit_log append-only trigger (tested in rolled-back txns so no
    // immortal residue is left behind).
    let updateBlocked = false;
    let updateMsg = "no error raised";
    try {
      await sql.begin(async (tx) => {
        const [row] = await tx`
          insert into public.audit_log (action, user_id)
          values ('rls_test', ${userAId}) returning id`;
        try {
          await tx`update public.audit_log set action = 'x' where id = ${row.id}`;
        } catch (e) {
          updateBlocked = /append-only/i.test((e as Error).message);
          updateMsg = (e as Error).message;
          throw e; // abort → rollback the insert
        }
      });
    } catch {
      /* rolled back */
    }
    assert("N4 audit_log UPDATE rejected", updateBlocked, updateMsg);

    let deleteBlocked = false;
    let deleteMsg = "no error raised";
    try {
      await sql.begin(async (tx) => {
        const [row] = await tx`
          insert into public.audit_log (action, user_id)
          values ('rls_test', ${userAId}) returning id`;
        try {
          await tx`delete from public.audit_log where id = ${row.id}`;
        } catch (e) {
          deleteBlocked = /append-only/i.test((e as Error).message);
          deleteMsg = (e as Error).message;
          throw e;
        }
      });
    } catch {
      /* rolled back */
    }
    assert("N5 audit_log DELETE rejected", deleteBlocked, deleteMsg);

    void reportId;
  } catch (err) {
    assert("harness", false, (err as Error).message);
  } finally {
    // Cleanup: deleting the auth users cascades profiles → reports → children.
    if (userAId) await admin.auth.admin.deleteUser(userAId).catch(() => {});
    if (userBId) await admin.auth.admin.deleteUser(userBId).catch(() => {});
    await sql.end();
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed}/${results.length} assertions passed`);
  if (passed !== results.length) process.exitCode = 1;
}

main();
