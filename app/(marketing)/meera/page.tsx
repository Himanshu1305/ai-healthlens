import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  Salad,
  Activity,
  BookOpen,
  MessageCircleQuestion,
  Ban,
  Stethoscope,
  HeartHandshake,
} from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { MeeraAccess } from "@/components/MeeraAccess";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

/**
 * app/(marketing)/meera/page.tsx — the dedicated, INDEXED Meera page (OVERNIGHT
 * Phase 2, N6). Full SEO: title, meta description, canonical, OG and structured
 * data. It ranks for "AI health guide" / "ask about my lab results". Free users
 * get a warm upsell to /pricing — never a broken state (N5). Honesty is a feature:
 * the "what Meera won't do" section is stated plainly (no diagnosis, no meds).
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meera");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const title = `${t("metaTitle")} | ${brand.name}`;
  const description = t("metaDescription", { brand: brand.name });
  return {
    title,
    description,
    alternates: { canonical: `${base}/meera` },
    openGraph: {
      title,
      description,
      url: `${base}/meera`,
      images: [`${base}/og-default.png`],
    },
    twitter: {
      title,
      description,
    },
  };
}

export default async function MeeraPage() {
  const t = await getTranslations("meera");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;

  const canHelp = [
    { icon: Salad, text: t("canHelp1") },
    { icon: Activity, text: t("canHelp2") },
    { icon: BookOpen, text: t("canHelp3") },
    { icon: MessageCircleQuestion, text: t("canHelp4") },
  ];
  const wont = [t("wont1"), t("wont2"), t("wont3")];
  const how = [t("how1"), t("how2"), t("how3")];

  // Structured data — a WebPage describing the Meera feature so a search engine
  // understands the page (N6). No fabricated ratings or claims.
  const jsonLd = jsonLdString(
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${t("metaTitle")} | ${brand.name}`,
      description: t("metaDescription", { brand: brand.name }),
      url: `${base}/meera`,
      isPartOf: { "@type": "WebSite", name: brand.name, url: base },
    },
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Meera", url: `${base}/meera` },
    ]),
  );
  const compareRows = [
    { label: t("compareRow1"), free: true, pro: true },
    { label: t("compareRow2"), free: true, pro: true },
    { label: t("compareRow3"), free: true, pro: true },
    { label: t("compareRow4"), free: false, pro: true },
    { label: t("compareRow5"), free: false, pro: true },
    { label: t("compareRow6"), free: false, pro: true },
  ];

  return (
    <ReadingLayout className="py-8 sm:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      {/* Hero — tight, no wasted vertical space (N6.1). The Pro callout is the
          SECOND thing after the title so a reader knows Meera is Pro-only before
          scrolling (N6.2). The illustration is an original SVG (N6, A5). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/meera-hero.svg"
        alt={t("heroImageAlt")}
        data-testid="meera-hero-illustration"
        width={96}
        height={96}
        className="size-24"
      />
      <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("heroTitle")}
      </h1>
      <p className="mt-2 text-lg font-medium text-ink">{t("heroSubtitle")}</p>

      {/* Pro callout — in the hero, above the fold at 390px (N6.2, N8 copy).
          OVERNIGHT2 Task 24: bg-brand/5 read as a faint wash (the Task-8 lesson);
          use the visible brand-wash surface + a solid rail so the callout is
          unmistakable above the fold.
          SIDEBAR_PRICING Fix 2: MeeraAccess (a client island) tailors this to the
          visitor — signed-out get a sign-up prompt too, free keep this upgrade
          callout, Pro see a direct-entry callout instead. The static callout below
          is the SSR/indexed default (crawlers + no-JS + first paint). */}
      <div className="mt-4">
      <MeeraAccess>
        <section
          data-testid="meera-upsell"
          className="rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-4 sm:p-5"
        >
          <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
            <HeartHandshake className="size-5 shrink-0 text-brand" aria-hidden />
            {t("upsellTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-muted">{t("upsellBody")}</p>
          <Link
            href="/pricing"
            data-testid="meera-upsell-cta"
            className="mt-3 inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            {t("upsellCta")} →
          </Link>
        </section>
      </MeeraAccess>
      </div>

      <p className="mt-5 text-muted">{t("heroBody")}</p>
      <Link
        href="/upload"
        data-testid="meera-hero-cta"
        className="mt-4 inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
      >
        {t("heroCta")} →
      </Link>

      {/* Start here — the 3-step flow for a free user, visible at a glance (N6.4):
          upload (free) → upgrade to Pro → ask Meera. */}
      <section className="mt-10" data-testid="meera-start-here">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("startHereTitle")}</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {how.map((step, i) => (
            <li
              key={step}
              className="flex gap-3 rounded-xl border border-hairline bg-surface p-4"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground tabular-nums">
                {i + 1}
              </span>
              <span className="pt-1 text-sm text-ink">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* What Meera can help with */}
      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("canHelpTitle")}</h2>
        <ul className="mt-5 space-y-3">
          {canHelp.map(({ icon: Icon, text }) => (
            <li key={text} className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="pt-1.5 text-ink">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* SEO Sprint 1 (A.2) — a sample exchange: the strongest signal for
          "ask about blood test results" queries, and it shows the product. */}
      <section className="mt-10" data-testid="meera-sample-conversation">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("sampleTitle")}</h2>
        <p className="mt-2 text-sm text-muted">{t("sampleIntro")}</p>
        <div className="mt-5 space-y-4">
          <div className="ml-auto max-w-[90%] rounded-xl border border-hairline bg-surface p-4 sm:max-w-[80%]">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("sampleQLabel")}</p>
            <p className="mt-1 text-ink">{t("sampleQ")}</p>
          </div>
          <div className="max-w-[95%] rounded-xl border border-brand/30 bg-brand-wash p-4 sm:max-w-[85%]">
            <p className="text-xs font-medium uppercase tracking-wide text-brand">{t("sampleALabel")}</p>
            <p className="mt-1 text-ink">{t("sampleA1")}</p>
            <p className="mt-3 text-ink">{t("sampleA2")}</p>
            <p className="mt-3 text-ink">{t("sampleA3")}</p>
          </div>
        </div>
      </section>

      {/* Free vs Pro — what you can ask with each (Meera is Pro-only). */}
      <section className="mt-10" data-testid="meera-free-vs-pro">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("compareTitle")}</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-muted">
                <th className="py-2 pr-4 font-medium">{t("compareFeature")}</th>
                <th className="px-2 py-2 text-center font-medium">{t("compareFree")}</th>
                <th className="px-2 py-2 text-center font-medium">{t("comparePro")}</th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((r) => (
                <tr key={r.label} className="border-b border-hairline">
                  <td className="py-2.5 pr-4 text-ink">{r.label}</td>
                  {[r.free, r.pro].map((on, i) => (
                    <td key={i} className="px-2 py-2.5 text-center">
                      <span className={on ? "font-medium text-brand" : "text-muted"}>
                        <span aria-hidden>{on ? "✓" : "—"}</span>
                        <span className="sr-only">{on ? t("yes") : t("no")}</span>
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* What Meera won't do — honesty builds trust */}
      <section className="mt-10 rounded-xl border border-hairline bg-surface p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
          <Ban className="size-5 text-brand" aria-hidden />
          {t("wontTitle")}
        </h2>
        <p className="mt-2 text-muted">{t("wontIntro")}</p>
        <ul className="mt-4 space-y-2">
          {wont.map((w) => (
            <li key={w} className="flex gap-2 text-ink">
              <Stethoscope className="size-4 shrink-0 translate-y-0.5 text-muted" aria-hidden />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Secondary CTA below the fold — the upgrade path (A.2). */}
      <section
        data-testid="meera-bottom-cta"
        className="mt-10 rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-5 sm:p-6"
      >
        <h2 className="font-serif text-xl font-semibold text-ink">{t("bottomCtaTitle")}</h2>
        <p className="mt-1.5 text-sm text-muted">{t("bottomCtaBody")}</p>
        <Link
          href="/pricing"
          data-testid="meera-bottom-cta-link"
          className="mt-3 inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("bottomCta")} →
        </Link>
      </section>

      {/* Bottom illustration — a warm, original SVG of understanding-through-
          conversation (N6, A5). Full-width; the 16:9 viewBox reflows at 390px. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/meera-conversation.svg"
        alt={t("bottomImageAlt")}
        data-testid="meera-bottom-illustration"
        width={640}
        height={360}
        className="mt-12 w-full rounded-xl"
      />

      <MedicalDisclaimer className="mt-10" />
    </ReadingLayout>
  );
}
