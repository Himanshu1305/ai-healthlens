import { brand } from "@/lib/brand";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

/**
 * BreadcrumbList JSON-LD for a static page. `trail` lists the crumbs after
 * Home, as [name, path] pairs (path starting with "/").
 */
export function BreadcrumbJsonLd({ trail }: { trail: [string, string][] }) {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const json = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      ...trail.map(([name, path]) => ({ name, url: `${base}${path}` })),
    ]),
  );
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
