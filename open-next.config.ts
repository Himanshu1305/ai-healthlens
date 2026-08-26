import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * OpenNext Cloudflare adapter config.
 *
 * Free-plan CPU fix (Error 1102 "Exceeded CPU Limit"). Every content page is
 * pure SSG (no ISR / `revalidate`). With the DEFAULT incremental cache
 * (`"dummy"`) OpenNext cannot read the prerendered output, so the Worker
 * RE-RENDERS each page — including every `?_rsc=` client navigation — through
 * React on every request. Large pages (e.g. `parameters/rbc`, ~96 KB of
 * value-band tables) exceed the 10 ms free-plan CPU limit.
 *
 * `staticAssetsIncrementalCache` serves the prerendered `.cache` entries from
 * Cloudflare's static assets (the `ASSETS` binding in wrangler.toml) — a cheap
 * CDN read, no re-render, no external/paid resource. It is read-only, which is
 * correct here: we never revalidate. `enableCacheInterception` short-circuits
 * the request at the routing layer so the cached HTML/RSC is returned before
 * the Next server render path runs at all.
 *
 * NB: this only works because NOTHING uses ISR. If any route later adds
 * `revalidate`/on-demand revalidation, switch to a writable cache (KV/R2/D1)
 * and drop cache interception for that route class.
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
