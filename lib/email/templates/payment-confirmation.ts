import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Payment confirmation + invoice. Sent from `deliverPaymentInvoice` (the single
 * live caller — verify route + subscription.charged both go through it). States
 * what was bought, the amount, the date. The invoice PDF is attached by the
 * sender; if it could not be generated, `invoiceFollows` is set and we say so
 * plainly. Calm and factual — no medical claims, no urgency.
 */
export interface PaymentConfirmationData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
  productLabel: string; // "ReadMyReport Pro" | "ReadMyReport Founding Lifetime"
  amountLabel: string; // "₹199" / "$99"
  dateLabel: string; // dd/mm/yyyy
  invoiceNo: string;
  invoiceFollows?: boolean; // true when the PDF could not be generated yet
}

export function render(d: PaymentConfirmationData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const product = escapeHtml(d.productLabel);
  const subject = `Your ${d.brand} payment — ${d.amountLabel}`;
  const invoiceLine = d.invoiceFollows
    ? `<p>Your tax invoice <strong>${escapeHtml(d.invoiceNo)}</strong> is being prepared and will follow shortly by email.</p>`
    : `<p>Your tax invoice <strong>${escapeHtml(d.invoiceNo)}</strong> is attached to this email as a PDF.</p>`;
  const body = `
    <p>Hi ${name},</p>
    <p>Thank you — your payment for <strong>${product}</strong> went through.</p>
    <table style="font-size:14px;margin:12px 0;">
      <tr><td style="padding:2px 12px 2px 0;color:#5B6673;">Amount</td><td>${escapeHtml(d.amountLabel)}</td></tr>
      <tr><td style="padding:2px 12px 2px 0;color:#5B6673;">Date</td><td>${escapeHtml(d.dateLabel)}</td></tr>
      <tr><td style="padding:2px 12px 2px 0;color:#5B6673;">Invoice</td><td>${escapeHtml(d.invoiceNo)}</td></tr>
    </table>
    ${invoiceLine}
    <p style="margin:24px 0;">${ctaButton("Go to your dashboard", `${d.appUrl}/dashboard`)}</p>
    <p style="color:#5B6673;font-size:13px;">You can download this and past invoices anytime from your Settings page.</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
