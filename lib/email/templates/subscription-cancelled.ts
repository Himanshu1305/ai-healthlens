import { baseTemplate } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Subscription cancelled. Sole caller: `notifySubscriptionCancelled`. Confirms
 * the cancellation and states the date access ends. NO guilt language, NO
 * retention plea — just the facts.
 */
export interface SubscriptionCancelledData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
  endsOnLabel?: string | null; // dd/mm/yyyy or null
}

export function render(d: SubscriptionCancelledData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Your ${d.brand} subscription is cancelled`;
  const ends = d.endsOnLabel
    ? `<p>You'll keep Pro access until <strong>${escapeHtml(d.endsOnLabel)}</strong> — the end of the period you've already paid for. After that your account returns to the free plan.</p>`
    : `<p>You'll keep Pro access until the end of the period you've already paid for, then your account returns to the free plan.</p>`;
  const body = `
    <p>Hi ${name},</p>
    <p>This confirms your ${escapeHtml(d.brand)} Pro subscription is cancelled. You won't be charged again.</p>
    ${ends}
    <p>Your reports, family profiles and invoices stay exactly where they are — nothing is deleted.</p>
    <p style="color:#5B6673;font-size:13px;">If you cancelled by mistake, you can subscribe again anytime from your Settings page.</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
