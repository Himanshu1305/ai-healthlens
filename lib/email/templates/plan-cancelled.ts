import { baseTemplate } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface PlanCancelledData {
  brand: string;
  appUrl: string;
  accessUntil: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: PlanCancelledData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = "Your subscription has been cancelled";
  // Zero guilt: no "miss you / come back / don't go". One neutral resubscribe line.
  const body = `
    <p>Hi ${name},</p>
    <p>Your subscription has been cancelled. You'll keep full access until <strong>${escapeHtml(d.accessUntil)}</strong>.</p>
    <p>Your data is retained until you choose to delete it. You can resubscribe anytime.</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
