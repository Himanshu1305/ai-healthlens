/** Founder notifications (feedback + daily report). Best-effort; never throws. */
import { send } from "@/lib/email/send";
import { escapeHtml } from "@/lib/email/util";
import { brand } from "@/lib/brand";
import type { FeedbackInput } from "@/lib/feedback/validate";

/** Where founder emails go: FOUNDER_EMAIL, else the support inbox (forwarded). */
export function founderEmail(env: Record<string, string | undefined> = process.env): string {
  const e = env.FOUNDER_EMAIL?.trim();
  return e && e.includes("@") ? e : brand.supportEmail;
}

const SITE = "https://readmyreport.com";

export function feedbackEmailHtml(f: FeedbackInput, signedIn: boolean): string {
  const rows: Array<[string, string]> = [
    ["Type", f.kind === "report" ? "Report feedback" : "General feedback"],
    ["Rating", f.rating === "up" ? "👍 Helpful" : f.rating === "down" ? "👎 Not helpful" : "—"],
    ["Message", f.message ?? "—"],
    ["Report", f.reportId ? `${SITE}/results/${f.reportId}` : "—"],
    ["Page", f.page ?? "—"],
    ["Language", f.locale ?? "—"],
    ["Reply to", f.email ?? (signedIn ? "(signed-in user)" : "—")],
  ];
  const body = rows
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top">${k}</td><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`)
    .join("");
  return `<div style="font-family:system-ui,sans-serif;font-size:14px"><h2 style="font-size:16px">New feedback on ReadMyReport</h2><table>${body}</table></div>`;
}

export async function emailFeedback(f: FeedbackInput, signedIn: boolean): Promise<void> {
  const tag = f.rating === "down" ? "👎" : f.rating === "up" ? "👍" : "💬";
  try {
    await send({
      to: founderEmail(),
      subject: `${tag} Feedback: ${(f.message ?? (f.kind === "report" ? "report rated" : "feedback")).slice(0, 60)}`,
      html: feedbackEmailHtml(f, signedIn),
      template: "founder-feedback",
    });
  } catch {
    /* best-effort */
  }
}
