import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import {
  PANELS,
  publishedParameterPages,
  publishedParametersByPanel,
} from "@/content/parameters/data";
import {
  ParametersBrowser,
  type BrowserGroup,
} from "@/components/ParametersBrowser";
import { LanguageAvailabilityBanner } from "@/components/LanguageAvailabilityBanner";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("parameters");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return {
    title: `${t("indexTitle")} | ${brand.name}`,
    description:
      "Plain-language explanations for 150+ lab values — grouped by panel, with normal ranges, what high and low mean, and named citations.",
    alternates: { canonical: `${base}/parameters` },
    openGraph: { images: [`${base}/og-default.png`] },
  };
}

export default async function ParametersIndexPage() {
  const t = await getTranslations("parameters");

  const groups: BrowserGroup[] = PANELS.map((panel) => ({
    key: panel.key,
    name: panel.name,
    slug: panel.slug,
    params: publishedParametersByPanel(panel.key).map((p) => ({
      canonical: p.canonical,
      slug: p.slug,
      aka: p.alsoKnownAs,
    })),
  })).filter((g) => g.params.length > 0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("indexTitle")}
      </h1>
      <p className="mt-2 text-lg text-muted">{t("indexSubtitle")}</p>

      {/* UX FIX 1 — a prominent invitation to the 9 language versions, between the
          heading and the "N tests across M panels" line. The English index is
          always English, so the copy is literal (no new i18n key). */}
      <div className="mt-4">
        <LanguageAvailabilityBanner text="Available in 9 languages" linkLabel="Browse all languages" />
      </div>

      <p className="mt-4 text-sm text-muted">
        {publishedParameterPages().length} tests across{" "}
        <Link href="/parameters/panels/cbc" className="text-brand hover:underline">
          {groups.length} panels
        </Link>
        .
      </p>

      <ParametersBrowser groups={groups} />
    </div>
  );
}
