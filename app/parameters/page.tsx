import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import {
  PARAMETER_PAGES,
  PARAMETER_GROUPS,
} from "@/content/parameters/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("parameters");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return {
    title: `${t("indexTitle")} | ${brand.name}`,
    description:
      "Plain-language explanations for common lab values — cholesterol, thyroid, blood counts, kidney and liver tests, and more.",
    alternates: { canonical: `${base}/parameters` },
    openGraph: { images: [`${base}/og-default.svg`] },
  };
}

export default async function ParametersIndexPage() {
  const t = await getTranslations("parameters");

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("indexTitle")}
      </h1>
      <p className="mt-2 text-lg text-muted">{t("indexSubtitle")}</p>

      <div className="mt-10 space-y-8">
        {PARAMETER_GROUPS.map((group) => {
          const params = PARAMETER_PAGES.filter((p) => p.group === group);
          if (params.length === 0) return null;
          return (
            <section key={group}>
              <h2 className="font-serif text-xl font-semibold text-ink">{group}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {params.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/parameters/${p.slug}`}
                      className="inline-flex rounded-full border border-hairline bg-surface px-3 py-1.5 text-sm text-ink hover:border-brand/50"
                    >
                      {p.canonical}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
