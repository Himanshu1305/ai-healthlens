/**
 * scripts/downgrade-sweep.ts — the scheduled subscription downgrade sweep.
 *
 * Reads every profile, plans the sweep with the pure `planDowngradeSweep`, and
 * downgrades ONLY the ids it returns (cancelled subscriptions whose paid period
 * has ended). Manual grants (unlimited/admin, and any `pro` with no
 * subscription_id) are protected — the founder can never be locked out.
 *
 * DEFAULTS TO DRY-RUN. Pass --apply to write. Idempotent: a second run finds
 * nothing to do. Data is NEVER deleted — only `plan` is set to 'free'.
 *
 *   npx tsx scripts/downgrade-sweep.ts            # dry-run
 *   npx tsx scripts/downgrade-sweep.ts --apply    # execute
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { planDowngradeSweep, type SweepRow } from "../lib/plans/downgrade";

loadDevVars();
const URL = requireEnv("SUPABASE_URL");
const SERVICE = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

async function main() {
  const apply = process.argv.includes("--apply");
  const sb = createClient(URL, SERVICE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await sb
    .from("profiles")
    .select("id, plan, subscription_id, subscription_status, subscription_current_period_end");
  if (error) {
    console.error("read profiles failed:", error.message);
    process.exitCode = 1;
    return;
  }

  const rows: SweepRow[] = (data ?? []).map((r) => ({
    id: r.id as string,
    plan: r.plan as string | null,
    subscriptionId: r.subscription_id as string | null,
    subscriptionStatus: r.subscription_status as string | null,
    currentPeriodEnd: r.subscription_current_period_end as string | null,
  }));

  const result = planDowngradeSweep(rows);
  console.log(`profiles scanned: ${rows.length}`);
  console.log(`to downgrade:     ${result.downgrade.length}`);
  console.log(`needs review:     ${result.review.length}${result.review.length ? " " + JSON.stringify(result.review) : ""}`);

  if (!apply) {
    console.log("\n(dry-run — pass --apply to write)");
    return;
  }

  let done = 0;
  for (const id of result.downgrade) {
    const { error: uErr } = await sb.from("profiles").update({ plan: "free" }).eq("id", id);
    if (uErr) {
      console.error(`downgrade ${id} failed:`, uErr.message);
      continue;
    }
    await sb.from("audit_log").insert({
      user_id: id,
      action: "subscription_downgraded",
      table_name: "profiles",
      target_id: id,
      metadata: { reason: "paid_period_ended" },
    });
    done += 1;
  }
  console.log(`\n✅ downgraded ${done}/${result.downgrade.length}`);
}

main();
