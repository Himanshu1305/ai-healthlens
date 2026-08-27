/**
 * scripts/backfill-null-plans.ts — backfill any NULL profiles.plan to 'free'.
 *
 * DRY-RUN BY DEFAULT — prints what it would change and writes nothing. Pass
 * --apply to actually write. Idempotent (a second run finds nothing). Touches
 * ONLY rows whose plan is NULL; never modifies a non-NULL plan.
 *
 *   tsx scripts/backfill-null-plans.ts            # dry run
 *   tsx scripts/backfill-null-plans.ts --apply    # write
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { planNullPlanBackfill } from "../lib/plans/backfill-null";

loadDevVars();
const URL = requireEnv("SUPABASE_URL");
const SERVICE = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const APPLY = process.argv.includes("--apply");

async function main() {
  const admin = createClient(URL, SERVICE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await admin.from("profiles").select("id, plan");
  if (error) {
    console.error("query failed:", error.message);
    process.exitCode = 1;
    return;
  }

  const plan = planNullPlanBackfill(data ?? []);
  console.log(
    `profiles scanned: ${(data ?? []).length}  null-plan rows: ${plan.toUpdate.length}  unchanged: ${plan.unchanged}`,
  );

  if (plan.toUpdate.length === 0) {
    console.log("nothing to backfill ✅");
    return;
  }

  if (!APPLY) {
    console.log("DRY RUN — would set plan='free' for:", plan.toUpdate);
    console.log("re-run with --apply to write.");
    return;
  }

  const { error: upErr } = await admin
    .from("profiles")
    .update({ plan: "free" })
    .in("id", plan.toUpdate)
    .is("plan", null);
  if (upErr) {
    console.error("backfill write failed:", upErr.message);
    process.exitCode = 1;
    return;
  }
  console.log(`backfilled ${plan.toUpdate.length} row(s) to 'free' ✅`);
}

main();
