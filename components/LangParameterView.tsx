import { getParameterPage } from "@/content/parameters/data";
import { nativeRangeText, splitLtrRuns } from "@/lib/i18n/range-text";
import Link from "next/link";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { ReportCheckCta } from "@/components/ReportCheckCta";
import { relatedLangLinks, RELATED_HEADING } from "@/lib/i18n/related-lang";
import { Disclosure } from "@/components/Disclosure";
import { brand } from "@/lib/brand";
import { article as articleLd, faqPage, breadcrumbList, jsonLdString, medicalTest } from "@/lib/seo/jsonld";
import { langFontClass, langFontStyle } from "@/content/i18n/fonts";
import { ParameterShareLanguageBar } from "@/components/ParameterShareLanguageBar";
import { liveLanguagesFor } from "@/content/i18n/hub";
import type { LangParameterPage, LangLabels, LangConfig } from "@/content/i18n/types";

/**
 * LangParameterView — the shared renderer for the native staging-language
 * parameter pages (Telugu/Kannada/Malayalam), CONTENT_NIGHT Task 2. Written
 * natively; numbers stay in Latin digits; inLanguage set; reciprocal English link.
 */
export function LangParameterView({
  page,
  labels,
  config,
  baseUrl,
}: {
  page: LangParameterPage;
  labels: LangLabels;
  config: LangConfig;
  baseUrl: string;
}) {
  const url = `${baseUrl}/${config.code}/parameters/${page.slug}`;
  // RTL scripts (Arabic) need dir="rtl" on the wrapper or the layout breaks —
  // headings/links flip to the correct side. The numeric range stays dir="ltr"
  // below so the scientific scale always reads low→high left-to-right.
  const dir = config.code === "ar" ? "rtl" : "ltr";
  const nativeRange = nativeRangeText(config.code, page.rangeFact);
  const isCutoff = getParameterPage(page.enSlug)?.rangeKind === "cutoff";
  const related = relatedLangLinks(config.code, page.enSlug);
  const jsonLd = jsonLdString(
    { ...articleLd({ headline: page.h1, description: page.metaDescription, url, datePublished: page.lastReviewed }), inLanguage: config.htmlLang },
    faqPage(page.faqs),
    // SEO Sprint 1 (L.1) — MedicalTest schema on every non-English parameter page
    medicalTest({ name: page.testName, alternateName: [] }),
    breadcrumbList([
      { name: "Home", url: `${baseUrl}/` },
      { name: page.testName, url },
    ]),
  );

  return (
    // D4 single-margin convention: vertical rhythm via space-y (never mt-*).
    // FINAL task-4: the per-language Noto script font (empty for English). The
    // style repoints --font-serif/--font-sans to Noto so headings + body use it.
    <div
      data-param-page
      lang={config.htmlLang}
      dir={dir}
      style={langFontStyle(config.code)}
      className={`${langFontClass(config.code)} mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6 sm:py-14`}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="space-y-3">
        <p className="text-sm" data-testid="lang-english-link">
          <Link href={`/parameters/${page.enSlug}`} className="text-brand hover:underline">
            {labels.readInEnglish} →
          </Link>
        </p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="lang-h1">
          {page.h1}
        </h1>
        <p className="text-lg leading-relaxed text-ink" data-testid="lang-intro">{page.intro}</p>
      </div>

      {/* UX FIX 2 — share + language links as a prominent bar below the answer-first
          block. Language pills list only the versions that exist for this parameter;
          the current language is active. RTL on Arabic. Replaces the standalone
          WhatsApp button (consolidated here). */}
      <ParameterShareLanguageBar
        dir={dir}
        shareMessage={`${brand.name} — ${page.testName}: ${baseUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}/${config.code}/parameters/${page.slug}`}
        shareRowLabel={labels.shareRow}
        langRowLabel={labels.langRow}
        shareLabel={labels.shareWhatsApp}
        languages={liveLanguagesFor(page.enSlug).map((l) => ({ code: l.code, native: l.native, href: l.href }))}
        activeCode={config.code}
      />

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold text-ink">{labels.whatItMeasures}</h2>
        <p className="leading-relaxed text-muted">{page.whatItMeasures}</p>
      </section>

      {page.rangeFact && (
        <section className="space-y-2 rounded-xl border border-hairline bg-surface p-5" data-testid="lang-range">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {isCutoff && labels.cutoffRange ? labels.cutoffRange : labels.normalRange}
          </h2>
          {/* The range is a scientific scale — always LTR (low→high), even on an
              RTL page, so Western digits and units read left-to-right. */}
          {nativeRange ? (
            // Native wording (content/i18n/range-text.ts); numbers copied exactly.
            // On RTL pages each number+unit run stays left-to-right.
            <p className="text-ink tabular-nums" data-testid="lang-range-value" data-native="true">
              {dir === "rtl"
                ? splitLtrRuns(nativeRange).map((part, i) =>
                    part.ltr ? (
                      <bdi key={i} dir="ltr">{part.text}</bdi>
                    ) : (
                      <span key={i}>{part.text}</span>
                    ),
                  )
                : nativeRange}
            </p>
          ) : (
            <p dir="ltr" className="text-ink tabular-nums" data-testid="lang-range-value">{page.rangeFact}</p>
          )}
          <p className="text-xs text-muted">{labels.source}: {page.citation}</p>
          <p className="text-sm text-status-warn">{labels.labsVary}</p>
        </section>
      )}

      <ReportCheckCta lang={config.code} source="lang-parameter" />

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold text-ink">{labels.lowMeans}</h2>
        <p className="leading-relaxed text-muted">{page.lowMeans}</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold text-ink">{labels.highMeans}</h2>
        <p className="leading-relaxed text-muted">{page.highMeans}</p>
      </section>

      {page.cannotTellYou && (
        <section className="space-y-2 rounded-xl border border-hairline bg-surface p-5" data-testid="lang-cannot-tell">
          {labels.cannotTellYou && (
            <h2 className="font-serif text-xl font-semibold text-ink">{labels.cannotTellYou}</h2>
          )}
          <p className="leading-relaxed text-muted">{page.cannotTellYou}</p>
        </section>
      )}

      {page.foodsNote && (
        <section className="space-y-2" data-testid="lang-foods">
          <h2 className="font-serif text-xl font-semibold text-ink">{labels.foods}</h2>
          <p className="leading-relaxed text-muted">{page.foodsNote}</p>
          {page.foodHubSlug && (
            <p className="text-sm">
              <Link href={`/foods/${page.foodHubSlug}`} data-testid="lang-food-hub" className="font-medium text-brand underline underline-offset-4">
                /foods/{page.foodHubSlug} →
              </Link>
            </p>
          )}
        </section>
      )}

      {related.length > 0 && (
        <nav className="space-y-2" aria-label={RELATED_HEADING[config.code] ?? "Related"} data-testid="lang-related">
          <h2 className="font-serif text-xl font-semibold text-ink">{RELATED_HEADING[config.code] ?? "Related"}</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {related.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="font-medium text-brand underline underline-offset-4">{r.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div>
        <Disclosure title={labels.faq} testId="lang-faq">
          <dl className="space-y-4 pt-2">
            {page.faqs.map((f) => (
              <div key={f.q} className="space-y-1">
                <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      <section className="space-y-4 rounded-xl border border-hairline bg-surface p-5">
        <p className="text-sm text-muted">
          {labels.fullInfoEnglish}:{" "}
          <Link href={`/parameters/${page.enSlug}`} className="text-brand hover:underline">
            {page.testName} (English)
          </Link>
        </p>
        <Link href="/upload" className="inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95">
          {brand.name} →
        </Link>
      </section>

      <div><MedicalDisclaimer /></div>
    </div>
  );
}
