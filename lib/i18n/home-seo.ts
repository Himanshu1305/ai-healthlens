/**
 * lib/i18n/home-seo.ts — title/description/canonical/hreflang for the homepages.
 */
import type { Metadata } from "next";
import { HOME_DICTS } from "@/content/home/i18n";
import { HOME_LANGS, htmlLangFor, type HomeLang } from "@/lib/i18n/home-lang";

const SITE = "https://readmyreport.com";

/** hreflang map shared by "/" and all nine native homepages (x-default → "/"). */
export function homeAlternates(): Record<string, string> {
  return {
    en: `${SITE}/`,
    ...Object.fromEntries(HOME_LANGS.map((code) => [htmlLangFor(code), `${SITE}/${code}`])),
    "x-default": `${SITE}/`,
  };
}

export function homeMetadata(lang: HomeLang): Metadata {
  const { meta } = HOME_DICTS[lang];
  const url = `${SITE}/${lang}`;
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: url, languages: homeAlternates() },
    openGraph: { title: meta.title, description: meta.ogDescription, url },
  };
}
