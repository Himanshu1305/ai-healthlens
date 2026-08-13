import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface PasswordResetData {
  brand: string;
  appUrl: string;
  resetUrl: string;
  name?: string | null;
  email?: string | null;
}

/**
 * Security email — password reset. No medical disclaimer (this is not health
 * content), but keeps the standard footer (copyright).
 */
export function render(d: PasswordResetData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Reset your ${d.brand} password`;
  const body = `
    <p>Hi ${name},</p>
    <p>You requested a password reset for your ${escapeHtml(d.brand)} account.</p>
    <p style="margin:24px 0;">${ctaButton("Reset password", d.resetUrl)}</p>
    <p>This link expires in 1 hour.</p>
    <p>If you didn't request this, you can safely ignore this email — your password won't change.</p>
  `;
  return {
    subject,
    html: baseTemplate({
      preheader: subject,
      bodyHtml: body,
      brandName: d.brand,
      appUrl: d.appUrl,
      showDisclaimer: false,
      showUnsubscribe: false,
    }),
  };
}
