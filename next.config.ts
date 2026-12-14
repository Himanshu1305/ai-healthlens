import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./lib/security-headers";
import { LANGUAGE_ORDER } from "./lib/i18n/equivalent-path";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  /** Security headers on every Worker-rendered response (see lib/security-headers.ts). */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders(process.env.NODE_ENV === "development"),
      },
    ];
  },
  /**
   * GSC FIX #3 — 301 redirects for old /understand/ paths that are 404-ing.
   *
   * Two classes of broken URLs found in GSC:
   *
   * A) Parameter-slug-style URLs under /understand/ — the understand section uses
   *    SHORTENED slugs (ldl, alt, bilirubin) but Google had crawled links using the
   *    full parameter slugs (ldl-cholesterol, alt-sgpt, total-bilirubin). Redirect
   *    these to the canonical understand page.
   *
   * B) Parameter slugs with no understand landing page — redirect to /parameters/[slug]
   *    which always exists for every known parameter (180 parameters in catalog).
   *
   * All are permanent (301) so Google consolidates link equity onto the correct URL
   * and removes the 404s from Coverage on the next crawl.
   */
  async redirects() {
    return [
      // Dec 2026: Search Console 404s — /<lang>/languages has no page (hub is English-only).
      ...LANGUAGE_ORDER.filter((c) => c !== "en").map((c) => ({ source: `/${c}/languages`, destination: "/languages", permanent: true })),
      // ── Dec 2026: duplicate "how to read a report" articles merged into the pillar ──
      { source: "/learn/understanding-results/how-to-read-a-lab-report", destination: "/learn/reading-your-report", permanent: true },
      { source: "/learn/understanding-results/how-to-read-your-blood-test-report", destination: "/learn/reading-your-report", permanent: true },
      // ── A: understand slug mismatch: param-style slug → correct understand slug ──
      { source: "/understand/alt-sgpt", destination: "/understand/alt", permanent: true },
      { source: "/understand/ast-sgot", destination: "/understand/ast", permanent: true },
      { source: "/understand/hdl-cholesterol", destination: "/understand/hdl", permanent: true },
      { source: "/understand/hematocrit-pcv", destination: "/understand/hematocrit", permanent: true },
      { source: "/understand/ldl-cholesterol", destination: "/understand/ldl", permanent: true },
      { source: "/understand/platelet-count", destination: "/understand/platelets", permanent: true },
      { source: "/understand/serum-creatinine", destination: "/understand/creatinine", permanent: true },
      { source: "/understand/total-bilirubin", destination: "/understand/bilirubin", permanent: true },
      { source: "/understand/total-t3", destination: "/understand/t3", permanent: true },
      { source: "/understand/total-t4", destination: "/understand/t4", permanent: true },
      { source: "/understand/vitamin-d-25-oh", destination: "/understand/vitamin-d", permanent: true },
      // ── B: /understand/[slug] with no understand page → /parameters/[slug] ────────
      { source: "/understand/basophils", destination: "/parameters/basophils", permanent: true },
      { source: "/understand/chloride", destination: "/parameters/chloride", permanent: true },
      { source: "/understand/eosinophils", destination: "/parameters/eosinophils", permanent: true },
      { source: "/understand/inr", destination: "/parameters/inr", permanent: true },
      { source: "/understand/lymphocytes", destination: "/parameters/lymphocytes", permanent: true },
      { source: "/understand/mch", destination: "/parameters/mch", permanent: true },
      { source: "/understand/mchc", destination: "/parameters/mchc", permanent: true },
      { source: "/understand/mcv", destination: "/parameters/mcv", permanent: true },
      { source: "/understand/monocytes", destination: "/parameters/monocytes", permanent: true },
      { source: "/understand/mpv", destination: "/parameters/mpv", permanent: true },
      { source: "/understand/neutrophils", destination: "/parameters/neutrophils", permanent: true },
      { source: "/understand/rdw", destination: "/parameters/rdw", permanent: true },
    ];
  },
  // UPLOADFIX root cause: these NEXT_PUBLIC_* values are inlined into the CLIENT
  // bundle at `next build`. They existed only as RUNTIME Cloudflare Worker vars
  // (wrangler.toml + a secret), which `next build` never sees — so cf:build baked
  // `undefined`, and the browser Supabase client (lib/supabase/client.ts, used by
  // the processing screen's realtime) threw "URL and API key are required",
  // crashing every post-upload results view into "We couldn't load this report".
  // Inlining them here fixes it at the source. Both are PUBLIC (the anon key is a
  // client-side key by design, shipped in the bundle regardless). Prefer the build
  // env when present (dev / CI); fall back to the known public production values.
  env: {
    NEXT_PUBLIC_SUPABASE_URL:
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://ayoqespnnkoqkxdahihv.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5b3Flc3BubmtvcWt4ZGFoaWh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0NTQ5NTQsImV4cCI6MjA5OTAzMDk1NH0.y1Pu5fvPW15_lie_HBnUL1eGrbnFKmfe30doKCfWNx8",
  },
  // Pin the tracing root to this project (a stray parent lockfile otherwise
  // makes Next infer the wrong workspace root, which breaks OpenNext tracing).
  outputFileTracingRoot: fileURLToPath(new URL(".", import.meta.url)),
  images: {
    // Cloudflare Workers cannot run the default Next image optimizer.
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
  },
};

export default withNextIntl(nextConfig);

// Make Cloudflare bindings (KV/R2/Queue) available during `next dev`.
// Guarded so it never runs at build/deploy time.
if (process.env.NODE_ENV === "development") {
  import("@opennextjs/cloudflare")
    .then(({ initOpenNextCloudflareForDev }) => initOpenNextCloudflareForDev())
    .catch(() => {
      /* bindings optional in local dev */
    });
}
