import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Subscription halted (a recurring payment failed). Sole caller:
 * `notifySubscriptionHalted`. Calm and actionable — one clear link to update the
 * payment method. NEVER alarming; no urgency or fear language (S8).
 */
export interface SubscriptionHaltedData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: SubscriptionHaltedData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Update your ${d.brand} payment method`;
  const body = `
    <p>Hi ${name},</p>
    <p>We weren't able to take your latest ${escapeHtml(d.brand)} Pro payment, so your subscription is paused for now.</p>
    <p>This is usually a small thing — a card that expired, or a bank confirmation that timed out. You can update your payment method and pick things back up whenever it suits you.</p>
    <p style="margin:24px 0;">${ctaButton("Update payment method", `${d.appUrl}/settings/billing`)}</p>
    <p style="color:#5B6673;font-size:13px;">Your reports and data are safe and unchanged.</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
