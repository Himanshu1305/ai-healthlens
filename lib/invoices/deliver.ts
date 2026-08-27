/**
 * lib/invoices/deliver.ts — render the invoice PDF and send the payment
 * confirmation email with it attached. Called FIRE-AND-FORGET from the verify
 * route and the webhook (subscription.charged): a failure here NEVER fails the
 * payment or changes the grant.
 *
 * If the PDF cannot be generated (after the render's own retry), we send the
 * email WITHOUT an attachment and say the invoice will follow — we NEVER attach
 * HTML masquerading as a PDF (BornClock bug #4).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DeliverCtx } from "@/lib/payments/verify-handler";
import { renderInvoicePdf, invoiceFilename } from "@/lib/invoices/render";
import type { InvoiceRow } from "@/lib/invoices/template";
import { render as renderPaymentEmail } from "@/lib/email/templates/payment-confirmation";
import { send } from "@/lib/email/send";
import { brand } from "@/lib/brand";
import { formatMinor, type Currency } from "@/lib/pricing";
import { decryptName } from "@/lib/profile/name";

function fmtDate(iso: string): string {
  const p = iso.slice(0, 10).split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
}

export async function deliverPaymentInvoice(
  service: SupabaseClient,
  ctx: DeliverCtx,
): Promise<void> {
  if (!ctx.userId) return; // no account (deleted) → nothing to send

  const [{ data: userRes }, { data: invoice }, { data: profile }] = await Promise.all([
    service.auth.admin.getUserById(ctx.userId),
    service.from("invoices").select("*").eq("invoice_no", ctx.invoiceNo).maybeSingle(),
    service.from("profiles").select("display_name").eq("id", ctx.userId).maybeSingle(),
  ]);
  const to = userRes?.user?.email ?? null;
  if (!to || !invoice) return;

  const inv = invoice as unknown as InvoiceRow;
  const rendered = await renderInvoicePdf(inv);

  const productLabel =
    ctx.product === "lifetime" ? "ReadMyReport Founding Lifetime" : "ReadMyReport Pro";
  const email = renderPaymentEmail({
    brand: brand.name,
    appUrl: brand.deployedUrl,
    name: decryptName(profile?.display_name as string | null | undefined),
    email: to,
    productLabel,
    amountLabel: formatMinor((ctx.currency === "INR" ? "INR" : "USD") as Currency, ctx.amount),
    dateLabel: fmtDate(inv.created_at),
    invoiceNo: ctx.invoiceNo,
    invoiceFollows: !rendered.ok,
  });

  await send({
    to,
    subject: email.subject,
    html: email.html,
    template: "payment-confirmation",
    attachments: rendered.ok
      ? [{ filename: invoiceFilename(ctx.invoiceNo), content: rendered.bytes }]
      : undefined,
  });
}
