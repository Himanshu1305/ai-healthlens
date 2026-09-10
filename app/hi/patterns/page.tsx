import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { HINDI_PATTERN_PAGES } from "@/content/hi/patterns";
import { langFontClass, langFontStyle } from "@/content/i18n/fonts";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export const metadata: Metadata = {
  title: `ब्लड टेस्ट पैटर्न (हिंदी) | ${brand.name}`,
  description:
    "रक्त जाँच के आम पैटर्न सरल हिंदी में — जैसे हीमोग्लोबिन कम और MCV कम। जानिए डॉक्टर वैल्यू को एक साथ क्यों पढ़ते हैं और हर संयोजन क्या बता सकता है और क्या नहीं।",
  alternates: {
    canonical: `${baseUrl()}/hi/patterns`,
    languages: { hi: `${baseUrl()}/hi/patterns`, en: `${baseUrl()}/patterns`, "x-default": `${baseUrl()}/patterns` },
  },
};

export default function HindiPatternsIndex() {
  const base = baseUrl();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "होम", url: `${base}/` },
      { name: "पैटर्न", url: `${base}/hi/patterns` },
    ]),
  );
  return (
    <div lang="hi" style={langFontStyle("hi")} className={`${langFontClass("hi")} mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">होम</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        ब्लड टेस्ट पैटर्न
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        जब दो या तीन वैल्यू एक साथ बदलती हैं, तो डॉक्टर उन्हें एक पैटर्न की तरह पढ़ते हैं। ये पेज सबसे आम
        संयोजनों को सरल हिंदी में समझाते हैं — यह शैक्षिक जानकारी है, कोई नतीजा नहीं।
      </p>
      <ul className="mt-8 space-y-3" data-testid="hi-patterns-list">
        {HINDI_PATTERN_PAGES.map((p) => (
          <li key={p.slug} className="rounded-xl border border-hairline bg-surface p-4">
            <Link href={`/hi/patterns/${p.slug}`} className="font-medium text-brand underline underline-offset-4">
              {p.h1}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
