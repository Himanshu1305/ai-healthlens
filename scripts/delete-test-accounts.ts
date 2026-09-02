/**
 * scripts/delete-test-accounts.ts — CLEANUP Task 1. Delete the eight test accounts
 * Claude Code sessions created in the live database while running tests.
 *
 * Dry-run by DEFAULT (prints what WOULD be deleted). Set DRY_RUN=false to execute.
 *   node --env-file=.dev.vars scripts/delete-test-accounts.ts            # dry-run
 *   DRY_RUN=false node --env-file=.dev.vars scripts/delete-test-accounts.ts
 *
 * SAFETY (C1): each account is deleted ONLY if it has ZERO invoices (a real GST
 * record). Account deletion preserves invoice + payment rows via ON DELETE SET
 * NULL, so no financial row is ever removed — we count the totals before + after
 * and assert they are unchanged. NEVER deletes a founder account.
 */
import { createClient } from "@supabase/supabase-js";

const DRY_RUN = process.env.DRY_RUN !== "false";

const EMAILS = [
  "repro-1788323789372@example.com",
  "repro-1788323763766@example.com",
  "repro-1788323733400@example.com",
  "repro-1788323705227@example.com",
  "fixes4-del-1788236998100-418367@example.com",
  "fixes4-del-1788236981660-918246@example.com",
  "fixes4-del-1788236906168-504650@example.com",
  "fixes4-del-1788236890074-408928@example.com",
];
const NEVER_DELETE = new Set([
  "usdvisionai@gmail.com",
  "hdixit@rediffmail.com",
  "himanshu1305@gmail.com",
]);

const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function total(table: string): Promise<number> {
  const { count } = await sb.from(table).select("id", { count: "exact", head: true });
  return count ?? 0;
}

async function main() {
  console.log(`\n=== delete-test-accounts (${DRY_RUN ? "DRY RUN" : "EXECUTE"}) ===`);
  const invBefore = await total("invoices");
  const payBefore = await total("payments");
  console.log(`Financial rows BEFORE: invoices=${invBefore} payments=${payBefore}`);

  const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
  const users = data?.users ?? [];

  for (const email of EMAILS) {
    if (NEVER_DELETE.has(email)) { console.log(`SKIP (founder): ${email}`); continue; }
    const u = users.find((x) => x.email === email);
    if (!u) { console.log(`not found (already gone): ${email}`); continue; }
    const { count: inv } = await sb.from("invoices").select("id", { count: "exact", head: true }).eq("user_id", u.id);
    const { count: pay } = await sb.from("payments").select("id", { count: "exact", head: true }).eq("user_id", u.id);
    if ((inv ?? 0) > 0) {
      console.log(`STOP — ${email} has ${inv} INVOICE(s) (real GST record); NOT deleting.`);
      continue;
    }
    const note = (pay ?? 0) > 0 ? ` (has ${pay} pay_del_* test-seed payment, preserved via SET NULL)` : "";
    if (DRY_RUN) {
      console.log(`WOULD DELETE ${u.id} ${email}${note}`);
    } else {
      const { error } = await sb.auth.admin.deleteUser(u.id);
      console.log(error ? `ERROR deleting ${email}: ${error.message}` : `DELETED ${u.id} ${email}${note}`);
    }
  }

  const invAfter = await total("invoices");
  const payAfter = await total("payments");
  console.log(`Financial rows AFTER:  invoices=${invAfter} payments=${payAfter}`);
  console.log(
    invAfter === invBefore && payAfter === payBefore
      ? "✅ no invoice/payment row removed"
      : "❌ FINANCIAL ROW COUNT CHANGED — investigate",
  );
}

main();
