import { createServiceClient } from "@/lib/supabase/server";
import { documentsAvailable } from "@/lib/documents/store";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Check, AlertTriangle } from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import {
  PRIVACY_H1,
  PRIVACY_META,
  PRIVACY_LEDE,
  DATA_FLOW,
  COMPARISON,
  NEVER_SAY,
  NEVER_SAY_POINT,
  PROMISES,
  PRIVACY_FAQS,
  DELETION_CALLOUT,
  PRIVACY_LAWS,
  PRIVACY_LAWS_TITLE,
  SECURITY_POINTER,
  type ComparisonRow,
} from "@/content/privacy/privacy-first";
import { faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata(): Promise<Metadata> {
  const base = baseUrl();
  return {
    title: `${PRIVACY_H1} | ${brand.name}`,
    description: PRIVACY_META,
    alternates: { canonical: `${base}/privacy-first` },
    openGraph: {
      title: PRIVACY_H1,
      description:
        "Exactly what happens to your lab report when you upload it, and why this differs from pasting it into ChatGPT.",
      url: `${base}/privacy-first`,
      images: [`${base}/og-default.png`],
    },
  };
}

function StatusBadge({
  status,
  goodLabel,
  warnLabel,
}: {
  status: ComparisonRow["chatbotStatus"];
  goodLabel: string;
  warnLabel: string;
}) {
  // Colour + icon + label — never red (amber = warn is the strongest colour here).
  if (status === "good") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-status-good">
        <Check className="size-3.5" aria-hidden />
        {goodLabel}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-status-warn">
      <AlertTriangle className="size-3.5" aria-hidden />
      {warnLabel}
    </span>
  );
}

export default async function PrivacyFirstPage() {
  const t = await getTranslations("privacyFirst");
  const d = await getTranslations("documents");
  // Shown only once documents can actually be explained (migration 0035).
  const documents = await Promise.resolve()
    .then(() => documentsAvailable(createServiceClient()))
    .catch(() => false);
  const base = baseUrl();
  const url = `${base}/privacy-first`;

  const jsonLd = jsonLdString(
    faqPage(PRIVACY_FAQS),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("title"), url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">{t("title")}</span>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {PRIVACY_H1}
      </h1>

      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="answer-lede">
        {PRIVACY_LEDE}
      </p>

      {/* Data flow */}
      <section className="mt-10" data-testid="data-flow">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("dataFlowTitle")}</h2>
        <ol className="mt-4 space-y-4">
          {DATA_FLOW.map((step) => (
            <li key={step.n} className="flex gap-4">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground tabular-nums">
                {step.n}
              </span>
              <div>
                <h3 className="font-serif text-base font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 leading-relaxed text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Comparison table (core asset) */}
      <section className="mt-12" data-testid="comparison-table">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("comparisonTitle")}</h2>
        <p className="mt-2 text-sm text-muted">{t("comparisonNote")}</p>
        <div className="mt-4 overflow-hidden rounded-xl border border-hairline">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-surface text-left">
                <th className="p-3 font-medium text-ink">{t("colAspect")}</th>
                <th className="p-3 font-medium text-ink">{t("colChatbot")}</th>
                <th className="p-3 font-medium text-ink">{brand.name}</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row) => (
                <tr key={row.aspect} className="border-t border-hairline align-top">
                  <td className="p-3 font-medium text-ink">{row.aspect}</td>
                  <td className="p-3 text-muted">
                    <StatusBadge
                      status={row.chatbotStatus}
                      goodLabel={t("statusGood")}
                      warnLabel={t("statusWarn")}
                    />
                    <p className="mt-1">{row.chatbot}</p>
                  </td>
                  <td className="p-3 text-muted">
                    <StatusBadge
                      status={row.healthlensStatus}
                      goodLabel={t("statusGood")}
                      warnLabel={t("statusWarn")}
                    />
                    <p className="mt-1">{row.healthlens}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* What we will never say */}
      <section className="mt-12" data-testid="never-say">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("neverSayTitle")}</h2>
        <ul className="mt-4 space-y-2">
          {NEVER_SAY.map((item) => (
            <li key={item} className="flex gap-2 leading-relaxed text-muted">
              <span aria-hidden className="text-status-warn">—</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 leading-relaxed text-ink">{NEVER_SAY_POINT}</p>
      </section>

      {/* What we promise instead */}
      <section className="mt-12" data-testid="promises">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("promisesTitle")}</h2>
        <ul className="mt-4 space-y-2">
          {PROMISES.map((item) => (
            <li key={item} className="flex gap-2 leading-relaxed text-muted">
              <Check className="mt-1 size-4 shrink-0 text-status-good" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        {/* C9 — the technical stack lives on /security; point there, don't duplicate. */}
        <p className="mt-4 text-sm text-muted" data-testid="security-pointer">
          {SECURITY_POINTER}{" "}
          <Link href="/security" className="font-medium text-brand hover:underline">
            See Security →
          </Link>
        </p>
      </section>

      {documents && (
        <section className="mt-12" data-testid="documents-privacy">
          <h2 className="font-serif text-2xl font-semibold text-ink">{d("privacyTitle")}</h2>
          <p className="mt-4 leading-relaxed text-muted">{d("privacyBody")}</p>
        </section>
      )}

      {/* Deletion + lawful retention (FIXES4 10.6) — a user told "everything is
          deleted" who then learns invoices remain has been misled, even though
          the retention itself is lawful. So we state it plainly. */}
      <section className="mt-12" data-testid="deletion-retention">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("deletionTitle")}</h2>
        <p className="mt-4 leading-relaxed text-muted">{t("deletionBody")}</p>
        {/* C10 — the deletion controls as a distinct callout, not buried in prose. */}
        <div
          data-testid="deletion-callout"
          className="mt-4 flex items-start gap-3 rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-5"
        >
          <Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
          <div>
            <h3 className="font-serif text-lg font-semibold text-ink">{DELETION_CALLOUT.title}</h3>
            <p className="mt-1 leading-relaxed text-ink">{DELETION_CALLOUT.body}</p>
          </div>
        </div>
      </section>

      {/* OVERNIGHT2 Task 17 — the confident compliance section, as its own block. */}
      <section className="mt-12" data-testid="privacy-laws">
        <h2 className="font-serif text-2xl font-semibold text-ink">{PRIVACY_LAWS_TITLE}</h2>
        <ul className="mt-4 space-y-3">
          {PRIVACY_LAWS.map((law) => (
            <li
              key={law.framework}
              data-testid="privacy-law"
              data-status={law.status}
              className="rounded-xl border border-hairline bg-surface p-4"
            >
              <p className="font-semibold text-ink">
                {law.framework}
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                    law.status === "applies"
                      ? "bg-brand text-brand-foreground"
                      : "border border-hairline text-muted"
                  }`}
                >
                  {law.status === "applies" ? "Applies" : "Not applicable"}
                </span>
              </p>
              <p className="mt-1 leading-relaxed text-muted">{law.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section className="mt-12" data-testid="faq-block">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-4 space-y-4">
          {PRIVACY_FAQS.map((f) => (
            <div key={f.q}>
              <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
              <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Internal links (cluster) */}
      <nav className="mt-12 flex flex-wrap gap-x-4 gap-y-2 text-sm" data-testid="privacy-links" aria-label="Related">
        <Link href="/how-it-works" className="text-brand hover:underline">How it works</Link>
        <Link href="/security" className="text-brand hover:underline">Security</Link>
        <Link href="/why-readmyreport" className="text-brand hover:underline">Why not a chatbot?</Link>
        <Link href="/parameters" className="text-brand hover:underline">Lab parameters</Link>
        <Link href="/pregnancy" className="text-brand hover:underline">Pregnancy tests</Link>
      </nav>

      <section
        data-testid="privacy-cta"
        className="mt-12 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">{t("ctaTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("ctaBody")}</p>
        <Link
          href="/upload"
          className="mt-4 inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("ctaButton")}
        </Link>
      </section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </ReadingLayout>
  );
}
