import type { Metadata } from "next";
import Link from "next/link";
import { Apple } from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { publishedFoodHubs } from "@/content/foods/data";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

/**
 * app/foods/page.tsx — the /foods index. Lists every nutrient hub. A public
 * marketing page; nothing gated.
 */
export const dynamic = "force-static";

function base(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata(): Promise<Metadata> {
  const url = `${base()}/foods`;
  const title = "Nutrient-rich foods: cited composition by nutrient";
  const description =
    "Which foods are rich in iron, vitamin B12, vitamin D, calcium and magnesium — with per-100g figures cited to ICMR-NIN and USDA, and what affects absorption.";
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [`${base()}/og-default.png`] },
  };
}

export default function FoodsIndexPage() {
  const hubs = publishedFoodHubs();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base()}/` },
      { name: "Foods", url: `${base()}/foods` },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Foods by nutrient
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        Which foods contain the most of each nutrient, using published composition
        data from ICMR-NIN and USDA — and, just as important, what affects how much
        your body absorbs. Every figure is cited.
      </p>

      <ul className="mt-10 space-y-4" data-testid="hub-list">
        {hubs.map((h) => (
          <li key={h.slug}>
            <Link
              href={`/foods/${h.slug}`}
              data-testid="hub-link"
              className="flex items-start gap-3 rounded-xl border border-hairline bg-surface p-5 hover:border-brand/50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                <Apple className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block font-serif text-lg font-semibold text-ink">{h.h1}</span>
                <span className="mt-1 block text-sm text-muted">{h.metaDescription}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {hubs.length === 0 && (
        <p className="mt-10 text-muted" data-testid="hub-list-empty">
          Nutrient pages are on the way.
        </p>
      )}

      <nav className="mt-12 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Related">
        <Link href="/parameters" className="text-brand hover:underline">Lab parameters</Link>
        <Link href="/learn" className="text-brand hover:underline">Health Library</Link>
        <Link href="/how-it-works" className="text-brand hover:underline">How it works</Link>
      </nav>

      <MedicalDisclaimer className="mt-10" />
    </div>
  );
}
