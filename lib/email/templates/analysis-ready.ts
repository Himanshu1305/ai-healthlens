import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface AnalysisReadyData {
  brand: string;
  appUrl: string;
  reportUrl: string;
  summary: string; // e.g. "11 of 14 results within range" — NO parameter values
  name?: string | null;
  email?: string | null;
}

export function render(d: AnalysisReadyData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = "Your results are ready";
  // Deliberately excludes individual parameter names/values — those stay in the app.
  const body = `
    <p>Hi ${name},</p>
    <p>Your ${escapeHtml(d.brand)} analysis is ready: <strong>${escapeHtml(d.summary)}</strong>.</p>
    <p style="margin:24px 0;">${ctaButton("View your results", d.reportUrl)}</p>
    <p>Remember, this explanation is informational — discuss any concerns with your doctor.</p>
  `;
  return {
    subject,
    html: baseTemplate({ preheader: subject, bodyHtml: body, brandName: d.brand, appUrl: d.appUrl }),
  };
}
