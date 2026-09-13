import Link from "next/link";
import {
  Upload,
  ScanLine,
  ClipboardList,
  Check,
  TriangleAlert,
  TrendingUp,
  Users,
  Stethoscope,
  ShieldCheck,
  Trash2,
  EyeOff,
  Lock,
  UserX,
  Ban,
  Building2,
  BadgeDollarSign,
  MessagesSquare,
  FlaskConical,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { PersonaTiles } from "@/components/PersonaTiles";
import { brand } from "@/lib/brand";
import { jsonLdString } from "@/lib/seo/jsonld";

// Session 2 Task 4 — MedicalOrganization schema identifies the publisher as a
// laboratory-medicine patient-education entity (a YMYL authority signal).
function medicalOrganizationJsonLd(): string {
  const base = brand.deployedUrl;
  return jsonLdString({
    "@context": "https://schema.org",
    "@type": "MedicalOrganization",
    name: brand.name,
    url: base,
    logo: { "@type": "ImageObject", url: `${base}/og-default.png` },
    description: "Patient education platform for blood test results",
    medicalSpecialty: "Laboratory Medicine",
  });
}

export default async function LandingPage() {
  const t = await getTranslations("landing");

  // NIGHT23 Task 34 — a 4-step explainer (was 3). "Understand" and "Prepare"
  // are now distinct steps so the promise is explicit end-to-end.
  const steps = [
    { icon: Upload, title: t("how1Title"), body: t("how1Body") },
    { icon: ScanLine, title: t("how2Title"), body: t("how2Body") },
    { icon: ClipboardList, title: t("how3Title"), body: t("how3Body") },
    { icon: MessagesSquare, title: t("how4Title"), body: t("how4Body") },
  ];

  const personaLabels = {
    routine: t("persona1Label"),
    managing: t("persona2Label"),
    pregnancy: t("persona3Label"),
    caregiver: t("persona4Label"),
    firsttime: t("persona5Label"),
  } as const;

  const trust = [
    { icon: Trash2, text: t("trust1") },
    { icon: EyeOff, text: t("trust2") },
    { icon: ShieldCheck, text: t("trust3") },
  ];

  // OVERNIGHT Phase 7 — the bold security trust strip. Every claim is true and
  // verifiable (N2/N4). SOC 2 is attributed to the infrastructure providers
  // (Supabase + Cloudflare), never claimed for ReadMyReport itself.
  const security = [
    { icon: Lock, term: t("sec1Term"), detail: t("sec1Detail") },
    { icon: Trash2, term: t("sec2Term"), detail: t("sec2Detail") },
    { icon: UserX, term: t("sec3Term"), detail: t("sec3Detail") },
    { icon: Ban, term: t("sec4Term"), detail: t("sec4Detail") },
    { icon: Building2, term: t("sec5Term"), detail: t("sec5Detail") },
    { icon: BadgeDollarSign, term: t("sec6Term"), detail: t("sec6Detail") },
  ];

  const features = [
    { icon: TrendingUp, title: t("feat1Title"), body: t("feat1Body") },
    { icon: Users, title: t("feat2Title"), body: t("feat2Body") },
    { icon: Stethoscope, title: t("feat3Title"), body: t("feat3Body") },
  ];

  const faqs = [
    { q: t("faq1Q"), a: t("faq1A", { brand: brand.name }) },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
  ];

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: medicalOrganizationJsonLd() }}
      />
      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 pt-14 pb-8 sm:px-6 sm:pt-20">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">
          {t("heroKicker")}
        </p>
        <h1 className="mt-4 max-w-3xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">
          {t("heroTitle")}
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">{t("heroSubtitle")}</p>

        {/* The finalised tagline, positioned distinctly from the body copy above
            (Phase 2.3 decision: the existing three-line hero copy stays as body;
            the tagline is a separate brand line). From lib/brand — never
            hardcoded, so it can never drift. */}
        <p
          data-testid="hero-tagline"
          className="mt-6 max-w-xl font-serif text-xl font-semibold text-brand"
        >
          {brand.tagline}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
          >
            {t("heroCta")}
          </Link>
          <p className="inline-flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            {t("uploadTrust")}
          </p>
        </div>

        {/* Trust strip */}
        <ul className="mt-10 grid gap-3 sm:grid-cols-3">
          {trust.map(({ icon: Icon, text }) => (
            <li
              key={text}
              className="flex items-start gap-3 rounded-lg border border-hairline bg-surface p-4 text-sm text-ink"
            >
              <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        {/* Day 8: the /privacy-first link the Day-5 trust strip was missing. */}
        <p className="mt-4 text-sm text-muted" data-testid="privacy-first-link">
          <Link href="/privacy-first" className="text-brand hover:underline">
            {t("privacyFirstLink")}
          </Link>
        </p>
      </section>

      {/* NIGHT23 Task 33 — compact privacy trust strip, homepage-visible (design-
          system icons, not emoji — consistent with the no-flag/no-emoji rule). */}
      <section className="mx-auto max-w-5xl px-4 pb-4 sm:px-6" data-testid="privacy-trust-strip">
        <ul className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface p-4 text-sm text-ink sm:flex-row sm:items-center sm:justify-center sm:gap-8">
          <li className="flex items-center gap-2"><Lock className="size-4 shrink-0 text-brand" aria-hidden /> Your file is never stored or sold</li>
          <li className="flex items-center gap-2"><Ban className="size-4 shrink-0 text-brand" aria-hidden /> Not used to train AI</li>
          <li className="flex items-center gap-2"><ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden /> DPDP Act 2023 compliant</li>
        </ul>
      </section>

      {/* Security trust strip (OVERNIGHT Phase 7) — a distinct, bold section that
          adds to (does not replace) the hero's three trust bullets. */}
      <section
        className="mx-auto max-w-5xl px-4 py-12 sm:px-6"
        data-testid="security-strip"
      >
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("secStripTitle")}
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {security.map(({ icon: Icon, term, detail }) => (
            <li
              key={term}
              className="flex items-start gap-3 rounded-lg border border-hairline bg-surface p-4"
            >
              <Icon className="size-5 shrink-0 translate-y-0.5 text-brand" aria-hidden />
              <span className="text-sm text-ink">
                <strong className="font-semibold">{term}</strong> — {detail}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm" data-testid="security-strip-links">
          <Link href="/security" className="font-medium text-brand hover:underline">
            {t("secStripLink")} →
          </Link>
          <Link href="/privacy-first" className="text-brand hover:underline">
            {t("secStripPrivacy")} →
          </Link>
          <Link href="/why-readmyreport" data-testid="why-link" className="text-brand hover:underline">
            {t("secStripWhy")} →
          </Link>
        </p>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("howTitle")}
        </h2>
        <ol
          className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          data-testid="how-it-works-steps"
        >
          {steps.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="rounded-lg border border-hairline bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-medium text-muted">
                  Step {i + 1}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* NIGHT23 Task 34 — persona entry tiles. A session-only context hint (no
          PII, cleared on tab close) that only frames the opening of the result. */}
      <section
        className="mx-auto max-w-5xl px-4 py-12 sm:px-6"
        data-testid="persona-section"
      >
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("personaTitle")}
        </h2>
        <p className="mt-2 max-w-xl text-muted">{t("personaLede")}</p>
        <div className="mt-6">
          <PersonaTiles labels={personaLabels} />
        </div>
      </section>

      {/* NIGHT23 Task 35 — lab-agnostic + no-test-selling positioning. Stated
          plainly on the homepage (mirrored on /why-readmyreport). */}
      <section
        className="mx-auto max-w-5xl px-4 py-12 sm:px-6"
        data-testid="positioning-strip"
      >
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("positionTitle")}
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          <li className="flex items-start gap-3 rounded-lg border border-hairline bg-surface p-4 text-sm text-ink">
            <FlaskConical className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <span>{t("positionLabAgnostic")}</span>
          </li>
          <li className="flex items-start gap-3 rounded-lg border border-hairline bg-surface p-4 text-sm text-ink">
            <Ban className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <span>{t("positionNoSelling")}</span>
          </li>
        </ul>
      </section>

      {/* Report-analyzer intent (Day 8) — natural phrasing + the existing CTA. */}
      <section
        className="mx-auto max-w-5xl px-4 py-12 sm:px-6"
        data-testid="analyze-section"
      >
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("analyzeTitle")}
        </h2>
        <p className="mt-2 max-w-xl text-muted">{t("analyzeBody")}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/upload"
            className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
          >
            {t("analyzeCta")}
          </Link>
          <Link href="/analyze" className="text-sm text-brand hover:underline">
            {t("analyzeLearnMore")}
          </Link>
        </div>
      </section>

      {/* Sample result preview — overall picture first, one amber card, NO red */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("sampleTitle")}
        </h2>
        <p className="mt-2 max-w-xl text-muted">{t("sampleLede")}</p>

        <div className="mt-6 rounded-xl border border-hairline bg-surface p-5 sm:p-6">
          {/* Summary first */}
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-status-good/10 text-status-good">
              <Check className="size-6" aria-hidden />
            </span>
            <p className="font-serif text-xl font-semibold text-ink tabular-nums">
              {t("sampleSummary")}
            </p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {/* Within-range example: green + check + label */}
            <div className="rounded-lg border border-hairline p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">
                  {t("sampleWithinExample")}
                </span>
                <span className="tabular-nums text-ink" data-numeric>
                  {t("sampleWithinValue")}
                </span>
              </div>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-status-good">
                <Check className="size-4" aria-hidden />
                {t("sampleWithinLabel")}
              </p>
            </div>

            {/* Slightly-outside: amber + triangle icon + label (never red here) */}
            <div className="rounded-lg border border-status-warn/30 bg-status-warn/5 p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">
                  {t("sampleParamName")}
                </span>
                <span className="tabular-nums text-ink" data-numeric>
                  {t("sampleParamValue")}
                </span>
              </div>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-status-warn">
                <TriangleAlert className="size-4" aria-hidden />
                {t("sampleSlightLabel")}
              </p>
              <p className="mt-2 text-sm text-muted">{t("sampleParamNote")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy declaration (Phase 4) — privacy is the differentiator, so it is
          stated plainly on the homepage. A section only; the page structure and
          the hero h1 are unchanged. Honest claims only (no banned absolutes). */}
      <section
        className="mx-auto max-w-5xl px-4 py-12 sm:px-6"
        data-testid="privacy-declaration"
      >
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("privacyTitle")}
        </h2>
        <p className="mt-2 max-w-xl text-muted">{t("privacyLede")}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { icon: EyeOff, text: t("privacyPoint1") },
            { icon: Trash2, text: t("privacyPoint2") },
            { icon: ShieldCheck, text: t("privacyPoint3") },
            { icon: EyeOff, text: t("privacyPoint4") },
          ].map(({ icon: Icon, text }, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-lg border border-hairline bg-surface p-4 text-sm text-ink"
            >
              <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <p
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-brand/30 bg-brand/5 px-4 py-3 font-medium text-ink"
          data-testid="privacy-safety-line"
        >
          <ShieldCheck className="size-5 shrink-0 text-brand" aria-hidden />
          {t("privacySafety")}
        </p>
        <p className="mt-4 text-sm">
          <Link href="/privacy-first" className="text-brand hover:underline">
            {t("privacyReadMore")} →
          </Link>
        </p>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("featuresTitle")}
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-lg border border-hairline bg-surface p-5">
              <Icon className="size-6 text-brand" aria-hidden />
              <h3 className="mt-3 text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ — question headings, answer-first */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          {t("faqTitle")}
        </h2>
        <dl className="mt-6 space-y-6">
          {faqs.map(({ q, a }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 text-muted">{a}</dd>
            </div>
          ))}
        </dl>
        <MedicalDisclaimer className="mt-8 max-w-2xl" />
      </section>
    </div>
  );
}
