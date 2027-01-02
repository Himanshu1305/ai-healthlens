import { ReportCheckCta } from "@/components/ReportCheckCta";
import { relatedLangLinks, RELATED_HEADING } from "@/lib/i18n/related-lang";
import { langParamTitle, langParamDescription } from "@/lib/seo/ctr-titles";
import { nativeRangeText } from "@/lib/i18n/range-text";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { langParamRedirect } from "@/lib/i18n/slug-redirects";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { Disclosure } from "@/components/Disclosure";
import { HINDI_PARAMETERS, getHindiParameter } from "@/content/hi/parameters";
import { getParameterPage } from "@/content/parameters/data";
import { robotsFor } from "@/lib/parameters/review-pending";
import { hindiFaqsWithRomanized } from "@/content/hi/romanized";
import { langFontClass, langFontStyle } from "@/content/i18n/fonts";
import { ParameterShareLanguageBar } from "@/components/ParameterShareLanguageBar";
import { liveLanguagesFor } from "@/content/i18n/hub";
import { hreflangFor } from "@/lib/i18n/hreflang";
import { article as articleLd, faqPage, breadcrumbList, medicalWebPage, jsonLdString } from "@/lib/seo/jsonld";

/**
 * app/hi/parameters/[slug]/page.tsx — Hindi (Devanagari) parameter pages (GROWTH
 * Tasks 6-7). inLanguage: "hi" JSON-LD, hreflang alternates to the English page,
 * an ARIA lang="hi" content region, and a visible "English version" link. Numbers
 * are the fixed, already-cited English facts (never model output).
 */
export function generateStaticParams() {
  return HINDI_PARAMETERS.map((p) => ({ slug: p.slug }));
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
  const p = getHindiParameter(slug);
  if (!p) return {};
  const base = baseUrl();
  const url = `${base}/hi/parameters/${p.slug}`;
  const enUrl = `${base}/parameters/${p.enSlug}`;
  return {
    title: `${langParamTitle("hi", p.testName, p.h1)} | ${brand.name}`,
    description: langParamDescription("hi", p.testName, p.metaDescription),
    // NIGHT1 Task 5 — the noindex switch lives on the English source page and
    // governs every language variant, so the Hindi page noindexes in lockstep.
    robots: robotsFor(getParameterPage(p.enSlug)),
    alternates: {
      canonical: url,
      // Language Hub: x-default points to the per-parameter hub (the fallback for
      // unmatched languages); en points to the English page — reciprocal cluster.
      languages: { ...hreflangFor(p.enSlug, base), hi: url, en: enUrl, "x-default": `${base}/parameters/${p.enSlug}/languages` },
    },
    openGraph: { title: langParamTitle("hi", p.testName, p.h1), description: langParamDescription("hi", p.testName, p.metaDescription), url, images: [`${base}/og-default.png`] },
  };
}

export default async function HindiParameterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getHindiParameter(slug);
  if (!p) {
    const to = langParamRedirect("hi", slug);
    if (to) permanentRedirect(to);
    notFound();
  }

  const base = baseUrl();
  const url = `${base}/hi/parameters/${p.slug}`;

  // Session 2 Task 5 — surface the common Romanised (Latin-script) search query
  // as an FAQ with a Devanagari answer, on the page and in the FAQ schema.
  const faqs = hindiFaqsWithRomanized(p);

  const jsonLd = jsonLdString(
    { ...articleLd({ headline: p.h1, description: p.metaDescription, url, datePublished: p.lastReviewed }), inLanguage: "hi" },
    // NIGHT4 — MedicalWebPage with lastReviewed + Speakable pointing at the Hindi
    // answer-first intro block, in Hindi (parity with the English parameter pages).
    medicalWebPage({
      name: p.h1,
      description: p.metaDescription,
      url,
      aboutName: p.testName,
      lastReviewed: p.lastReviewed,
      inLanguage: "hi",
      citation: [p.citation.replace(/^\[|\]$/g, "")],
      speakableSelectors: ["[data-testid='hi-intro']", "[data-testid='hi-answer']"],
    }),
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: p.testName, url },
    ]),
  );

  return (
    <div data-param-page lang="hi" style={langFontStyle("hi")} className={`${langFontClass("hi")} mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      {/* English-version link (hreflang counterpart), visible at the top. */}
      <p className="text-sm" data-testid="hi-english-link">
        <Link href={`/parameters/${p.enSlug}`} className="text-brand hover:underline">
          Read this in English →
        </Link>
      </p>

      <h1
        className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="hi-h1"
      >
        {p.h1}
      </h1>

      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="hi-intro">
        {p.intro}
      </p>

      {/* UX FIX 2 — share + language links as a prominent bar below the answer-first
          block: WhatsApp with a Hindi message + Hindi URL, and language pills (only
          versions that exist for this parameter) with Hindi marked active. */}
      <div className="mt-6">
        <ParameterShareLanguageBar
          shareRowLabel="इस पेज को शेयर करें"
          langRowLabel="अपनी भाषा में पढ़ें"
          shareMessage={`${brand.name} — ${p.testName} के बारे में सरल भाषा में जानें: ${base.replace(/^https?:\/\//, "").replace(/\/$/, "")}/hi/parameters/${p.slug}`}
          shareLabel="WhatsApp पर शेयर करें"
          languages={liveLanguagesFor(p.enSlug).map((l) => ({ code: l.code, native: l.native, href: l.href }))}
          activeCode="hi"
        />
      </div>

      <section className="mt-8" data-testid="hi-answer">
        <h2 className="font-serif text-xl font-semibold text-ink">यह टेस्ट क्या मापता है?</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.whatItMeasures}</p>
      </section>

      {/* Reference range — the fixed, cited fact. */}
      {p.rangeFact && (
        <section className="mt-8 rounded-xl border border-hairline bg-surface p-5" data-testid="hi-range">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {getParameterPage(p.enSlug)?.rangeKind === "cutoff" ? "कट-ऑफ़" : "सामान्य रेंज"}
          </h2>
          <p className="mt-2 text-ink tabular-nums" data-testid="hi-range-value">
            {nativeRangeText("hi", p.rangeFact) ?? p.rangeFact}
          </p>
          <p className="mt-2 text-xs text-muted">स्रोत (Source): {p.citation}</p>
          <p className="mt-2 text-sm text-status-warn">
            हर लैब की रेंज थोड़ी अलग हो सकती है — आपकी रिपोर्ट पर छपी रेंज ही आप पर लागू होती है।
          </p>
        </section>
      )}

      <ReportCheckCta lang="hi" source="hi-parameter" />

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">स्तर कम होने का क्या मतलब है?</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.lowMeans}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">स्तर अधिक होने का क्या मतलब है?</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.highMeans}</p>
      </section>

      {/* NIGHT4 — "what this test alone cannot tell you", in plain Hindi. Calm,
          informational; never a diagnosis. Rendered only when the page carries one. */}
      {p.cannotTellYou && (
        <section className="mt-6 rounded-xl border border-hairline bg-surface p-5" data-testid="hi-cannot-tell">
          <h2 className="font-serif text-xl font-semibold text-ink">यह टेस्ट अकेले क्या नहीं बता सकता</h2>
          <p className="mt-2 leading-relaxed text-muted">{p.cannotTellYou}</p>
        </section>
      )}

      {p.foodsNote && (
        <section className="mt-6" data-testid="hi-foods">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {p.foodHubSlug === "iron-rich-foods" ? "आयरन से भरपूर खाद्य पदार्थ" : "खाने से जुड़ी बात"}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{p.foodsNote}</p>
          {p.foodHubSlug && (
            <p className="mt-3 text-sm">
              <Link
                href={`/foods/${p.foodHubSlug}`}
                data-testid="hi-food-hub"
                className="font-medium text-brand underline underline-offset-4"
              >
                {p.foodHubSlug === "iron-rich-foods" ? "आयरन से भरपूर खाद्य पदार्थ देखें" : "इससे जुड़े खाने की चीज़ें देखें"} (English) →
              </Link>
            </p>
          )}
        </section>
      )}

      <div className="mt-8">
        <Disclosure title="अक्सर पूछे जाने वाले सवाल" testId="hi-faq">
          <dl className="space-y-4 pt-2">
            {faqs.map((f) => (
              <div key={f.q} data-testid="hi-faq-item">
                <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      {relatedLangLinks("hi", p.enSlug).length > 0 && (
        <nav className="mt-10" aria-label={RELATED_HEADING.hi} data-testid="lang-related">
          <h2 className="font-serif text-xl font-semibold text-ink">{RELATED_HEADING.hi}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {relatedLangLinks("hi", p.enSlug).map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="font-medium text-brand underline underline-offset-4">{r.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* English cross-link again at the foot + upload CTA. */}
      <section className="mt-10 rounded-xl border border-hairline bg-surface p-5">
        <p className="text-sm text-muted">
          इस टेस्ट की पूरी जानकारी अंग्रेज़ी में:{" "}
          <Link href={`/parameters/${p.enSlug}`} className="text-brand hover:underline">
            {p.testName} (English)
          </Link>
        </p>
        <Link
          href="/upload"
          className="mt-4 inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          अपनी रिपोर्ट अपलोड करें
        </Link>
      </section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
