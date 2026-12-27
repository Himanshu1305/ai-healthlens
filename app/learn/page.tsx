import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { GuidesAndToolsLinks } from "@/components/GuidesAndToolsLinks";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { CATEGORIES } from "@/content/learn/categories";
import { getArticlesByCategory } from "@/content/learn/articles";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("learn");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return {
    title: `${t("hubTitle")} | ${brand.name}`,
    description:
      "Plain-language guides to understanding your lab results — cholesterol, thyroid, Vitamin D, and how to read a blood test report.",
    alternates: { canonical: `${base}/learn` },
    openGraph: { images: [`${base}/og-default.png`] },
  };
}

export default async function LearnHubPage() {
  const t = await getTranslations("learn");

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
      <BreadcrumbJsonLd trail={[["Learn", "/learn"]]} />
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("hubTitle")}
      </h1>
      <p className="mt-2 text-lg text-muted">{t("hubSubtitle")}</p>

      <div className="grid items-start gap-4 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">

      {/* Day 8: report-mechanics cluster, featured at the top of the hub. */}
      <Link
        href="/learn/reading-your-report"
        data-testid="learn-mechanics-link"
        className="block rounded-xl border border-hairline bg-surface p-5 hover:border-brand/50"
      >
        <span className="font-serif text-lg font-semibold text-ink">
          {t("mechanicsCardTitle")}
        </span>
        <span className="mt-1 block text-sm text-muted">{t("mechanicsCardBody")}</span>
      </Link>

      <GuidesAndToolsLinks />
      </div>

      <div className="mt-10 space-y-10">
        {Object.values(CATEGORIES).map((cat) => {
          const articles = getArticlesByCategory(cat.slug);
          return (
            <section key={cat.slug}>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                <Link href={`/learn/${cat.slug}`} className="hover:text-brand">
                  {cat.title}
                </Link>
              </h2>
              <p className="mt-1 text-sm text-muted">{cat.description}</p>
              {articles.length === 0 ? (
                <p className="mt-3 text-sm text-muted">{t("emptyCategory")}</p>
              ) : (
                <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {articles.map((a) => (
                    <li key={a.slug}>
                      <Link
                        href={`/learn/${a.category}/${a.slug}`}
                        className="block h-full rounded-lg border border-hairline bg-surface p-4 hover:border-brand/50"
                      >
                        <span className="font-medium text-ink">{a.title}</span>
                        <span className="mt-1 block text-sm text-muted">
                          {a.description}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
