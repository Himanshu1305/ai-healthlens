/**
 * lib/email/educational-digest.ts — NIGHT6 Task 10 (Part C). Send one general
 * health-education email to one user, ONLY if they are opted in.
 *
 *   - Checks `profiles.notification_email_educational` first: an explicit false →
 *     silently returns (no send). NULL → opted in (the column's DEFAULT true).
 *     Column not provisioned yet (NOTES_NOTIFICATION_PREFERENCES.sql not run) →
 *     DORMANT: sends nothing rather than guess.
 *   - The content is general education, never about the reader's own report, so
 *     it must pass the T2 checkers (no diagnosis, no prediction) or it is refused.
 *   - Uses the existing Resend sender (lib/email/send — the brand `from` address);
 *     dormant-safe: a missing RESEND_API_KEY or any error is caught and logged,
 *     never thrown.
 *   - Logs one dated PROJECT_CONTEXT.md-style line per attempt to the server log
 *     only (never a user-readable surface) — user id prefix, outcome; no email
 *     address and no content.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { brand } from "@/lib/brand";
import { createServiceClient } from "@/lib/supabase/server";
import { send, type SendArgs, type SendResult } from "@/lib/email/send";
import { baseTemplate } from "@/lib/email/base";
import { escapeHtml } from "@/lib/email/util";
import { readEducationalEmailPreference } from "@/lib/profile/notifications";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

export interface EducationalDigestContent {
  subject: string;
  headline: string;
  body: string; // plain text
  bodyHtml: string; // HTML version
}

export type DigestOutcome =
  | "sent"
  | "opted_out"
  | "not_provisioned"
  | "no_email"
  | "blocked_content"
  | "not_configured"
  | "failed";

/** Injectable for tests (mock Resend / Supabase); production uses the defaults. */
export interface DigestDeps {
  service?: SupabaseClient;
  sendEmail?: (args: SendArgs) => Promise<SendResult>;
  log?: (line: string) => void;
  now?: () => Date;
}

const TEMPLATE = "educational-digest";

/** T2 gate on the outgoing content — general education only. */
export function digestContentViolations(c: EducationalDigestContent): string[] {
  const text = [c.subject, c.headline, c.body].join(" \n ");
  return [...diagnosticInferenceViolations(text), ...predictionViolations(text)];
}

/** The PROJECT_CONTEXT.md-style log line (server log only; no PII, no content). */
export function digestLogLine(date: Date, userId: string, outcome: DigestOutcome): string {
  return `- ${date.toISOString().slice(0, 10)} [${TEMPLATE}] user=${userId.slice(0, 8)} outcome=${outcome}`;
}

/** Run the digest for one user and report what happened. Never throws. */
export async function runEducationalDigest(
  userId: string,
  content: EducationalDigestContent,
  deps: DigestDeps = {},
): Promise<DigestOutcome> {
  const log = deps.log ?? ((l: string) => console.log(l));
  const now = deps.now ?? (() => new Date());
  const done = (o: DigestOutcome) => {
    log(digestLogLine(now(), userId, o));
    return o;
  };
  try {
    if (digestContentViolations(content).length > 0) return done("blocked_content");

    const service = deps.service ?? createServiceClient();
    const pref = await readEducationalEmailPreference(service, userId);
    if (!pref.provisioned) return done("not_provisioned");
    if (!pref.enabled) return done("opted_out");

    const { data } = await service.auth.admin.getUserById(userId);
    const to = data?.user?.email;
    if (!to) return done("no_email");

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
    const html = baseTemplate({
      preheader: content.headline,
      brandName: brand.name,
      appUrl,
      bodyHtml: `<h2 style="font-family:Arial,Helvetica,sans-serif;">${escapeHtml(content.headline)}</h2>${content.bodyHtml}`,
      showUnsubscribe: true,
    });
    const result = await (deps.sendEmail ?? send)({
      to,
      subject: content.subject,
      html,
      text: `${content.headline}\n\n${content.body}\n\nManage your email preferences in Settings: ${appUrl}/settings`,
      template: TEMPLATE,
    });
    if (result.success) return done("sent");
    return done(result.error === "no_api_key" ? "not_configured" : "failed");
  } catch {
    return done("failed");
  }
}

/**
 * Send the educational digest to one user if they are opted in. Silently
 * returns for opted-out users; dormant-safe (never throws).
 */
export async function sendEducationalDigest(
  userId: string,
  content: EducationalDigestContent,
  deps: DigestDeps = {},
): Promise<void> {
  await runEducationalDigest(userId, content, deps);
}
