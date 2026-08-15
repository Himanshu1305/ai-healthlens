import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DraftBanner } from "@/components/DraftBanner";
import { ObstetricianNotice } from "@/components/ObstetricianNotice";
import {
  PREGNANCY_TESTS,
  OBSTETRICIAN_LINE,
  PREGNANCY_PILLAR_INTRO,
  TRIMESTER_LABELS,
} from "@/content/pregnancy/data";
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

const LAST_REVIEWED = "2026-08-16";

const PILLAR_FAQS = [
  {
    q: "Which blood tests are done during pregnancy?",
    a: "Antenatal care includes a fixed schedule of tests such as hemoglobin, blood group and Rh, thyroid (TSH), glucose/OGTT for gestational diabetes, iron studies, urine routine, and routine infection screening — the exact set and timing are decided by your obstetrician [WHO, 2016].",
  },
  {
    q: "Do pregnancy blood tests use different reference ranges?",
    a: "Some do. Values such as TSH and thyroid hormones are read against trimester-specific ranges, and glucose thresholds in pregnancy differ from those outside pregnancy [ATA, 2017]. Each test page shows the named source where trimester-specific data exists.",
  },
  {
    q: "Are anaemia and gestational diabetes in pregnancy serious?",
    a: "They are common and manageable, and catching them early is exactly what antenatal testing is designed to do. Your obstetrician will guide what happens next — that is why these results are always discussed with them rather than acted on alone.",
  },
  {
    q: "When in pregnancy are these tests done?",
    a: "Testing follows the antenatal schedule, from a first-trimester booking panel through second-trimester glucose testing to third-trimester checks. Use the trimester views below to see what typically happens when.",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pregnancy");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return {
    title: `${t("pillarTitle")} | ${brand.name}`,
    description:
      "Which pregnancy blood tests happen in each trimester, what they check, the ranges where published, and what to discuss with your obstetrician.",
    alternates: { canonical: `${base}/pregnancy` },
    openGraph: { images: [`${base}/og-default.svg`] },
  };
}

export default async function PregnancyPillarPage() {
  const t = await getTranslations("pregnancy");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const url = `${base}/pregnancy`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: t("pillarTitle"),
      description: PREGNANCY_PILLAR_INTRO,
      url,
      aboutName: "Antenatal blood tests",
      aboutType: "MedicalTest",
      lastReviewed: LAST_REVIEWED,
    }),
    faqPage(PILLAR_FAQS),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbPregnancy"), url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">{t("breadcrumbPregnancy")}</span>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("pillarTitle")}
      </h1>

      <ObstetricianNotice text={OBSTETRICIAN_LINE} />

      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="answer-lede">
        {PREGNANCY_PILLAR_INTRO}
      </p>

      {<DraftBanner label={t("draftBanner")} />}
      <p className="mt-2 text-xs text-muted" data-testid="last-reviewed">
        {t("lastReviewed", { date: LAST_REVIEWED })}
      </p>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("byTrimesterTitle")}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <li key={n}>
              <Link
                href={`/pregnancy/trimester/${n}`}
                className="flex flex-col rounded-lg border border-hairline bg-surface p-4 hover:border-brand/50"
              >
                <span className="font-medium text-ink">
                  {TRIMESTER_LABELS[n as 1 | 2 | 3]}
                </span>
                <span className="text-xs text-muted">
                  {t("viewTrimester", { label: TRIMESTER_LABELS[n as 1 | 2 | 3] })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("allTestsTitle")}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2" data-testid="pregnancy-tests">
          {PREGNANCY_TESTS.map((test) => (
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

      <section className="mt-8" data-testid="faq-block">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-3 space-y-4">
          {PILLAR_FAQS.map((f) => (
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
