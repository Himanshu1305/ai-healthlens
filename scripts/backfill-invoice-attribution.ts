/**
 * scripts/backfill-invoice-attribution.ts — attribute orphaned invoices/payments
 * to the user who paid (FIXES4 Phase 1.4).
 *
 * The invoice-orphaning bug left `user_id` (and buyer fields) null on invoices/
 * payments created by a per-charge reconcile webhook whose Razorpay entities
 * carried no notes. This links each orphaned invoice to its paying profile and
 * fills the buyer fields FROM THE PROFILE — the real place of supply and the real
 * (decrypted) display name. It NEVER invents a buyer name: if the profile has no
 * name or no place of supply, those fields are left null and reported.
 *
 * ATTRIBUTION IS DELIBERATELY CONSERVATIVE. An orphaned invoice is matched to a
 * profile ONLY when the pairing is unambiguous — exactly one orphaned invoice and
 * exactly one paying profile (a real subscription). Anything ambiguous is skipped
 * and reported for manual review, never guessed.
 *
 * DEFAULTS TO DRY-RUN. Pass --apply to write. Idempotent: a second run finds
 * nothing to do. Invoices/payments are never deleted — only attribution filled.
 *
 *   npx tsx scripts/backfill-invoice-attribution.ts            # dry-run
 *   npx tsx scripts/backfill-invoice-attribution.ts --apply    # execute
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { decryptName } from "../lib/profile/name";

loadDevVars();
const URL = requireEnv("SUPABASE_URL");
const SERVICE = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

interface Invoice {
  id: string;
  invoice_no: string;
  user_id: string | null;
  payment_id: string | null;
  subscription_id: string | null;
  buyer_name: string | null;
  buyer_country: string | null;
  buyer_state: string | null;
  buyer_state_code: string | null;
}

interface Profile {
  id: string;
  display_name: string | null;
  buyer_country: string | null;
  buyer_state: string | null;
  buyer_state_code: string | null;
  subscription_id: string | null;
  plan: string | null;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const sb = createClient(URL, SERVICE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: invoiceRows, error: invErr } = await sb
    .from("invoices")
    .select("id, invoice_no, user_id, payment_id, subscription_id, buyer_name, buyer_country, buyer_state, buyer_state_code")
    .is("user_id", null);
  if (invErr) {
    console.error("read invoices failed:", invErr.message);
    process.exitCode = 1;
    return;
  }
  const orphans = (invoiceRows ?? []) as Invoice[];
  console.log(`orphaned invoices (user_id null): ${orphans.length}`);
  if (orphans.length === 0) {
    console.log("nothing to backfill.");
    return;
  }

  // Candidate payers: profiles with a real subscription (a paid record).
  const { data: profRows } = await sb
    .from("profiles")
    .select("id, display_name, buyer_country, buyer_state, buyer_state_code, subscription_id, plan")
    .not("subscription_id", "is", null);
  const payers = (profRows ?? []) as Profile[];
  console.log(`paying profiles (subscription_id not null): ${payers.length}`);

  // Conservative 1:1 attribution only. Anything else → manual review.
  if (orphans.length !== 1 || payers.length !== 1) {
    console.log(
      "\n⚠️  Ambiguous — not exactly one orphaned invoice and one paying profile.",
    );
    console.log("Skipping all; attribute manually. Orphans:", orphans.map((o) => o.invoice_no));
    return;
  }

  const invoice = orphans[0];
  const payer = payers[0];
  const buyerName = decryptName(payer.display_name) || null; // real name, never invented

  const invoicePatch = {
    user_id: payer.id,
    subscription_id: invoice.subscription_id ?? payer.subscription_id ?? null,
    buyer_name: invoice.buyer_name ?? buyerName,
    buyer_country: invoice.buyer_country ?? payer.buyer_country ?? null,
    buyer_state: invoice.buyer_state ?? payer.buyer_state ?? null,
    buyer_state_code: invoice.buyer_state_code ?? payer.buyer_state_code ?? null,
  };

  console.log("\n— Plan —");
  console.log(`invoice ${invoice.invoice_no} → user ${payer.id}`);
  console.log(JSON.stringify(invoicePatch, null, 2));
  if (!buyerName) {
    console.log("NOTE: the profile has no display name → buyer_name left null (not invented).");
  }
  if (!invoicePatch.buyer_country) {
    console.log("NOTE: no place of supply on the profile → buyer_* left null.");
  }

  if (!apply) {
    console.log("\n(dry-run — pass --apply to write)");
    return;
  }

  const { error: upInv } = await sb.from("invoices").update(invoicePatch).eq("id", invoice.id);
  if (upInv) {
    console.error("invoice update failed:", upInv.message);
    process.exitCode = 1;
    return;
  }
  // The payment row shares the orphan — attribute it too (by payment_id).
  if (invoice.payment_id) {
    await sb
      .from("payments")
      .update({ user_id: payer.id, subscription_id: invoicePatch.subscription_id })
      .eq("razorpay_payment_id", invoice.payment_id);
  }
  console.log(`\n✅ backfilled ${invoice.invoice_no} → ${payer.id}`);
}

main();
