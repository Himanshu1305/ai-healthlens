/**
 * instrumentation.ts — FINAL task-7. Next's server/edge instrumentation hook.
 * Loads the matching Sentry init ONLY when a DSN is configured, so with no DSN
 * (the current state) Sentry is never imported at runtime and cannot affect the
 * OpenNext/Cloudflare Workers build or request path.
 */
export async function register() {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  } else if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Capture nested React Server Component render errors (Sentry-recommended).
export async function onRequestError(...args: unknown[]) {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  const Sentry = await import("@sentry/nextjs");
  const capture = (Sentry as { captureRequestError?: (...a: unknown[]) => void }).captureRequestError;
  if (typeof capture === "function") capture(...args);
}
