/**
 * lib/publish.ts — publish gating (Day 8).
 *
 * Content marked `publishEnv: 'staging'` renders in dev and on staging, but is
 * excluded from the production build: no route is generated, it is absent from
 * the sitemap, disallowed in robots, absent from llms.txt and the search index,
 * and returns 404 when requested directly in production.
 *
 * The switch is the build-time env var NEXT_PUBLIC_PUBLISH_ENV. It is read at
 * call time (not memoised at module load) so tests can flip it per-case.
 */

export type PublishEnv = "staging" | "production";

/** True only when the build/runtime env is explicitly production. */
export const IS_PRODUCTION_BUILD =
  process.env.NEXT_PUBLIC_PUBLISH_ENV === "production";

/** Read the flag live so tests can override process.env between assertions. */
function isProductionNow(): boolean {
  return process.env.NEXT_PUBLIC_PUBLISH_ENV === "production";
}

/**
 * Is this item visible in the CURRENT environment?
 * - Non-production (dev/staging): everything is visible.
 * - Production: only items whose publishEnv is not 'staging' (default is
 *   'production', so unmarked content always publishes).
 */
export function isPublished(item: { publishEnv?: string }): boolean {
  if (!isProductionNow()) return true;
  return (item.publishEnv ?? "production") !== "staging";
}

/** Filter a list to only the items visible in the current environment. */
export function filterPublished<T extends { publishEnv?: string }>(
  items: T[],
): T[] {
  return items.filter(isPublished);
}
