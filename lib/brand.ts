/**
 * lib/brand.ts — the ONLY place product identity lives.
 *
 * Nothing else in the codebase may hardcode the product name or URL.
 * Import `brand` and read from it instead.
 */
export const brand = {
  name: "AI HealthLens",
  codename: "aihealthlens",
  url: process.env.APP_URL ?? "http://localhost:3000",
  supportEmail: "support@placeholder.invalid",
  // Night-1 OpenNext/Cloudflare deployment (fallback reference URL).
  deployedUrl: "https://aihealthlens.usdvisionai.workers.dev",
} as const;

export type Brand = typeof brand;
