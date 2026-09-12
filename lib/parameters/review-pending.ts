/**
 * lib/parameters/review-pending.ts — NIGHT1 Task 5. The single source of truth for
 * the per-page noindex switch, shared by generateMetadata (all language variants),
 * the sitemap, and verify-seo so they can never disagree.
 *
 * A reviewPending page is: noindex (robots), OUT of the sitemap, but KEPT in the
 * taxonomy (llms.txt) and fully followed/navigable. Absent/false = indexed.
 */

export function isReviewPending(p: { reviewPending?: boolean } | null | undefined): boolean {
  return p?.reviewPending === true;
}

/** The Next.js `robots` metadata value for a parameter page. follow always true. */
export function robotsFor(p: { reviewPending?: boolean } | null | undefined): {
  index: boolean;
  follow: boolean;
} {
  return { index: !isReviewPending(p), follow: true };
}
