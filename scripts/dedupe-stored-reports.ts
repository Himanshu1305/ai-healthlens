/**
 * scripts/dedupe-stored-reports.ts — one-off, idempotent repair that REMOVES the
 * duplicate report_parameters rows left in reports processed before the pipeline
 * dedup existed (BUG 2). The Phase-1 backfill fixed flags only; it never deleted
 * the extra rows.
 *
 * SAFETY:
 *   - DEFAULTS TO --dry-run. A destructive run requires an explicit --apply flag.
 *   - Uses the SAME identity + winner + merge rule as the live pipeline via
 *     lib/pipeline/stored-dedup.ts (which imports lib/pipeline/dedupe.ts). No
 *     rule is reimplemented here.
 *   - Deletes ONLY from report_parameters. Never touches reports, analyses,
 *     ocr_snapshots, usage_events or audit_log rows (it only APPENDS one
 *     audit_log entry recording the maintenance action).
 *   - Merges the loser's fields into the surviving row BEFORE deleting the loser.
 *   - Idempotent: a second run deletes 0 rows.
 *
 *   tsx scripts/dedupe-stored-reports.ts            # dry-run (no writes)
 *   tsx scripts/dedupe-stored-reports.ts --apply    # remove duplicates
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { planStoredDedup, type StoredRow } from "@/lib/pipeline/stored-dedup";

loadDevVars();
const SUPABASE_URL = requireEnv("SUPABASE_URL");
const SERVICE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const APPLY = process.argv.includes("--apply") || process.argv.includes("--no-dry-run");

const SELECT =
  "id, report_id, parameter_id, raw_name, canonical_value, unit, ref_low, ref_high, ref_source, flag, extraction_confidence, source_location, quality_flags, created_at";

async function main() {
  const sb = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Paginate — Supabase caps a select at 1000 rows by default.
  const rows: StoredRow[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from("report_parameters")
      .select(SELECT)
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as StoredRow[];
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }

  const plan = planStoredDedup(rows);
  const affectedReports = Object.keys(plan.byReport);

  console.log("── dedupe-stored-reports ──────────────────────");
  console.log(`mode:                  ${APPLY ? "APPLY (writing)" : "DRY-RUN (no writes)"}`);
  console.log(`report_parameters rows scanned: ${plan.scanned}`);
  console.log(`reports scanned:               ${plan.reports}`);
  console.log(`reports with duplicates:       ${affectedReports.length}`);
  console.log(`duplicate rows to delete:      ${plan.deletes.length}`);
  console.log(`surviving rows to merge-update: ${plan.updates.length}`);
  for (const rid of affectedReports) {
    const c = plan.byReport[rid];
    console.log(`  report ${rid}: ${c.before} → ${c.after} rows (deleted ${c.deleted})`);
  }
  for (const d of plan.deletes) {
    console.log(`  DELETE ${d.id} ("${d.raw_name}") — keeping ${d.keptId} [report ${d.report_id}]`);
  }
  for (const u of plan.updates) {
    console.log(`  MERGE-UPDATE ${u.id}: ${JSON.stringify(u.fields)} [report ${u.report_id}]`);
  }

  if (plan.deletes.length === 0 && plan.updates.length === 0) {
    console.log("nothing to change (already deduplicated / idempotent).");
    return;
  }

  if (!APPLY) {
    console.log("DRY-RUN — no rows written. Re-run with --apply to commit.");
    return;
  }

  // 1) Merge winners FIRST (so a field the loser held is preserved before delete).
  let merged = 0;
  for (const u of plan.updates) {
    const { error } = await sb.from("report_parameters").update(u.fields).eq("id", u.id);
    if (error) {
      console.error(`merge-update ${u.id} failed: ${error.message}`);
      continue;
    }
    merged++;
  }

  // 2) Delete the losers (report_parameters ONLY).
  let deleted = 0;
  for (const d of plan.deletes) {
    const { error } = await sb.from("report_parameters").delete().eq("id", d.id);
    if (error) {
      console.error(`delete ${d.id} failed: ${error.message}`);
      continue;
    }
    deleted++;
  }

  // 3) Append ONE audit_log entry recording the maintenance action.
  const { error: auditErr } = await sb.from("audit_log").insert({
    action: "stored_duplicates_removed",
    table_name: "report_parameters",
    target_id: null,
    metadata: {
      script: "dedupe-stored-reports",
      rows_deleted: deleted,
      rows_merged: merged,
      reports_affected: affectedReports.length,
      report_ids: affectedReports,
    },
  });
  if (auditErr) console.error(`audit_log insert failed: ${auditErr.message}`);

  console.log(
    `APPLIED — merged ${merged} surviving rows, deleted ${deleted} duplicate rows` +
      `${auditErr ? " (audit_log entry FAILED)" : ", audit_log entry written"}.`,
  );
}

main().catch((e) => {
  console.error("dedupe-stored-reports failed:", (e as Error).message);
  process.exitCode = 1;
});
