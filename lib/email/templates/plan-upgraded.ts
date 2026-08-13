import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface PlanUpgradedData {
  brand: string;
  appUrl: string;
  planName: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: PlanUpgradedData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const plan = escapeHtml(d.planName);
  const subject = `You're now on ${d.brand} ${d.planName}`;
  const body = `
    <p>Hi ${name},</p>
    <p>You're now on <strong>${escapeHtml(d.brand)} ${plan}</strong>. Here's what's now available to you:</p>
    <ul>
      <li>More reports each month</li>
      <li>Timeline &amp; trends across reports</li>
      <li>Family profiles and downloadable summaries</li>
    </ul>
    <p style="margin:24px 0;">${ctaButton("Go to your dashboard", `${d.appUrl}/dashboard`)}</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
