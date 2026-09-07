/**
 * lib/brand.ts — the ONLY place product identity lives.
 *
 * Nothing else in the codebase may hardcode the product name or URL.
 * Import `brand` and read from it instead.
 */
export const brand = {
  name: "ReadMyReport",
  /**
   * The finalised tagline — VERBATIM and singular. Do not vary, shorten, or
   * write an alternative anywhere else. An earlier two-line version was
   * considered and rejected by the founder; this single line is the decision.
   * 46 characters — fits a header, an email footer, a meta description and the
   * doctor PDF. This is the ONLY place it lives; everything imports it.
   */
  tagline: "Understand your results. Ask better questions.",
  codename: "readmyreport",
  productionUrl: "https://readmyreport.com",
  stagingUrl: "https://aihealthlens.usdvisionai.workers.dev",
  get deployedUrl() {
    // `||` (not `??`) so an empty-string env var also falls back
    // and we never emit an empty base URL into generated links/metadata.
    // An explicit NEXT_PUBLIC_APP_URL always wins. Otherwise a PRODUCTION build
    // (NEXT_PUBLIC_PUBLISH_ENV=production, which cf:build sets) must use the real
    // production domain — NOT the workers.dev staging host — so the statically
    // generated sitemap/canonical/hreflang/JSON-LD carry readmyreport.com.
    if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
    if (process.env.NEXT_PUBLIC_PUBLISH_ENV === "production") return this.productionUrl;
    return this.stagingUrl;
  },
  supportEmail: "hello@readmyreport.com",
  privacyEmail: "privacy@readmyreport.com",
  emailSender: "ReadMyReport <hello@readmyreport.com>",
} as const;
export type Brand = typeof brand;
