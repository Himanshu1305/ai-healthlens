import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { SearchResultsList } from "@/components/SearchResultsList";

// Search results are user-query-driven and thin — never index them.
export const metadata: Metadata = {
  title: `Search | ${brand.name}`,
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const t = await getTranslations("search");
  const query = (q ?? "").toString();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">
        {query ? t("resultsFor", { q: query }) : t("open")}
      </h1>
      <SearchResultsList q={query} />
    </div>
  );
}
