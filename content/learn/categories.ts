/**
 * content/learn/categories.ts — learn category definitions.
 * TypeScript (not a .md file) so it bundles into the Workers deployment.
 */
export const CATEGORIES = {
  "understanding-results": {
    slug: "understanding-results",
    title: "Understanding Your Results",
    description: "What your lab values mean and why they matter.",
  },
  "indian-health": {
    slug: "indian-health",
    title: "Health in the Indian Context",
    description: "Reference ranges, diet, and lifestyle for India.",
  },
  "prepare-for-doctor": {
    slug: "prepare-for-doctor",
    title: "Preparing for Your Doctor",
    description: "Get more from every health consultation.",
  },
} as const;

export type CategorySlug = keyof typeof CATEGORIES;

export function isCategorySlug(slug: string): slug is CategorySlug {
  return slug in CATEGORIES;
}
