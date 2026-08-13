/** lib/email/base.ts — HTML base template (inline styles; email-client safe). */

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

  return `<!doctype html>
<html>
  <body style="margin:0;background:${PAPER};color:${INK};font-family:Arial,Helvetica,sans-serif;">
    <span style="display:none;max-height:0;overflow:hidden;">${o.preheader}</span>
    <div style="max-width:560px;margin:0 auto;padding:24px;">
      <h1 style="color:${BRAND};font-size:20px;margin:0 0 16px;">${o.brandName}</h1>
      <div style="font-size:15px;line-height:1.6;">
        ${o.bodyHtml}
      </div>
      <hr style="border:none;border-top:1px solid #E7E0D6;margin:24px 0;" />
      ${disclaimer}
      ${unsub}
      <p style="font-size:12px;color:${MUTED};margin:12px 0 0;">&copy; ${year} ${o.brandName}. All rights reserved.</p>
    </div>
  </body>
</html>`;
}
