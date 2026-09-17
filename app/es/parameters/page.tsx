import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { LangParameterIndex } from "@/components/LangParameterIndex";
import { langIndexItems, LANG_INDEX_META } from "@/content/i18n/index-meta";
import { LANG_NAMES } from "@/content/i18n/hub";
import { langFontClass, langFontStyle } from "@/content/i18n/fonts";

// es parameter index (LANG_INDEX Task 1) — lists every parameter for this
// language with a client-side search. Placed in the literal language directory
// because it shadows any dynamic app/[lang] route.
const LANG = "es";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export function generateMetadata(): Metadata {
  const base = baseUrl();
  const url = `${base}/${LANG}/parameters`;
  const count = langIndexItems(LANG).length;
  return {
    title: `${LANG_NAMES[LANG].english} blood test results | ${brand.name}`,
    description: `Blood test results explained in ${LANG_NAMES[LANG].english} — ${count} parameters, each written natively, not translated.`,
    alternates: {
      canonical: url,
      languages: { [LANG]: url, en: `${base}/parameters`, "x-default": `${base}/languages` },
    },
    openGraph: {
      title: `${LANG_NAMES[LANG].english} blood test results`,
      url,
      images: [`${base}/og-default.png`],
      locale: LANG,
    },
  };
}

export default function Page() {
  const meta = LANG_INDEX_META[LANG];
  return (
    <LangParameterIndex
      lang={LANG}
      dir={meta.dir}
      languageName={LANG_NAMES[LANG].native}
      heading={meta.heading}
      searchPlaceholder={meta.searchPlaceholder}
      noResults={meta.noResults}
      bannerText={meta.bannerText}
      bannerLink={meta.bannerLink}
      items={langIndexItems(LANG)}
      fontClassName={langFontClass(LANG)}
      fontStyle={langFontStyle(LANG)}
    />
  );
}
