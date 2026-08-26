import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DraftBanner } from "@/components/DraftBanner";
import { shouldShowDraftBanner } from "@/lib/publish";
import { Disclosure } from "@/components/Disclosure";
import { QuestionGroups } from "@/components/QuestionGroups";
import type { MechanicsPage } from "@/content/learn/report-mechanics";

/**
 * Day 8 — shared renderer for a report-mechanics page (pillar or sub-page).
 * Answer-first opening, question-form H2 sections, an FAQ block, a Sources list,
 * a draft banner + last-reviewed date. Margin-bottom convention throughout.
 */
export async function MechanicsArticle({
  page,
  children,
}: {
  page: MechanicsPage;
  /** Extra content (e.g. the dummy report on the pillar) rendered after the lede. */
  children?: React.ReactNode;
}) {
  const t = await getTranslations("mechanics");

  return (
    <article>
      <h1 className="mb-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {page.h1}
      </h1>

      {/* Answer-first opening (AI engines quote this; server-rendered). */}
      <p className="mb-4 text-lg leading-relaxed text-ink" data-testid="answer">
        {page.answer}
      </p>

      {/* Phase 3 (C1) — the actual letters the lab prints, as styled chips
          (never a flag symbol). */}
      {page.letterChips && page.letterChips.length > 0 && (
        <div className="mb-4 flex gap-2" data-testid="letter-chips" aria-hidden>
          {page.letterChips.map((c) => (
            <span
              key={c}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand/40 bg-brand/10 font-serif text-base font-semibold text-brand"
            >
              {c}
            </span>
          ))}
        </div>
      )}

      {/* Phase 3 — prominent "What the science says" note. */}
      {page.scienceNote && (
        <p
          className="mb-6 rounded-lg border border-brand/30 bg-brand/5 p-4 leading-relaxed text-ink"
          data-testid="science-note"
        >
          {page.scienceNote}
        </p>
      )}

      {shouldShowDraftBanner(page.reviewed) && <DraftBanner label={t("draftBanner")} />}
      <p className="mb-6 text-xs text-muted" data-testid="last-reviewed">
        {t("lastReviewed", { date: page.lastReviewed })}
      </p>

      {children}

      {page.sections.map((s) => (
        <section key={s.h2} className="mb-6">
          <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{s.h2}</h2>
          {s.paragraphs.map((p, i) => (
            <p key={i} className="mb-2 leading-relaxed text-muted">
              {p}
            </p>
          ))}
          {s.bullets && (
            <ul className="list-disc space-y-1 pl-5 text-muted">
              {s.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {/* Phase 3 (C3) — a real, responsive HTML table. The overflow-x-auto
          wrapper keeps wide tables from causing horizontal scroll at 390px. */}
      {page.tableHtml && (
        <div
          className="mb-8 overflow-x-auto"
          data-testid="mechanics-table"
        >
          <div
            className="mechanics-table min-w-full"
            dangerouslySetInnerHTML={{ __html: page.tableHtml }}
          />
        </div>
      )}

      {/* Phase 3 — grouped, specific doctor questions. */}
      {page.questionGroups && page.questionGroups.length > 0 && (
        <div className="mb-8">
          <QuestionGroups
            groups={page.questionGroups}
            title={t("questionsTitle")}
            testId="doctor-questions"
          />
        </div>
      )}

      {/* FAQ (FAQPage schema on the page). Content always in the HTML. */}
      <div className="mb-8">
        <Disclosure title={t("faqTitle")} testId="faq-block">
          <dl className="space-y-4 pt-2">
            {page.faqs.map((f) => (
              <div key={f.q}>
                <dt className="mb-1 font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      {/* Sources */}
      <div className="mb-8">
        <Disclosure title={t("sourcesTitle")} testId="sources">
          <ul className="space-y-1.5 pt-2 text-sm text-muted">
            {page.sources.map((s) => (
              <li key={s.body + s.detail}>
                <span className="font-medium text-ink">
                  {s.body}
                  {s.year ? ` (${s.year})` : ""}
                </span>
                {s.detail ? ` — ${s.detail}` : ""}
              </li>
            ))}
          </ul>
        </Disclosure>
      </div>

      <section
        data-testid="mechanics-cta"
        className="mb-10 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="mb-1 font-serif text-lg font-semibold text-ink">{t("ctaTitle")}</h2>
        <p className="mb-4 text-sm text-muted">{t("ctaBody")}</p>
        <Link
          href="/upload"
          className="inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("ctaButton")}
        </Link>
      </section>

      <MedicalDisclaimer />
    </article>
  );
}
