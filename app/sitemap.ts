import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";
import { PARAMETER_SLUGS } from "@/lib/parameters/catalog";
import { getAllArticles } from "@/content/learn/articles";
import { CATEGORIES } from "@/content/learn/categories";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = baseUrl();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  entries.push({
    url: `${base}/`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 1.0,
  });

  for (const path of ["/pricing", "/security", "/how-it-works"]) {
    entries.push({ url: `${base}${path}`, lastModified: now, changeFrequency: "weekly", priority: 0.9 });
  }

  // Public tool / auth entry points (login + signup are noindex but discoverable).
  entries.push({ url: `${base}/upload`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  for (const path of ["/login", "/signup"]) {
    entries.push({ url: `${base}${path}`, lastModified: now, changeFrequency: "monthly", priority: 0.4 });
  }

  // Parameters
  entries.push({ url: `${base}/parameters`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  for (const slug of PARAMETER_SLUGS) {
    entries.push({ url: `${base}/parameters/${slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }

  // Learn
  entries.push({ url: `${base}/learn`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  for (const slug of Object.keys(CATEGORIES)) {
    entries.push({ url: `${base}/learn/${slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const a of getAllArticles()) {
    entries.push({
      url: `${base}/learn/${a.category}/${a.slug}`,
      lastModified: a.publishedAt ? new Date(a.publishedAt) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Legal
  for (const path of [
    "/legal/privacy",
    "/legal/terms",
    "/legal/disclaimer",
    "/legal/cookies",
    "/legal/refunds",
  ]) {
    entries.push({ url: `${base}${path}`, lastModified: now, changeFrequency: "monthly", priority: 0.3 });
  }

  return entries;
}
