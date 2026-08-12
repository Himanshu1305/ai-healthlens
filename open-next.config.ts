import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * OpenNext Cloudflare adapter config.
 *
 * Tonight we ship the default (no external incremental-cache/queue overrides)
 * so the worker builds and deploys without provisioned KV/R2/Queue resources.
 * When the placeholder bindings in wrangler.toml are provisioned, wire the
 * KV incremental cache + queue here (kvIncrementalCache, etc.).
 */
export default defineCloudflareConfig();
