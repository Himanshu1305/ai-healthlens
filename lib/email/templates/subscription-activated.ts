import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Subscription activated. Sole caller: `notifySubscriptionActivated`. Explains
 * what Pro unlocks, plainly — no medical claims, no urgency.
 */
export interface SubscriptionActivatedData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: SubscriptionActivatedData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Your ${d.brand} Pro is active`;
  const body = `
    <p>Hi ${name},</p>
    <p>Your ${escapeHtml(d.brand)} Pro subscription is now active. Here's what you can do:</p>
    <ul>
      <li>Keep as many reports as you like</li>
      <li>See trends across your reports over time</li>
      <li>Download a doctor-visit summary to take to appointments</li>
      <li>Ask questions grounded in your own results</li>
      <li>Add up to four family profiles</li>
    </ul>
    <p style="margin:24px 0;">${ctaButton("Open your dashboard", `${d.appUrl}/dashboard`)}</p>
    <p style="color:#5B6673;font-size:13px;">Your existing reports and data stay exactly as they are.</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
