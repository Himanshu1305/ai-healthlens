import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import {
  LANG_NAMES,
  parameterCountFor,
  topParameterLinksFor,
} from "@/content/i18n/hub";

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
    alternates: { canonical: url },
    openGraph: {
      title: "ReadMyReport in your language",
      description: "Blood test results explained natively in Indian languages.",
      url,
      images: [`${base}/og-default.png`],
    },
  };
}

// English, Hindi, Telugu, Kannada, Malayalam, Tamil — then coming soon.
const LIVE_ORDER = ["en", "hi", "te", "kn", "ml", "ta"] as const;
const COMING_ORDER = ["es", "pt"] as const;

export default function LanguagesIndexPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <h1
        className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="languages-h1"
      >
        ReadMyReport in your language
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted" data-testid="languages-intro">
        Blood test results explained natively in Indian languages, with Spanish
        and Portuguese coming soon. Each page is written fresh — not translated.
      </p>

      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {LIVE_ORDER.map((code) => {
          const count = parameterCountFor(code);
          const links = topParameterLinksFor(code);
          // The whole card links to this language's most popular parameter page
          // (haemoglobin). The three popular-parameter labels below are shown as
          // non-interactive tags — nesting <a> inside the card <a> is invalid HTML.
          const hemoglobinHref =
            code === "en" ? "/parameters/hemoglobin" : `/${code}/parameters/hemoglobin`;
          return (
            <li key={code} data-testid="language-card" data-lang={code} data-status="live">
              <Link
                href={hemoglobinHref}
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
                <p className="mt-3 text-sm text-muted" data-testid="language-count">
                  {count} parameters available
                </p>
                {links.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {links.map((l) => (
                      <span
                        key={l.href}
                        className="rounded-full border border-hairline bg-paper px-3 py-1.5 text-sm text-muted"
                      >
                        {l.label}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            </li>
          );
        })}

        {COMING_ORDER.map((code) => (
          <li
            key={code}
            data-testid="language-card"
            data-lang={code}
            data-status="coming-soon"
            className="rounded-xl border border-dashed border-hairline bg-transparent p-5 opacity-70"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words text-2xl font-semibold text-muted">
                  {LANG_NAMES[code].native}
                </p>
                <p className="text-sm text-muted">{LANG_NAMES[code].english}</p>
              </div>
              <span
                data-testid="language-status"
                className="shrink-0 rounded-full bg-hairline/60 px-2.5 py-0.5 text-xs font-medium text-muted"
              >
                Coming soon
              </span>
            </div>
            <p className="mt-3 text-sm text-muted" data-testid="language-count">
              0 parameters available
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
