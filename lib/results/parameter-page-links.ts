/**
 * lib/results/parameter-page-links.ts — canonical parameter → /parameters URL.
 * Returns null if no parameter page exists for the name.
 */
import { getParameterPageByCanonical } from "@/content/parameters/data";

export function getParameterPageUrl(canonicalName: string): string | null {
  const page = getParameterPageByCanonical(canonicalName);
  return page ? `/parameters/${page.slug}` : null;
}
