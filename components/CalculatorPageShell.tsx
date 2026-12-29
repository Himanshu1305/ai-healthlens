import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import {
  faqPage,
  breadcrumbList,
  medicalWebPage,
  medicalDevice,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

export function calcBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export interface CalculatorPageContent {
  path: string;
  /** Schema / OG name, e.g. "BMI Calculator for Indians". */
  name: string;
  /** Short breadcrumb label. */
  crumb: string;
  h1: string;
  intro: string;
  description: string;
  aboutName: string;
  purpose: string;
  lastReviewed: string;
  disclaimer: string;
  ctaTitle: string;
  ctaBody: string;
  faqs: { q: string; a: string }[];
  related: { label: string; href: string; note: string }[];
  sources: string[];
}

/**
 * Shared page layout for the Sprint-2 calculators (BMI, HOMA-IR, anion gap,
 * corrected calcium): MedicalWebPage + MedicalDevice + FAQ + breadcrumb
 * JSON-LD, visible breadcrumb, disclaimer, upload CTA, related links, FAQs,
 * sources and the medical disclaimer.
 */
export function CalculatorPageShell({
  c,
  calculator,
  children,
}: {
  c: CalculatorPageContent;
  calculator: ReactNode;
  children?: ReactNode;
}) {
  const base = calcBaseUrl();
  const url = `${base}${c.path}`;
  const jsonLd = jsonLdString(
    medicalWebPage({
      name: c.name,
      description: c.description,
      url,
      aboutName: c.aboutName,
      aboutType: "MedicalTest",
      lastReviewed: c.lastReviewed,
      citation: c.sources,
    }),
    medicalDevice({ name: c.name, description: c.description, url, purpose: c.purpose }),
    faqPage(c.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Calculators", url: `${base}/calculators` },
      { name: c.crumb, url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14" related={c.related}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/calculators" className="hover:text-ink">Calculators</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        {c.h1}
      </h1>
      <p className="pt-4 text-lg leading-relaxed text-muted">{c.intro}</p>

      <div className="pt-8">{calculator}</div>

      <p className="pt-4 text-sm text-muted" data-testid="calculator-disclaimer">
        {c.disclaimer}
      </p>

      {children}

      <div className="pt-12">
      <section
        className="rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-5 sm:p-6"
        data-testid="calculator-cta"
      >
        <h2 className="font-serif text-xl font-semibold text-ink">{c.ctaTitle}</h2>
        <p className="pt-1.5 text-sm text-muted">{c.ctaBody}</p>
        <div className="pt-3">
          <Link
            href="/upload"
            className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            Upload your blood test report →
          </Link>
        </div>
      </section>
      </div>

      <section className="pt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Related tests and guides</h2>
        <ul className="space-y-2 pt-4 text-muted">
          {c.related.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="font-medium text-brand hover:underline">
                {l.label}
              </Link>{" "}
              — {l.note}
            </li>
          ))}
        </ul>
      </section>

      <section className="pt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="space-y-6 pt-6">
          {c.faqs.map(({ q, a }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="pt-2 leading-relaxed text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="pt-10">
        <h2 className="font-serif text-xl font-semibold text-ink">Sources</h2>
        <ul className="list-disc space-y-1 pl-5 pt-3 text-sm text-muted">
          {c.sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <div className="pt-10">
        <MedicalDisclaimer className="max-w-2xl" />
      </div>
    </ReadingLayout>
  );
}

/** A simple bands table used by the calculator pages. */
export function BandsTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto pt-4">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-hairline text-left text-muted">
            {head.map((h) => (
              <th key={h} className="py-2 pr-4 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-hairline">
              {r.map((cell, j) => (
                <td key={j} className={`py-2 pr-4 ${j === 0 ? "font-medium text-ink" : "text-muted"}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="pt-12">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function Formula({ text }: { text: string }) {
  return (
    <div className="pt-3">
      <pre className="overflow-x-auto rounded-lg border border-hairline bg-surface p-4 text-xs leading-relaxed text-ink sm:text-sm">
        {text}
      </pre>
    </div>
  );
}
