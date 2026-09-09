import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { brand } from "@/lib/brand";
import { publishedParameterPages, getParameterPage } from "@/content/parameters/data";
import {
  liveLanguagesFor,
  languageCountFor,
  parametersWithLanguages,
  COMING_SOON,
} from "@/content/i18n/hub";

/**
 * app/parameters/[slug]/languages/page.tsx — the per-parameter LANGUAGE HUB.
 * Lists every native-language version of a parameter (English + hi/te/kn/ml/ta
 * where published) plus the coming-soon placeholders (Spanish, Portuguese). No
 * flags — native names only. x-default hreflang points to THIS hub (the fallback
 * for unmatched languages). A slug with no native versions redirects to English
 * rather than showing an empty hub.
 */
export function generateStaticParams() {
  return publishedParameterPages().map((p) => ({ slug: p.slug }));
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = getParameterPage(slug);
  if (!p) return {};
  const base = baseUrl();
  const hub = `${base}/parameters/${slug}/languages`;
  // hreflang cluster: each live language → its page; x-default → this hub.
  const languages: Record<string, string> = {};
  for (const l of liveLanguagesFor(slug)) languages[l.code] = `${base}${l.href}`;
  languages["x-default"] = hub;
  return {
    title: `${p.canonical} in your language | ${brand.name}`,
    description: `Read about the ${p.canonical} blood test in Hindi, Telugu, Kannada, Malayalam or Tamil — written natively, not translated.`,
    alternates: { canonical: hub, languages },
    openGraph: {
      title: `${p.canonical} — choose your language`,
      description: `${p.canonical} explained natively in Indian languages.`,
      url: hub,
      images: [`${base}/og-default.png`],
    },
  };
}

export default async function LanguageHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getParameterPage(slug);
  if (!p) notFound();

  const live = liveLanguagesFor(slug);
  // No native versions (English only) → redirect to the English page, never an
  // empty hub (HUB rule: must not 404 / must not show an empty hub).
  if (live.length <= 1) redirect(`/parameters/${slug}`);

  const otherParams = parametersWithLanguages()
    .filter((s) => s !== slug)
    .map((s) => ({ slug: s, name: getParameterPage(s)?.canonical ?? s }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Breadcrumb: Home → Parameters → [Parameter] → All languages */}
      <nav className="text-sm text-muted" aria-label="Breadcrumb" data-testid="hub-breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/parameters" className="hover:text-ink">Parameters</Link>
        <span className="px-1.5">/</span>
        <Link href={`/parameters/${slug}`} className="hover:text-ink">{p.canonical}</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">All languages</span>
      </nav>

      <h1
        className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="hub-h1"
      >
        {p.canonical} — choose your language
      </h1>

      <p className="mt-3 leading-relaxed text-muted" data-testid="hub-intro">
        Each page is written natively — not translated. The cited facts and
        reference ranges are the same across all languages.
      </p>

      {/* LIVE languages */}
      <section className="mt-8" data-testid="hub-live">
        <h2 className="font-serif text-xl font-semibold text-ink">Available now</h2>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {live.map((l) => (
            <li key={l.code}>
              <Link
                href={l.href}
                data-testid="live-lang-card"
                data-lang={l.code}
                className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface p-4 hover:border-brand/40"
              >
                <span className="min-w-0">
                  <span className="block break-words text-lg font-medium text-ink" data-testid="live-lang-native">
                    {l.native}
                  </span>
                  <span className="block text-sm text-muted">{l.english}</span>
                </span>
                <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">
                  Live
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* COMING SOON — static placeholders, NOT links (must not be clickable).
          Rendered only when a language is announced-but-not-built (currently none:
          es/pt/bn/ar all shipped in LANG_EXPAND). */}
      {COMING_SOON.length > 0 && (
        <section className="mt-8" data-testid="hub-coming-soon">
          <h2 className="font-serif text-xl font-semibold text-ink">Coming soon</h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {COMING_SOON.map((l) => (
              <li
                key={l.code}
                data-testid="coming-soon-card"
                data-lang={l.code}
                className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-hairline bg-transparent p-4 opacity-70"
              >
                <span className="min-w-0">
                  <span className="block break-words text-lg font-medium text-muted">{l.native}</span>
                  <span className="block text-sm text-muted">{l.english}</span>
                </span>
                <span className="shrink-0 rounded-full bg-hairline/60 px-2.5 py-0.5 text-xs font-medium text-muted">
                  Coming soon
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Other parameters that also have language versions (chip row). */}
      {otherParams.length > 0 && (
        <section className="mt-8" data-testid="other-params">
          <h2 className="font-serif text-xl font-semibold text-ink">
            Other parameters in multiple languages
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {otherParams.map((o) => (
              <Link
                key={o.slug}
                href={`/parameters/${o.slug}/languages`}
                data-testid="param-chip"
                className="rounded-full border border-hairline bg-surface px-3 py-1.5 text-sm text-ink hover:border-brand/40"
              >
                {o.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Back to the English parameter page. */}
      <p className="mt-10 text-sm">
        <Link
          href={`/parameters/${slug}`}
          data-testid="hub-back-link"
          className="text-brand hover:underline"
        >
          ← Back to {p.canonical} (English)
        </Link>
      </p>
    </div>
  );
}
