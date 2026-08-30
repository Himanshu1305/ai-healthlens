/**
 * scripts/cleanup-stale-lab-names.ts — one-off, idempotent repair for reports
 * whose stored `lab_name` is a PACKAGE/panel name captured before the FIXES2
 * extractor fix deployed (finding 3, e.g. "MDx Joints & Bones Wellness").
 *
 * Nulls ONLY values matching the package-name pattern (planLabNameCleanup, which
 * reuses the LIVE extractor's looksLikePackageName rule) → the card then shows
 * the honest "Lab not identified" instead of a wrong lab. A legitimate lab name
 * is never touched. Touches ONLY the `lab_name` column; writes one audit_log
 * entry per change. Idempotent: once nulled, nothing matches on a re-run.
 *
 * DEFAULTS TO DRY-RUN.
 *
 *   tsx scripts/cleanup-stale-lab-names.ts          # dry-run (no writes)
 *   tsx scripts/cleanup-stale-lab-names.ts --apply  # write the nulls
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import {
  planLabNameCleanup,
  type LabNameRow,
} from "@/lib/pipeline/lab-name-cleanup";

loadDevVars();
const SUPABASE_URL = requireEnv("SUPABASE_URL");
const SERVICE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const APPLY =
  process.argv.includes("--apply") || process.argv.includes("--no-dry-run");

async function main() {
  const sb = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await sb
    .from("reports")
    .select("id, lab_name")
    .not("lab_name", "is", null);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as LabNameRow[];

  const plan = planLabNameCleanup(rows);

  console.log("── cleanup-stale-lab-names ────────────────────");
  console.log(`mode:                 ${APPLY ? "APPLY (writing)" : "DRY-RUN (no writes)"}`);
  console.log(`reports with a lab:   ${plan.scanned}`);
  console.log(`  → null (package name): ${plan.changes.length}`);
  console.log(`  → kept (real lab):     ${plan.kept}`);
  for (const c of plan.changes) {
    console.log(`    ${c.id}: ${JSON.stringify(c.from)} → null`);
  }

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
      .from("reports")
      .update({ lab_name: null }) // LAB_NAME COLUMN ONLY
      .eq("id", c.id);
    if (uErr) {
      console.error(`update ${c.id} failed: ${uErr.message}`);
      continue;
    }
    updated++;
    await sb.from("audit_log").insert({
      action: "lab_name_cleaned",
      table_name: "reports",
      target_id: c.id,
      metadata: { from: c.from, to: null, reason: "package_name_pattern" },
    });
  }
  console.log(`APPLIED — nulled ${updated} lab_name values (lab_name column only).`);
}

main().catch((e) => {
  console.error("cleanup failed:", (e as Error).message);
  process.exitCode = 1;
});
