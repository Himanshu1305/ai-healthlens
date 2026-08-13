import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface RetestReminderData {
  brand: string;
  appUrl: string;
  lastReportDate: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: RetestReminderData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = "Time for a check-up?";
  const body = `
    <p>Hi ${name},</p>
    <p>It's been a while since your last report on <strong>${escapeHtml(d.lastReportDate)}</strong>. Regular testing helps you spot changes early.</p>
    <p style="margin:24px 0;">${ctaButton("Upload a report", `${d.appUrl}/upload`)}</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
