import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";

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

export default function robots(): MetadataRoute.Robots {
  const base = baseUrl();
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      // Explicitly welcome well-known search + AI crawlers on public content.
      { userAgent: ["Googlebot", "GPTBot", "ClaudeBot", "PerplexityBot"], allow: "/", disallow: DISALLOW },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
