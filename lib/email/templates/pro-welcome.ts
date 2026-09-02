import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Pro welcome email — fires on the FIRST successful payment and carries the
 * invoice PDF (attached by the sender, `deliverPaymentInvoice`, the single live
 * caller for a first payment). Copy is final (BRANDING B3). If the invoice PDF
 * could not be generated, `invoiceFollows` is set and we say so plainly — we
 * never attach HTML masquerading as a PDF. Calm and factual — no medical claims,
 * no urgency.
 */
export interface ProWelcomeData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
  productLabel: string; // "ReadMyReport Pro" | "ReadMyReport Founding Lifetime"
  invoiceNo: string;
  invoiceFollows?: boolean; // true when the PDF could not be generated yet
}

export function render(d: ProWelcomeData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const isLifetime = /lifetime/i.test(d.productLabel);
  const subject = isLifetime
    ? `Welcome to ${d.brand}, ${name} 🎉`
    : `Welcome to Pro, ${name} 🎉`;
  const heading = isLifetime ? `Welcome, ${name}.` : `Welcome to Pro, ${name}.`;

  const invoiceLine = d.invoiceFollows
    ? `<p>Your GST tax invoice <strong>${escapeHtml(d.invoiceNo)}</strong> is being prepared and will follow shortly by email.</p>`
    : `<p>Your GST tax invoice <strong>${escapeHtml(d.invoiceNo)}</strong> is attached as a PDF.</p>`;

  const body = `
    <p style="font-size:18px;font-weight:bold;margin:0 0 12px;">${heading} 🎉</p>
    <p style="margin:0 0 16px;">Thank you — it genuinely matters to a small product like this one.</p>
    <p style="margin:0 0 8px;font-weight:bold;">Here's everything that's now yours:</p>
    <table role="presentation" style="border-collapse:collapse;margin:0 0 8px;">
      <tr><td style="padding:4px 0;vertical-align:top;">🧠 <strong>A reading of your whole report</strong> — what the results say together, not one at a time</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">💬 <strong>Questions worth a doctor's time</strong> — drawn from how your results relate</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">🤖 <strong>Your personal health agent</strong> — ask about diet and lifestyle, grounded in your actual results</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">📄 <strong>A sheet for your appointment</strong> — print it or show it on your phone</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">📈 <strong>Unlimited reports</strong> — track as long as you need</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">👨‍👩‍👧 <strong>Family profiles</strong> — up to 4 people</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">🔔 <strong>Retest reminders</strong> — a gentle nudge when one's due</td></tr>
    </table>
    ${invoiceLine}
    <p style="margin:16px 0;">
      <a href="${d.appUrl}/why-readmyreport" style="color:#1F6B4A;">See why ReadMyReport is safer than a chatbot for lab results →</a>
    </p>
    <p style="margin:16px 0;">If anything ever needs sorting, just reply to this email or write to hello@readmyreport.com — a real person will read it.</p>
    <p style="margin:24px 0;">${ctaButton("Open ReadMyReport →", `${d.appUrl}/dashboard`)}</p>
  `;

  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
