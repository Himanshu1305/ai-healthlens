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
import {
  breadcrumbList,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

const DESCRIPTION =
  "Plain-language explanations for 150+ lab values — grouped by panel, with normal ranges, what high and low mean, and named citations.";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("parameters");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const url = `${base}/parameters`;
  return {
    title: `${t("indexTitle")} | ${brand.name}`,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: {
      title: `${t("indexTitle")} | ${brand.name}`,
      description: DESCRIPTION,
      url,
      images: [{ url: `${base}/og-default.png`, width: 1200, height: 630 }],
    },
    twitter: {
      title: `${t("indexTitle")} | ${brand.name}`,
      description: DESCRIPTION,
    },
  };
}

export default async function ParametersIndexPage() {
  const t = await getTranslations("parameters");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const url = `${base}/parameters`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: "Lab Test Parameters",
      description: DESCRIPTION,
      url,
      aboutName: "Lab test parameters and blood panel values",
      aboutType: "MedicalWebPage",
    }),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Parameters", url },
    ]),
  );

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
    <div className="px-4 py-12 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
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
