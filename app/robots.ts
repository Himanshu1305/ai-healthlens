import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { isPublished } from "@/lib/publish";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const DISALLOW = [
  "/api/",
  "/admin/",
  "/dashboard",
  "/family",
  "/settings",
  "/consent",
];


/**
 * Day 8: staging-only content (e.g. cancer markers awaiting a reviewer) is
 * disallowed in production so no crawler indexes it. In staging this list is
 * empty (everything is published), so those pages render normally.
 */
function gatedDisallow(): string[] {
  return PARAMETER_PAGES.filter((p) => !isPublished(p)).map(
    (p) => `/parameters/${p.slug}`,
  );
}

export default function robots(): MetadataRoute.Robots {
  const base = baseUrl();
  const disallow = [...DISALLOW, ...gatedDisallow()];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      // Explicitly welcome well-known search + AI crawlers on public content.
      { userAgent: ["Googlebot", "GPTBot", "ClaudeBot", "PerplexityBot"], allow: "/", disallow },
    ],
    sitemap: `${base}/sitemap.xml`,
    // GSC FIX #2 — canonical host declaration. Googlebot uses this to understand
    // which host is authoritative. Paired with X-Robots-Tag: noindex on responses
    // from non-standard ports (:2096/:2083 dev environments), this tells Google to
    // consolidate all crawling onto the apex domain at port 443.
    host: base,
  };
}
