import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Subscription renewal email — fires when a recurring charge succeeds
 * (subscription.charged, cycle 2+), carrying that cycle's invoice PDF. Single
 * live caller: `deliverPaymentInvoice` (renewal branch). Copy is final
 * (BRANDING B3): SHORTER than the Pro welcome and does NOT re-sell features the
 * subscriber already has. If the invoice PDF could not be generated,
 * `invoiceFollows` is set and we say so plainly.
 */
export interface SubscriptionRenewalData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
  invoiceNo: string;
  invoiceFollows?: boolean;
}

export function render(d: SubscriptionRenewalData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Your ${d.brand} renewal — invoice ${d.invoiceNo}`;

  const invoiceLine = d.invoiceFollows
    ? `<p>Invoice <strong>${escapeHtml(d.invoiceNo)}</strong> is being prepared and will follow shortly by email.</p>`
    : `<p>Invoice <strong>${escapeHtml(d.invoiceNo)}</strong> is attached.</p>`;

  const body = `
    <p style="font-size:18px;font-weight:bold;margin:0 0 12px;">Your subscription renewed, ${name}.</p>
    ${invoiceLine}
    <p style="margin:16px 0;">You can cancel any time from your account settings. Cancelling stops future billing, and you keep access until the end of the period you've paid for.</p>
    <p style="margin:24px 0;">${ctaButton("Open ReadMyReport →", `${d.appUrl}/dashboard`)}</p>
  `;

  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
