/**
 * sentry.server.config.ts — FINAL task-7. Server-runtime Sentry init (Node).
 * Only initialises when NEXT_PUBLIC_SENTRY_DSN is set, so the scaffolding is inert
 * until the founder adds the DSN (Cloudflare Worker env var). PII is stripped by
 * beforeSend (lib/sentry/scrub.ts) — no report content, value, or name is sent.
 */
import * as Sentry from "@sentry/nextjs";
import { scrubEvent } from "@/lib/sentry/scrub";

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 0.1,
    // Never attach request bodies (they carry report content); beforeSend also
    // drops request.data defensively.
    sendDefaultPii: false,
    beforeSend: (event) => scrubEvent(event as never),
  });
}
