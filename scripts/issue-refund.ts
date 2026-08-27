/**
 * scripts/issue-refund.ts — the OPERATOR refund tool (not a user-facing route).
 * The published policy says refund requests are reviewed, so refunds are manual
 * and deliberate. There is NO self-serve refund button (8B.3).
 *
 *   npx tsx scripts/issue-refund.ts <payment_id> [--reason "..."] [--amount <major>] [--apply]
 *
 * Defaults to --dry-run (writes nothing). Idempotent: refunding the same payment
 * twice issues exactly ONE credit note (issue_credit_note is keyed on payment_id).
 */
import { createClient } from "@supabase/supabase-js";
import { loadDevVars, requireEnv } from "./_env";
import { razorpayEnvFromProcess } from "../lib/payments/razorpay";
import { buildCreditNotePayload, type OriginalInvoice } from "../lib/invoices/credit-note";
import { type InvoiceRow } from "../lib/invoices/template";
import { renderInvoicePdf, invoiceFilename } from "../lib/invoices/render";
import { render as renderCreditNoteEmail } from "../lib/email/templates/credit-note";
import { send } from "../lib/email/send";
import { brand } from "../lib/brand";
import { formatMinor, type Currency } from "../lib/pricing";

loadDevVars();
const URL = requireEnv("SUPABASE_URL");
const SERVICE = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const paymentId = process.argv[2];
  if (!paymentId || paymentId.startsWith("--")) {
    console.error('usage: tsx scripts/issue-refund.ts <payment_id> [--reason "..."] [--amount <major>] [--apply]');
    process.exitCode = 1;
    return;
  }
  const apply = process.argv.includes("--apply");
  const reason = arg("--reason") ?? null;
  const amountMajor = arg("--amount") ? Number(arg("--amount")) : undefined;

  const sb = createClient(URL, SERVICE, { auth: { autoRefreshToken: false, persistSession: false } });

  // Idempotency: if a credit note already exists for this payment, do nothing.
  const { data: existing } = await sb
    .from("credit_notes")
    .select("credit_note_no")
    .eq("payment_id", paymentId)
    .maybeSingle();
  if (existing) {
    console.log(`Already refunded — credit note ${existing.credit_note_no} exists. No-op.`);
    return;
  }

  const { data: inv } = await sb
    .from("invoices")
    .select("*")
    .eq("payment_id", paymentId)
    .maybeSingle();
  if (!inv) {
    console.error(`No invoice found for payment ${paymentId}. Cannot issue a credit note.`);
    process.exitCode = 1;
    return;
  }

  const payload = buildCreditNotePayload(inv as unknown as OriginalInvoice, {
    amount: amountMajor,
    reason,
  });

  console.log(`Payment:   ${paymentId}`);
  console.log(`Invoice:   ${inv.invoice_no} (${inv.currency} ${inv.gross_amount})`);
  console.log(`Refund:    ${inv.currency} ${payload.gross}${amountMajor ? " (partial)" : " (full)"}`);
  console.log(`Reason:    ${reason ?? "(none)"}`);

  if (!apply) {
    console.log("\n(dry-run — pass --apply to call Razorpay + issue the credit note)");
    return;
  }

  // 1. Razorpay refund (smallest unit).
  const env = razorpayEnvFromProcess();
  if (!env.keyId || !env.keySecret) {
    console.error("RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not set — cannot refund.");
    process.exitCode = 1;
    return;
  }
  const minor = Math.round(Number(payload.gross) * 100);
  const auth = Buffer.from(`${env.keyId}:${env.keySecret}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: minor, notes: { reason: reason ?? "" } }),
  }).catch((e: Error) => {
    console.error("Razorpay refund error:", e.message);
    return null;
  });
  if (!res || !res.ok) {
    console.error(`Razorpay refund failed${res ? ` (${res.status})` : ""}.`);
    process.exitCode = 1;
    return;
  }

  // 2. Credit note through the atomic, idempotent RPC.
  const { data: cn, error } = await sb.rpc("issue_credit_note", { p: payload });
  if (error) {
    console.error("issue_credit_note failed:", error.message);
    process.exitCode = 1;
    return;
  }
  const note = cn as unknown as InvoiceRow & { credit_note_no: string };
  const creditNoteNo = note.credit_note_no;
  console.log(`\n✅ Refunded. Credit note ${creditNoteNo} issued.`);

  // 3. Email the customer the credit-note PDF (best-effort).
  try {
    const { data: userRes } = await sb.auth.admin.getUserById(inv.user_id as string);
    const to = userRes?.user?.email ?? null;
    if (to) {
      const rendered = await renderInvoicePdf({ ...note, invoice_no: creditNoteNo, docLabel: "CREDIT NOTE" });
      const email = renderCreditNoteEmail({
        brand: brand.name,
        appUrl: brand.deployedUrl,
        email: to,
        amountLabel: formatMinor(inv.currency as Currency, minor),
        creditNoteNo,
        originalInvoiceNo: inv.invoice_no as string,
      });
      await send({
        to,
        subject: email.subject,
        html: email.html,
        template: "credit-note",
        attachments: rendered.ok ? [{ filename: invoiceFilename(creditNoteNo), content: rendered.bytes }] : undefined,
      });
      console.log(`   Credit-note email ${rendered.ok ? "sent with PDF" : "sent (PDF will follow)"}.`);
    }
  } catch (e) {
    console.error("credit-note email failed (non-fatal):", (e as Error).message);
  }
}

main();
