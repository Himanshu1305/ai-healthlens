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

const INK = "#1C2B3A";
const MUTED = "#5B6673";

export function render(d: WelcomeData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  // OVERNIGHT Phase 4 — FINAL copy, implemented VERBATIM (N1). d.brand is
  // "ReadMyReport" from lib/brand, so the subject reads "Welcome to ReadMyReport,
  // [name]". Do not reword.
  const subject = `Welcome to ${d.brand}, ${name}`;
  // Preheader (B7): the ~90 chars shown after the subject, set on purpose.
  const preheader =
    "Thanks for signing up — your first two reports are free, every value explained in plain English.";

  const upload = `${d.appUrl}/upload`;

  const body = `
    <p style="font-size:18px;font-weight:bold;color:${INK};margin:0 0 12px;">Welcome to ${d.brand}.</p>
    <p style="margin:0 0 12px;">Thanks for signing up — we're glad you're here.</p>
    <p style="margin:0 0 12px;">Most people get a lab report, see a column of numbers and arrows, and have no idea what any of it means for them. That's what we're here to fix.</p>
    <p style="margin:16px 0 8px;font-weight:bold;color:${INK};">What you get</p>
    <table role="presentation" style="border-collapse:collapse;margin:0 0 8px;">
      <tr><td style="padding:4px 0;vertical-align:top;">🔬 <strong>Every result explained</strong> — what each test measures, in plain English</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">📊 <strong>Your number in context</strong> — compared against the range printed on your own report, not a generic one</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">💬 <strong>Questions for your doctor</strong> — specific to your results</td></tr>
      <tr><td style="padding:4px 0;vertical-align:top;">📈 <strong>Track changes over time</strong> — see what's moved between reports</td></tr>
    </table>
    <p style="margin:16px 0 8px;font-weight:bold;color:${INK};">Your data stays yours</p>
    <p style="margin:0 0 12px;">For a PDF, your name and personal details never reach the AI; a photo is read whole only to copy the numbers. Your original file is deleted within seconds. We never sell your data or share it with advertisers — and we never use it to train anything.</p>
    <p style="margin:16px 0 12px;"><strong>Your first two reports are free.</strong> Start by uploading your most recent one — it takes about 30 seconds.</p>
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
