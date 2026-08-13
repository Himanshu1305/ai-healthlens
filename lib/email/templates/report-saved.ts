import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface ReportSavedData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: ReportSavedData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = "Your results are being saved";
  const body = `
    <p>Hi ${name},</p>
    <p>Your results are now saved to your history so you can track how they change over time. Your data stays encrypted, and it is never sold.</p>
    <p>You can withdraw this consent or delete your data at any time from your Settings.</p>
    <p style="margin:24px 0;">${ctaButton("Manage your privacy", `${d.appUrl}/settings`)}</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
