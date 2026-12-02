import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { LANG_NAMES, parameterCountFor } from "@/content/i18n/hub";
import {
  breadcrumbList,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

/**
 * app/languages/page.tsx — the global index of every language ReadMyReport
 * supports. Native names only (no flags). Live cards for English + the 5 Indian
 * languages with their parameter counts and top-3 parameter links; Spanish and
 * Portuguese as coming-soon placeholders. Linked from the footer + sitemap.
 */
function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export function generateMetadata(): Metadata {
  const base = baseUrl();
  const url = `${base}/languages`;
  return {
    title: `ReadMyReport in your language | ${brand.name}`,
    description:
      "Blood test results explained in Hindi, Telugu, Kannada, Malayalam and Tamil — written natively, not translated.",
    alternates: {
      canonical: url,
      languages: {
        "x-default": "https://readmyreport.com/languages",
        en: "https://readmyreport.com/languages",
        hi: "https://readmyreport.com/hi/languages",
        te: "https://readmyreport.com/te/languages",
        kn: "https://readmyreport.com/kn/languages",
        ml: "https://readmyreport.com/ml/languages",
        ta: "https://readmyreport.com/ta/languages",
        es: "https://readmyreport.com/es/languages",
        pt: "https://readmyreport.com/pt/languages",
        bn: "https://readmyreport.com/bn/languages",
        ar: "https://readmyreport.com/ar/languages",
      },
    },
    openGraph: {
      title: "ReadMyReport in your language",
      description: "Blood test results explained natively in Indian languages.",
      url,
      images: [`${base}/og-default.png`],
    },
    twitter: {
      title: "ReadMyReport in your language",
      description:
        "Blood test results explained in Hindi, Telugu, Kannada, Malayalam and Tamil — written natively, not translated.",
    },
  };
}

// All live: English, then the 5 Indian languages, then es/pt/bn/ar (LANG_EXPAND).
// No coming-soon languages remain — Spanish/Portuguese/Bengali/Arabic all shipped.
const LIVE_ORDER = ["en", "hi", "te", "kn", "ml", "ta", "es", "pt", "bn", "ar"] as const;

export default function LanguagesIndexPage() {
  const base = baseUrl();
  const url = `${base}/languages`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: "ReadMyReport in your language",
      description:
        "Blood test results explained in Hindi, Telugu, Kannada, Malayalam and Tamil — written natively, not translated.",
      url,
      aboutName: "Multilingual lab report explanations",
      aboutType: "MedicalWebPage",
    }),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Languages", url },
    ]),
  );

  return (
    <div className="px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <h1
        className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="languages-h1"
      >
        ReadMyReport in your language
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted" data-testid="languages-intro">
        Blood test results explained natively in Indian languages, plus Spanish,
        Portuguese, Bengali and Arabic. Each page is written fresh — not translated.
      </p>

      {/* NAV_UX Fix 3 — the redundant language-selector dropdown was removed from
          this hub: the 9 language cards below already select a language (the
          dropdown did nothing here). The selector remains on the parameter pages,
          where it navigates to the language variant. */}

      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {LIVE_ORDER.map((code) => {
          const count = parameterCountFor(code);
          // Each card links to that language's PARAMETER INDEX (LANG_INDEX Task 3),
          // not a specific parameter. English uses the English index at /parameters.
          const indexHref = code === "en" ? "/parameters" : `/${code}/parameters`;
          return (
            <li key={code} data-testid="language-card" data-lang={code} data-status="live">
              <Link
                href={indexHref}
                data-testid="language-card-link"
                className="block rounded-xl border border-hairline bg-surface p-5 hover:border-brand/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-2xl font-semibold text-ink">
                      {LANG_NAMES[code].native}
                    </p>
                    <p className="text-sm text-muted">{LANG_NAMES[code].english}</p>
                  </div>
                  <span
                    data-testid="language-status"
                    className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand"
                  >
                    Live
                  </span>
                </div>
                {/* Clear call to action: opens the language's full parameter index. */}
                <p className="mt-3 text-sm font-medium text-brand" data-testid="language-count">
                  {count} parameters available →
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
