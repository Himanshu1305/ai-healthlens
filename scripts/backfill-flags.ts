/**
 * scripts/backfill-flags.ts — one-off, idempotent repair for reports processed
 * with the buggy flagging: flag='unparsed' on values that actually have a usable
 * printed range (BUG 1). Recomputes ONLY the `flag` column using the SAME frozen
 * flagging path the live pipeline now uses (planBackfill → flagFromBounds →
 * computeFlag). Never touches canonical_value / raw_value / ref_low / ref_high or
 * any other field.
 *
 * DEFAULTS TO DRY-RUN so it can never write by accident.
 *
 *   tsx scripts/backfill-flags.ts            # dry-run (no writes)
 *   tsx scripts/backfill-flags.ts --apply    # write the corrected flags
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { planBackfill, type BackfillRow } from "@/lib/pipeline/backfill";

loadDevVars();
const SUPABASE_URL = requireEnv("SUPABASE_URL");
const SERVICE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const APPLY = process.argv.includes("--apply") || process.argv.includes("--no-dry-run");

async function main() {
  const sb = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Every currently-unparsed row. The planner decides which have a usable range.
  const { data, error } = await sb
    .from("report_parameters")
    .select("id, canonical_value, ref_low, ref_high, flag")
    .eq("flag", "unparsed");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as BackfillRow[];

  const plan = planBackfill(rows);

  console.log("── backfill-flags ─────────────────────────────");
  console.log(`mode:                 ${APPLY ? "APPLY (writing)" : "DRY-RUN (no writes)"}`);
  console.log(`unparsed rows scanned: ${plan.scanned}`);
  console.log(`  → recompute to a real flag: ${plan.changes.length}`);
  console.log(`  → left unparsed (no usable range / 0-0 / non-numeric): ${plan.skipped}`);
  console.log(`  breakdown of new flags: ${JSON.stringify(plan.byFlag)}`);

  if (plan.changes.length === 0) {
    console.log("nothing to change (already correct / idempotent).");
    return;
  }

  if (!APPLY) {
    console.log("DRY-RUN — no rows written. Re-run with --apply to commit.");
    return;
  }

  let updated = 0;
  for (const c of plan.changes) {
    const { error: uErr } = await sb
      .from("report_parameters")
      .update({ flag: c.to }) // FLAG COLUMN ONLY
      .eq("id", c.id);
    if (uErr) {
      console.error(`update ${c.id} failed: ${uErr.message}`);
      continue;
    }
    updated++;
  }
  console.log(`APPLIED — updated ${updated} rows (flag column only).`);
}

main().catch((e) => {
  console.error("backfill failed:", (e as Error).message);
  process.exitCode = 1;
});
