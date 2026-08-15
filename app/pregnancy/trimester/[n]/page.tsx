import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DraftBanner } from "@/components/DraftBanner";
import { ObstetricianNotice } from "@/components/ObstetricianNotice";
import {
  getTestsByTrimester,
  OBSTETRICIAN_LINE,
  TRIMESTER_LABELS,
  type Trimester,
} from "@/content/pregnancy/data";
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

const LAST_REVIEWED = "2026-08-16";
const VALID: Trimester[] = [1, 2, 3];

export function generateStaticParams() {
  return VALID.map((n) => ({ n: String(n) }));
}

function parseN(raw: string): Trimester | null {
  const n = Number(raw);
  return VALID.includes(n as Trimester) ? (n as Trimester) : null;
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ n: string }>;
}): Promise<Metadata> {
  const { n } = await params;
  const tri = parseN(n);
  if (tri === null) return {};
  const label = TRIMESTER_LABELS[tri];
  const url = `${baseUrl()}/pregnancy/trimester/${tri}`;
  return {
    title: `${label} pregnancy blood tests | ${brand.name}`,
    description: `The blood tests typically done in the ${label.toLowerCase()} of pregnancy, what each checks, and what to discuss with your obstetrician.`,
    alternates: { canonical: url },
    openGraph: { images: [`${baseUrl()}/og-default.svg`] },
  };
}

export default async function TrimesterPage({
  params,
}: {
  params: Promise<{ n: string }>;
}) {
  const { n } = await params;
  const tri = parseN(n);
  if (tri === null) notFound();

  const t = await getTranslations("pregnancy");
  const base = baseUrl();
  const label = TRIMESTER_LABELS[tri];
  const url = `${base}/pregnancy/trimester/${tri}`;
  const tests = getTestsByTrimester(tri);

  const faqs = [
    {
      q: `Which blood tests happen in the ${label.toLowerCase()}?`,
      a: `In the ${label.toLowerCase()}, antenatal care commonly includes ${tests
        .slice(0, 6)
        .map((x) => x.canonical)
        .join(", ")}${tests.length > 6 ? ", among others" : ""}. The exact tests and timing are decided by your obstetrician [WHO, 2016].`,
    },
    {
      q: `Are the reference ranges different in the ${label.toLowerCase()}?`,
      a: `For some tests, yes — thyroid and glucose in particular are read against pregnancy- or trimester-specific ranges [ATA, 2017]. Each test page names its source where trimester-specific data exists.`,
    },
    {
      q: `What should I do with a result in the ${label.toLowerCase()}?`,
      a: `Bring the full report to your obstetrician, who interprets each value for your specific pregnancy. Antenatal results are always discussed with them rather than acted on alone.`,
    },
    {
      q: `Why are anaemia and gestational diabetes checked in pregnancy?`,
      a: `They are common and manageable, and antenatal testing is designed to catch them early so your obstetrician can guide next steps.`,
    },
  ];

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: `${label} pregnancy blood tests`,
      description: `Blood tests typically done in the ${label.toLowerCase()} of pregnancy.`,
      url,
      aboutName: "Antenatal blood tests",
      lastReviewed: LAST_REVIEWED,
    }),
    faqPage(faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbPregnancy"), url: `${base}/pregnancy` },
      { name: label, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <Link href="/pregnancy" className="hover:text-ink">{t("breadcrumbPregnancy")}</Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("trimesterTitle", { label })}
      </h1>

      <ObstetricianNotice text={OBSTETRICIAN_LINE} />

      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="answer-lede">
        {t("trimesterSubtitle", { label })}
      </p>

      {<DraftBanner label={t("draftBanner")} />}
      <p className="mt-2 text-xs text-muted" data-testid="last-reviewed">
        {t("lastReviewed", { date: LAST_REVIEWED })}
      </p>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("trimesterTitle", { label })}
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2" data-testid="trimester-tests">
          {tests.map((test) => (
            <li key={test.slug}>
              <Link
                href={`/pregnancy/${test.slug}`}
                className="flex flex-col rounded-lg border border-hairline bg-surface p-3 hover:border-brand/50"
              >
                <span className="font-medium text-ink">{test.canonical}</span>
                <span className="text-xs text-muted">{test.whatItIs}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("byTrimesterTitle")}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {VALID.map((m) => (
            <li key={m}>
              <Link
                href={`/pregnancy/trimester/${m}`}
                className={`inline-flex rounded-full border px-3 py-1.5 text-sm ${
                  m === tri
                    ? "border-brand/50 bg-surface text-ink"
                    : "border-hairline text-muted hover:text-ink"
                }`}
              >
                {TRIMESTER_LABELS[m]}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8" data-testid="faq-block">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-3 space-y-4">
          {faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
              <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
