/**
 * scripts/backfill-invoice-user.ts — CLEANUP Task 3.
 *
 * Invoice RMR/26-27/0002 (payment pay_TWgmPjDUM6pcWr) was issued to
 * hdixit@rediffmail.com but its user_id is orphaned (the account was
 * re-created). This backfills ONLY user_id to that account's current id.
 *
 * C6: this is a real GST invoice — NEVER delete it. Change nothing but user_id.
 * The amounts, tax mode and payment_id are correct as-is (asserted before/after).
 *
 * Dry-run by default. Apply with DRY_RUN=false.
 *
 *   node --env-file=.dev.vars --import tsx scripts/backfill-invoice-user.ts
 *   DRY_RUN=false node --env-file=.dev.vars --import tsx scripts/backfill-invoice-user.ts
 */
import { createClient } from "@supabase/supabase-js";

const DRY_RUN = process.env.DRY_RUN !== "false";
const INVOICE_NO = "RMR/26-27/0002";
const EMAIL = "hdixit@rediffmail.com";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

// Every column except user_id — must be byte-identical before and after.
function fingerprint(row: Record<string, unknown>): Record<string, unknown> {
  const rest = { ...row };
  delete rest.user_id;
  return rest;
}

async function main() {
  console.log(`\n=== Backfill ${INVOICE_NO} → ${EMAIL} (${DRY_RUN ? "DRY RUN" : "APPLY"}) ===\n`);

  // 3.1 — resolve the current account id.
  const { data: list, error: listErr } = await sb.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw listErr;
  const account = list.users.find((u) => u.email === EMAIL);
  if (!account) {
    console.error(`STOP — no account for ${EMAIL}. Nothing changed.`);
    process.exit(1);
  }
  console.log(`account id: ${account.id}`);

  // Load the invoice (all fields) — this is the row we must NOT otherwise touch.
  const { data: before, error: selErr } = await sb
    .from("invoices")
    .select("*")
    .eq("invoice_no", INVOICE_NO)
    .maybeSingle();
  if (selErr) throw selErr;
  if (!before) {
    console.error(`STOP — invoice ${INVOICE_NO} not found. Nothing changed.`);
    process.exit(1);
  }
  console.log(`current user_id: ${before.user_id ?? "(null)"}`);
  console.log(`payment_id: ${before.payment_id}  total: ${before.total ?? before.amount ?? "?"}`);

  if (before.user_id === account.id) {
    console.log("\nAlready backfilled — user_id matches. Nothing to do.");
    return;
  }

  if (DRY_RUN) {
    console.log(`\n[dry-run] would set user_id = ${account.id} (no other field touched).`);
    console.log("Re-run with DRY_RUN=false to apply.");
    return;
  }

  // 3.2 — update ONLY user_id.
  const { error: updErr } = await sb
    .from("invoices")
    .update({ user_id: account.id })
    .eq("invoice_no", INVOICE_NO);
  if (updErr) throw updErr;

  // Re-read and prove nothing else moved (C6).
  const { data: after, error: verErr } = await sb
    .from("invoices")
    .select("*")
    .eq("invoice_no", INVOICE_NO)
    .maybeSingle();
  if (verErr) throw verErr;
  if (!after) throw new Error("invoice vanished after update — ABORT");

  const fpBefore = JSON.stringify(fingerprint(before));
  const fpAfter = JSON.stringify(fingerprint(after));
  if (fpBefore !== fpAfter) {
    console.error("\nSTOP — a field other than user_id changed:");
    console.error("before:", fpBefore);
    console.error("after :", fpAfter);
    process.exit(1);
  }
  if (after.user_id !== account.id) throw new Error("user_id did not stick — ABORT");

  console.log(`\n✔ user_id set to ${account.id}; all other fields byte-identical.`);
  console.log(`✔ invoice ${INVOICE_NO} preserved (never deleted).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
