import { baseTemplate } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Credit note (refund). Sole caller: scripts/issue-refund.ts. States the amount
 * credited and attaches the GST credit-note PDF. Calm and factual.
 */
export interface CreditNoteEmailData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
  amountLabel: string;
  creditNoteNo: string;
  originalInvoiceNo: string;
}

export function render(d: CreditNoteEmailData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Your ${d.brand} refund — ${d.amountLabel}`;
  const body = `
    <p>Hi ${name},</p>
    <p>We've processed your refund of <strong>${escapeHtml(d.amountLabel)}</strong>.</p>
    <p>Your GST credit note <strong>${escapeHtml(d.creditNoteNo)}</strong> (against invoice
    ${escapeHtml(d.originalInvoiceNo)}) is attached as a PDF for your records. The amount
    should reach your original payment method within a few working days.</p>
    <p style="color:#5B6673;font-size:13px;">If anything looks off, just reply to this email.</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
