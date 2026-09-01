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
import { render as renderProWelcome } from "@/lib/email/templates/pro-welcome";
import { render as renderRenewal } from "@/lib/email/templates/subscription-renewal";
import { send } from "@/lib/email/send";
import { brand } from "@/lib/brand";
import { decryptName } from "@/lib/profile/name";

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

  // The account email appears in BILLED TO (display only — injected at render
  // time, never stored on the tax row).
  const inv = { ...(invoice as Record<string, unknown>), buyer_email: to } as unknown as InvoiceRow;
  const rendered = await renderInvoicePdf(inv);

  const name = decryptName(profile?.display_name as string | null | undefined);
  // First payment → Pro welcome (features + invoice). Renewal → the shorter
  // renewal email (invoice only, no feature re-sell). `isRenewal` is set by the
  // caller: the verify route (checkout) is always a first payment; the webhook
  // subscription.charged path is a recurring renewal (the first cycle arrives
  // there already_processed, so it never double-sends).
  const productLabel =
    ctx.product === "lifetime" ? "ReadMyReport Founding Lifetime" : "ReadMyReport Pro";
  const email = ctx.isRenewal
    ? renderRenewal({
        brand: brand.name,
        appUrl: brand.deployedUrl,
        name,
        email: to,
        invoiceNo: ctx.invoiceNo,
        invoiceFollows: !rendered.ok,
      })
    : renderProWelcome({
        brand: brand.name,
        appUrl: brand.deployedUrl,
        name,
        email: to,
        productLabel,
        invoiceNo: ctx.invoiceNo,
        invoiceFollows: !rendered.ok,
      });

  await send({
    to,
    subject: email.subject,
    html: email.html,
    template: ctx.isRenewal ? "subscription-renewal" : "pro-welcome",
    attachments: rendered.ok
      ? [{ filename: invoiceFilename(ctx.invoiceNo), content: rendered.bytes }]
      : undefined,
  });
}
