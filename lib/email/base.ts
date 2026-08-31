/** lib/email/base.ts — HTML base template (inline styles; email-client safe). */
import { brand } from "@/lib/brand";

export const DISCLAIMER_TEXT =
  "This email is informational only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified clinician about your health.";

const INK = "#1C2B3A";
const PAPER = "#FAF7F2";
const BRAND = "#1F6B4A";
const MUTED = "#5B6673";

/** A CTA rendered as an anchor (never a <button> — email clients strip them). */
export function ctaButton(label: string, url: string): string {
  return `<a href="${url}" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;font-family:Arial,Helvetica,sans-serif;">${label}</a>`;
}

export interface BaseOpts {
  preheader: string;
  bodyHtml: string;
  brandName: string;
  appUrl: string;
  year?: number;
  showUnsubscribe?: boolean;
  /** Security emails (e.g. password reset) omit the medical disclaimer. */
  showDisclaimer?: boolean;
}

export function baseTemplate(o: BaseOpts): string {
  const year = o.year ?? new Date().getFullYear();
  const unsub =
    o.showUnsubscribe === false
      ? ""
      : `<p style="font-size:12px;color:${MUTED};margin:8px 0 0;">To manage your email preferences, visit your <a href="${o.appUrl}/settings" style="color:${BRAND};">Settings page</a>.</p>`;
  const disclaimer =
    o.showDisclaimer === false
      ? ""
      : `<p style="font-size:12px;color:${MUTED};margin:0;">${DISCLAIMER_TEXT}</p>`;

  // Finding E: the logo and wordmark stacked vertically because the <img> was
  // display:block ABOVE the <h1>. Email clients do NOT support flexbox, so the
  // lockup is now laid out with a TABLE — a logo cell and a wordmark cell in ONE
  // row, vertically centred, so they sit INLINE in every client. The logo keeps a
  // meaningful alt (the brand name) AND the adjacent <h1> carries the name as live
  // text, so the brand is named whether or not images load (B6).
  const logo = `<img src="${o.appUrl}/logo-email.png" width="40" height="40" alt="${o.brandName}" style="display:block;border:0;" />`;
  const lockup = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 16px;">
        <tr>
          <td style="padding:0 10px 0 0;vertical-align:middle;">${logo}</td>
          <td style="vertical-align:middle;">
            <h1 style="color:${BRAND};font-size:20px;line-height:1;margin:0;font-family:Arial,Helvetica,sans-serif;">${o.brandName}</h1>
          </td>
        </tr>
      </table>`;

  return `<!doctype html>
<html>
  <body style="margin:0;background:${PAPER};color:${INK};font-family:Arial,Helvetica,sans-serif;">
    <span style="display:none;max-height:0;overflow:hidden;">${o.preheader}</span>
    <div style="max-width:560px;margin:0 auto;padding:24px;">
      ${lockup}
      <div style="font-size:15px;line-height:1.6;">
        ${o.bodyHtml}
      </div>
      <hr style="border:none;border-top:1px solid #E7E0D6;margin:24px 0;" />
      <p style="font-size:13px;color:${INK};margin:0 0 12px;font-style:italic;">${brand.tagline}</p>
      ${disclaimer}
      ${unsub}
      <p style="font-size:12px;color:${MUTED};margin:12px 0 0;">&copy; ${year} ${o.brandName}. All rights reserved.</p>
    </div>
  </body>
</html>`;
}
