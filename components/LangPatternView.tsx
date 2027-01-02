import { ReportCheckCta } from "@/components/ReportCheckCta";
import Link from "next/link";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { Disclosure } from "@/components/Disclosure";
import type { LangPatternPage } from "@/content/i18n/pattern-types";
import type { PatternPage } from "@/content/patterns/types";

/**
 * components/LangPatternView.tsx — NIGHT5 Group E. The shared server view for a
 * natively-written language pattern page (Spanish, Portuguese, …). Renders the
 * comfort note, why-read-together, benign-first common causes, the parameter links,
 * what-it-cannot-determine, and FAQs — with per-language section headings supplied
 * by the route. The JSON-LD (MedicalWebPage + FAQPage + breadcrumb) is emitted by
 * the route so it can set inLanguage/urls.
 */
export interface LangPatternLabels {
  breadcrumb: string;
  whyTogether: string;
  commonCauses: string;
  whatDoctorsLookAt: string;
  cannotDetermine: string;
  faq: string;
  englishLink: string;
}

export function LangPatternView({
  lang,
  pattern,
  en,
  labels,
  indexHref,
  paramHref,
  testPrefix,
}: {
  lang: string;
  pattern: LangPatternPage;
  en: PatternPage;
  labels: LangPatternLabels;
  indexHref: string;
  paramHref: (enSlug: string) => string;
  testPrefix: string;
}) {
  return (
    <div lang={lang} className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href={indexHref} className="hover:text-ink">{labels.breadcrumb}</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid={`${testPrefix}-h1`}>
        {pattern.h1}
      </h1>

      <p data-testid={`${testPrefix}-comfort`} className="rounded-xl border border-brand/20 bg-brand/5 p-4 text-lg leading-relaxed text-ink sm:p-5">
        {pattern.comfortNote}
      </p>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold text-ink">{labels.whyTogether}</h2>
        <p className="leading-relaxed text-muted">{pattern.whyTogether} [{en.source.body}].</p>
      </section>

      <ReportCheckCta lang={lang} source="lang-pattern" />

      <section className="space-y-2" data-testid={`${testPrefix}-common-causes`}>
        <h2 className="font-serif text-xl font-semibold text-ink">{labels.commonCauses}</h2>
        <ul className="space-y-2 text-muted">
          {pattern.commonCauses.map((c, i) => (
            <li key={i}>{c.cause} [{c.sourceBody}]</li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold text-ink">{labels.whatDoctorsLookAt}</h2>
        <ul className="space-y-2">
          {en.params.map((x) => (
            <li key={x.paramSlug}>
              <Link href={paramHref(x.paramSlug)} data-testid={`${testPrefix}-param-link`} className="font-medium text-brand underline underline-offset-4">
                {x.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2" data-testid={`${testPrefix}-cannot-determine`}>
        <h2 className="font-serif text-xl font-semibold text-ink">{labels.cannotDetermine}</h2>
        <p className="leading-relaxed text-muted">{pattern.cannotDetermine}</p>
      </section>

      <div>
        <Disclosure title={labels.faq} testId={`${testPrefix}-faq`}>
          <dl className="space-y-4 pt-2">
            {pattern.faqs.map((f) => (
              <div key={f.q} className="space-y-1">
                <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      <p className="text-sm">
        <Link href={`/patterns/${pattern.slug}`} data-testid={`${testPrefix}-english-link`} className="text-brand hover:underline">
          {labels.englishLink}
        </Link>
      </p>

      <div>
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
