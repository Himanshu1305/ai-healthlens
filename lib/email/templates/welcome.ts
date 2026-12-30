import { baseTemplate, ctaButton } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";
import { isBetaActive } from "@/lib/beta";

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
  /** For tests: the date used to decide whether the beta offer is shown. */
  now?: Date;
}

/** First word of the name for "Hi Asha,"; falls back like resolveName. */
function firstName(name: string): string {
  return name.split(/\s+/)[0] || name;
}

/** 30 Dec 2026 — "Explore more": the free tools beyond the report itself. */
function exploreLinks(appUrl: string): string {
  const items: Array<[string, string, string, string]> = [
    ["🧬", "Biological age calculator", "your body's age from 9 routine blood values (PhenoAge)", "/calculators/biological-age"],
    ["🧮", "Free health calculators", "eGFR, HOMA-IR, A1c, BMI, cholesterol ratio and more", "/calculators"],
    ["⌨️", "No PDF? Type your results", "enter the numbers yourself and get the same explanation", "/enter-results"],
    ["💬", "Ask Meera", "your report assistant for follow-up questions", "/meera"],
    ["🗓️", "Annual blood test review", "see your yearly results side by side", "/annual-blood-test-review"],
    ["👨‍👩‍👧", "Your parents' reports too", "keep the family's reports in one place", "/parents-health"],
    ["🌐", "In 10 languages", "Hindi, Bengali, Telugu, Tamil, Kannada, Malayalam, Spanish, Portuguese, Arabic and English", "/languages"],
  ];
  const rows = items
    .map(
      ([icon, label, desc, path]) =>
        `<tr><td style="padding:4px 0;vertical-align:top;">${icon} <a href="${appUrl}${path}" style="color:#1F6B4A;font-weight:bold;">${label}</a> — ${desc}</td></tr>`,
    )
    .join("");
  return `<p style="margin:16px 0 8px;font-weight:bold;color:${INK};">Explore more</p>
    <table role="presentation" style="border-collapse:collapse;margin:0 0 8px;">${rows}</table>`;
}

const INK = "#1C2B3A";
const MUTED = "#5B6673";

export function render(d: WelcomeData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  // OVERNIGHT Phase 4 — FINAL copy, implemented VERBATIM (N1). d.brand is
  // "ReadMyReport" from lib/brand, so the subject reads "Welcome to ReadMyReport,
  // [name]". Do not reword.
  const subject = `Welcome to ${d.brand}, ${name}`;
  const beta = isBetaActive(d.now ?? new Date());
  // Preheader (B7): the ~90 chars shown after the subject, set on purpose.
  const preheader = beta
    ? "Thanks for signing up — every Pro feature is free until 31 January 2027, every value explained in plain English."
    : "Thanks for signing up — your first two reports are free, every value explained in plain English.";

  const upload = `${d.appUrl}/upload`;

  const body = `
    <p style="margin:0 0 12px;">Hi ${firstName(name)},</p>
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
    <p style="margin:16px 0 12px;">${
      beta
        ? "<strong>Every Pro feature is free until 31 January 2027</strong> while we are in beta."
        : "<strong>Your first two reports are free.</strong>"
    } Start by uploading your most recent one — it takes about 30 seconds.</p>
    <p style="margin:24px 0;">${ctaButton("Analyse My Report →", upload)}</p>
    <p style="font-size:13px;color:${MUTED};margin:0 0 8px;font-style:italic;">${
      beta ? "Free during beta · No card needed · Results always visible" : "2 free reports · No card needed · Results always visible"
    }</p>
    ${exploreLinks(d.appUrl)}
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
