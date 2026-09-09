/**
 * instrumentation-client.ts — FINAL task-7. Next's browser instrumentation hook.
 * Loads the client Sentry init ONLY when a DSN is configured, so with no DSN
 * Sentry is not initialised in the browser. PII is stripped by beforeSend.
 */
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  void import("./sentry.client.config");
}

// Instrument client-side navigations when Sentry is active (recommended hook).
export async function onRouterTransitionStart(...args: unknown[]) {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  const Sentry = await import("@sentry/nextjs");
  const hook = (Sentry as { captureRouterTransitionStart?: (...a: unknown[]) => void })
    .captureRouterTransitionStart;
  if (typeof hook === "function") hook(...args);
}
