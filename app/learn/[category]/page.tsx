import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { CATEGORIES, isCategorySlug } from "@/content/learn/categories";
import { getArticlesByCategory } from "@/content/learn/articles";

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  if (!isCategorySlug(category)) return {};
  const cat = CATEGORIES[category];
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return {
    title: `${cat.title} | ${brand.name}`,
    description: cat.description,
    alternates: { canonical: `${base}/learn/${category}` },
    openGraph: { images: [`${base}/og-default.png`] },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!isCategorySlug(category)) notFound();

  const t = await getTranslations("learn");
  const cat = CATEGORIES[category];
  const articles = getArticlesByCategory(category);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">
          {t("breadcrumbHome")}
        </Link>
        <span className="px-1.5">/</span>
        <Link href="/learn" className="hover:text-ink">
          {t("breadcrumbLearn")}
        </Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {cat.title}
      </h1>
      <p className="mt-2 max-w-[72ch] text-lg text-muted">{cat.description}</p>

      {articles.length === 0 ? (
        <p className="mt-8 text-muted">{t("emptyCategory")}</p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <li key={a.slug}>
              <Link
                href={`/learn/${a.category}/${a.slug}`}
                className="block h-full rounded-lg border border-hairline bg-surface p-4 hover:border-brand/50"
              >
                <span className="font-medium text-ink">{a.title}</span>
                <span className="mt-1 block text-sm text-muted">{a.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 text-sm">
        <Link href="/learn" className="text-brand hover:underline">
          {t("backToLearn")}
        </Link>
      </p>
    </div>
  );
}
