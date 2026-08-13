import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface WelcomeData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: WelcomeData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Welcome to ${d.brand} — your first report is on us`;
  const body = `
    <p>Hi ${name},</p>
    <p>${escapeHtml(d.brand)} helps you understand your lab results, track your health over time, and prepare better questions for your doctor.</p>
    <p>Just as importantly, here's what it does <strong>not</strong> do: it does not diagnose, treat, or replace your doctor. It's here to help you understand and ask better questions.</p>
    <p style="margin:24px 0;">${ctaButton("Analyze your first report", `${d.appUrl}/upload`)}</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: `Welcome to ${d.brand}`, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
