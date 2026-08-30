import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

/**
 * Welcome email. Fires on EMAIL CONFIRMATION (never on signup) — see
 * app/auth/callback/route.ts, which calls this only for a new, just-confirmed
 * account (!profileExists). Copy is final (BRANDING B3) — implemented as
 * written, not improved. Fully comprehensible with images off (B6): every line
 * is live text; the logo is decoration.
 */
export interface WelcomeData {
  brand: string;
  appUrl: string;
  name?: string | null;
  email?: string | null;
}

const BRAND_GREEN = "#1F6B4A";
const INK = "#1C2B3A";
const MUTED = "#5B6673";

/** A highlighted callout box (survives images-off; it's just bordered text). */
function callout(inner: string): string {
  return `<div style="border-left:3px solid ${BRAND_GREEN};background:#F2F6F4;padding:12px 16px;margin:16px 0;border-radius:0 8px 8px 0;">${inner}</div>`;
}

export function render(d: WelcomeData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `You're in, ${name} 🔬`;
  // Deliberate preheader (B7): the ~90 chars shown after the subject — set on
  // purpose so clients don't pull the logo alt text or a stray link.
  const preheader =
    "Your first two reports are free — every value on your report explained in plain English.";

  const upload = `${d.appUrl}/upload`;

  const body = `
    <p style="font-size:18px;font-weight:bold;color:${INK};margin:0 0 12px;">You're in, ${name}.</p>
    <p style="margin:0 0 12px;">Most people get a lab report, see a column of numbers and arrows, and have no idea what any of it means for them.</p>
    ${callout(
      `<p style="margin:0;font-weight:bold;color:${INK};">Every result is checked against the reference range printed on your own report — not a generic range from somewhere else. Your name and identifying details are removed before anything reaches the AI — unlike pasting your report into a chatbot.</p>`,
    )}
    <p style="margin:16px 0 8px;font-weight:bold;">Your first two reports are free. Here's what you get:</p>
    <table role="presentation" style="border-collapse:collapse;margin:0 0 8px;">
      <tr><td style="padding:4px 0;vertical-align:top;">🔬 <strong>Every result explained</strong> — what the test measures, in plain English</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">📊 <strong>Your number in context</strong> — where it sits against your lab's own range</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">💬 <strong>Questions for your doctor</strong> — specific to your results, not generic</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">📈 <strong>Track changes over time</strong> — see what's moved between reports</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">🔒 <strong>Your data stays yours</strong> — the original file is deleted within seconds</td></tr>
    </table>
    ${callout(
      `<p style="margin:0;">💡 <strong>Start by uploading your most recent report.</strong> It takes about 30 seconds and you'll see every value explained.</p>`,
    )}
    <p style="margin:24px 0;">${ctaButton("Analyse My Report →", upload)}</p>
    <p style="font-size:13px;color:${MUTED};margin:0 0 8px;font-style:italic;">2 free reports · No card needed · Results always visible</p>
    <p style="font-size:12px;color:${MUTED};margin:0;">
      <a href="${d.appUrl}/legal/privacy" style="color:${MUTED};">Privacy</a>
      &nbsp;&middot;&nbsp;
      <a href="mailto:hello@readmyreport.com" style="color:${MUTED};">Contact</a>
    </p>
  `;

  return {
    subject,
    html: baseTemplate({
      preheader,
      bodyHtml: body,
      brandName: d.brand,
      appUrl: d.appUrl,
      // Welcome follows a user action (confirming their email) — transactional —
      // but the manage-preferences link is kept on for good measure and honesty.
      showUnsubscribe: true,
    }),
  };
}
