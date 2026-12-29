/** lib/email/send.ts — base Resend sender. Never throws to the caller. */
import { Resend } from "resend";
import { brand } from "@/lib/brand";
import { recipientDomain, htmlToText } from "@/lib/email/util";

export interface SendResult {
  success: boolean;
  error?: string;
}

export interface EmailAttachment {
  filename: string;
  /** Raw bytes; base64-encoded for Resend. */
  content: Uint8Array;
}

export interface SendArgs {
  to: string;
  subject: string;
  html: string;
  template: string; // for logging only
  /** Plain-text alternative (B7). Auto-derived from the HTML when omitted. */
  text?: string;
  attachments?: EmailAttachment[];
}

export async function send({ to, subject, html, text, template, attachments }: SendArgs): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[email] RESEND_API_KEY missing — skipping template=${template}`);
    return { success: false, error: "no_api_key" };
  }
  try {
    const resend = new Resend(key);
    // Sender identity comes from lib/brand (single source of truth; never hardcoded).
    const from = brand.emailSender;
    // Every email gets a plain-text alternative (deliverability + text-only
    // clients) and a working Reply-To so "just reply to this email" is true —
    // it reaches the Cloudflare Email Routing forward for hello@readmyreport.com.
    const plainText = text && text.trim().length > 0 ? text : htmlToText(html);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: brand.supportEmail,
      subject,
      html,
      text: plainText,
      ...(attachments && attachments.length
        ? {
            attachments: attachments.map((a) => ({
              filename: a.filename,
              content: Buffer.from(a.content).toString("base64"),
            })),
          }
        : {}),
    });
    if (error) {
      console.error(`[email] failed template=${template} domain=${recipientDomain(to)} reason=${error.name ?? "unknown"}`);
      return { success: false, error: `send_failed:${error.name ?? "unknown"}` };
    }
    // Never log the body (may contain health context) or the full recipient.
    console.log(`[email] sent template=${template} domain=${recipientDomain(to)}`);
    return { success: true };
  } catch (e) {
    console.error(`[email] error template=${template} domain=${recipientDomain(to)}:`, (e as Error).message);
    return { success: false, error: (e as Error).message };
  }
}
