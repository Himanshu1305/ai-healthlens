/**
 * lib/invoices/deliver.ts — render the invoice PDF and send the ONE customer
 * payment email carrying it. Called from BOTH the verify route (immediate, with
 * authoritative session attribution) and the Razorpay webhook (the backstop).
 *
 * FIXES6 — the founder's payment produced an ORPHANED invoice (user_id=null):
 * a reconcile webhook event granted before subscription.activated wrote
 * profiles.subscription_id, so attribution couldn't resolve, and the old silent
 * `if (!to || !invoice) return` swallowed the whole delivery — no email, no log.
 * Three things change here:
 *
 *  1. IDEMPOTENT. Guarded on an append-only `email_payment_invoice` marker keyed
 *     by invoice_no, so verify + the webhook + Razorpay's retries send EXACTLY
 *     ONE email. Verify is the primary owner (it has the session); the webhook is
 *     the backstop. Whichever attributes first sends; the other logs a skip.
 *  2. ATTRIBUTION REPAIR. If the invoice/payment row was orphaned (user_id=null)
 *     and we now know the payer (verify's session), backfill it before sending —
 *     otherwise the GST invoice's BILLED-TO and the recipient stay empty.
 *  3. LOUD. Every exit logs with the greppable `[deliver]` prefix (E2). A silent
 *     skip is indistinguishable from a silent failure — that is what hid this.
 *
 * Still fire-and-forget from the callers: a failure here NEVER fails the payment
 * or changes the grant. If the PDF cannot be built we send the email WITHOUT an
 * attachment, saying the invoice will follow — never HTML masquerading as a PDF.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DeliverCtx } from "@/lib/payments/verify-handler";
import { renderInvoicePdf, invoiceFilename } from "@/lib/invoices/render";
import type { InvoiceRow } from "@/lib/invoices/template";
import { render as renderProWelcome } from "@/lib/email/templates/pro-welcome";
import { render as renderRenewal } from "@/lib/email/templates/subscription-renewal";
import { send } from "@/lib/email/send";
import { brand } from "@/lib/brand";
import { decryptName } from "@/lib/profile/name";

export async function deliverPaymentInvoice(
  service: SupabaseClient,
  ctx: DeliverCtx,
): Promise<void> {
  // 1. At-most-once across verify + webhook + Razorpay retries, keyed on the
  //    invoice number (the one immutable identifier both paths share).
  const { data: alreadyEmailed } = await service
    .from("audit_log")
    .select("id")
    .eq("action", "email_payment_invoice")
    .contains("metadata", { invoice_no: ctx.invoiceNo })
    .limit(1);
  if (alreadyEmailed && alreadyEmailed.length) {
    console.log(`[deliver] skip already-emailed invoice=${ctx.invoiceNo}`);
    return;
  }

  const { data: invoice } = await service
    .from("invoices")
    .select("*")
    .eq("invoice_no", ctx.invoiceNo)
    .maybeSingle();
  if (!invoice) {
    console.error(`[deliver] no invoice row for ${ctx.invoiceNo} — cannot email`);
    return;
  }

  const inv = invoice as Record<string, unknown>;
  // The authoritative payer: the session (ctx.userId) wins over a possibly-null
  // stored value (the orphaned-invoice case).
  const userId = ctx.userId ?? (inv.user_id as string | null) ?? null;
  if (!userId) {
    console.error(`[deliver] invoice ${ctx.invoiceNo} has no user (orphaned) and no session userId — cannot email; invoice is still downloadable from Settings`);
    return;
  }

  const [{ data: userRes }, { data: profile }] = await Promise.all([
    service.auth.admin.getUserById(userId),
    service.from("profiles").select("display_name, buyer_country, buyer_state, buyer_state_code").eq("id", userId).maybeSingle(),
  ]);
  const to = userRes?.user?.email ?? null;
  if (!to) {
    console.error(`[deliver] user ${userId} has no email — cannot send invoice ${ctx.invoiceNo}`);
    return;
  }
  const prof = profile as {
    display_name?: string | null;
    buyer_country?: string | null;
    buyer_state?: string | null;
    buyer_state_code?: string | null;
  } | null;
  const name = decryptName(prof?.display_name);

  // 2. Repair an orphaned invoice/payment so BILLED-TO and reporting are correct.
  if (!inv.user_id) {
    const patch = {
      user_id: userId,
      buyer_name: (inv.buyer_name as string | null) ?? name ?? null,
      buyer_country: (inv.buyer_country as string | null) ?? prof?.buyer_country ?? null,
      buyer_state: (inv.buyer_state as string | null) ?? prof?.buyer_state ?? null,
      buyer_state_code: (inv.buyer_state_code as string | null) ?? prof?.buyer_state_code ?? null,
    };
    await service.from("invoices").update(patch).eq("invoice_no", ctx.invoiceNo);
    if (inv.payment_id) {
      await service.from("payments").update({ user_id: userId }).eq("razorpay_payment_id", inv.payment_id as string);
    }
    Object.assign(inv, patch);
    console.log(`[deliver] repaired orphaned attribution for invoice=${ctx.invoiceNo} user=${userId}`);
  }

  // Render from the (now-attributed) stored row; buyer_email is display-only.
  const row = { ...inv, buyer_email: to } as unknown as InvoiceRow;
  const rendered = await renderInvoicePdf(row);
  if (!rendered.ok) {
    console.error(`[deliver] PDF render failed for ${ctx.invoiceNo} — sending email WITHOUT attachment (invoice will follow)`);
  }

  // 3. First payment → Pro welcome (features + invoice). Renewal → the shorter
  //    renewal email. Determined from the DATA, not a caller hint: if an earlier
  //    invoice exists for this subscription, this is a renewal. This keeps the
  //    webhook from sending a renewal email for a first charge it wins the race
  //    for (the old hardcoded isRenewal:true bug).
  const isRenewal = await isRenewalCharge(service, inv, ctx);
  const productLabel = ctx.product === "lifetime" ? "ReadMyReport Founding Lifetime" : "ReadMyReport Pro";
  const email = isRenewal
    ? renderRenewal({ brand: brand.name, appUrl: brand.deployedUrl, name, email: to, invoiceNo: ctx.invoiceNo, invoiceFollows: !rendered.ok })
    : renderProWelcome({ brand: brand.name, appUrl: brand.deployedUrl, name, email: to, productLabel, invoiceNo: ctx.invoiceNo, invoiceFollows: !rendered.ok });

  const result = await send({
    to,
    subject: email.subject,
    html: email.html,
    template: isRenewal ? "subscription-renewal" : "pro-welcome",
    attachments: rendered.ok ? [{ filename: invoiceFilename(ctx.invoiceNo), content: rendered.bytes }] : undefined,
  });

  if (result.success) {
    // Record the marker only AFTER a successful send, so a transient failure
    // retries on the next path/retry rather than being blocked forever.
    await service.from("audit_log").insert({
      user_id: userId,
      action: "email_payment_invoice",
      table_name: "invoices",
      target_id: userId,
      metadata: { invoice_no: ctx.invoiceNo, template: isRenewal ? "subscription-renewal" : "pro-welcome", attached: rendered.ok },
    });
    console.log(`[deliver] sent ${isRenewal ? "subscription-renewal" : "pro-welcome"} invoice=${ctx.invoiceNo} attached=${rendered.ok} user=${userId}`);
  } else {
    console.error(`[deliver] send FAILED for invoice=${ctx.invoiceNo} user=${userId} — no marker, will retry on the next path/retry`);
  }
}

/**
 * A charge is a renewal if an EARLIER invoice already exists for the same
 * subscription. Lifetime/one-time products (no subscription_id) are never
 * renewals. This is authoritative regardless of which path (verify vs webhook)
 * delivers, so the correct template is chosen even under the race.
 */
async function isRenewalCharge(
  service: SupabaseClient,
  inv: Record<string, unknown>,
  ctx: DeliverCtx,
): Promise<boolean> {
  if (ctx.product === "lifetime") return false;
  const subId = inv.subscription_id as string | null;
  if (!subId) return ctx.isRenewal; // no subscription context → trust the caller
  const { count } = await service
    .from("invoices")
    .select("invoice_no", { count: "exact", head: true })
    .eq("subscription_id", subId)
    .neq("invoice_no", ctx.invoiceNo);
  return (count ?? 0) > 0;
}
