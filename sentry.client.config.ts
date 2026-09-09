/**
 * sentry.client.config.ts — FINAL task-7. Browser Sentry init (results-page +
 * client errors). Inert until NEXT_PUBLIC_SENTRY_DSN is set. PII stripped by
 * beforeSend — no report values or names leave the browser.
 */
import * as Sentry from "@sentry/nextjs";
import { scrubEvent } from "@/lib/sentry/scrub";

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 0.1,
    sendDefaultPii: false,
    beforeSend: (event) => scrubEvent(event as never),
  });
}
