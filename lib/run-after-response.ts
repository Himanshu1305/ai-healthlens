import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Keep background work alive after the response is sent.
 *
 * On Cloudflare Workers, a `void fetch(...)` that is still in flight when the
 * handler returns is cancelled, so a fire-and-forget call never reaches its
 * target. Register the promise with the Worker's `ctx.waitUntil` so it runs to
 * completion. Outside a Worker (tests, `next dev` without bindings) the promise
 * is awaited instead, so the work still happens.
 */
export async function runAfterResponse(work: Promise<unknown>): Promise<void> {
  const guarded = work.catch(() => undefined);
  try {
    const { ctx } = getCloudflareContext();
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(guarded);
      return;
    }
  } catch {
    // Not running inside a Worker.
  }
  await guarded;
}
