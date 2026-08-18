/**
 * lib/brand.ts — the ONLY place product identity lives.
 *
 * Nothing else in the codebase may hardcode the product name or URL.
 * Import `brand` and read from it instead.
 */
export const brand = {
  name: "ReadMyReport",
  tagline: "Understand your lab results. Track your health over time.",
  codename: "readmyreport",
  productionUrl: "https://readmyreport.com",
  stagingUrl: "https://aihealthlens.usdvisionai.workers.dev",
  get deployedUrl() {
    // `||` (not `??`) so an empty-string env var also falls back to staging
    // and we never emit an empty base URL into generated links/metadata.
    return process.env.NEXT_PUBLIC_APP_URL || this.stagingUrl;
  },
  supportEmail: "hello@readmyreport.com",
  privacyEmail: "privacy@readmyreport.com",
  emailSender: "ReadMyReport <hello@readmyreport.com>",
} as const;
export type Brand = typeof brand;
