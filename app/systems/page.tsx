import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { SYSTEM_INDEX } from "@/content/systems/data";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const TITLE = "Lab tests by body system";
const META =
  "Browse lab tests grouped by body system — heart and cholesterol, blood sugar, liver, kidney, thyroid and more. Each group explains what its tests look at, in plain language, never a diagnosis.";

export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/systems` },
};

/** NIGHT1B Task 10 — the /systems index. Lists all 13 body systems with the
 *  number of tests in each. Does not change any /parameters/[slug] URL. */
export default function SystemsIndex() {
  const base = baseUrl();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Body systems", url: `${base}/systems` },
    ]),
  );
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Lab tests by body system
      </h1>
      <p className="mt-4 max-w-[72ch] text-lg leading-relaxed text-ink">
        Every test on ReadMyReport belongs to one body system and may be cross-listed under others
        that read it in context. These pages group the tests so you can find the ones that go
        together. They are educational, never a diagnosis.
      </p>
      <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="systems-list">
        {SYSTEM_INDEX.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/systems/${s.slug}`}
              data-testid="system-card"
              data-system={s.slug}
              className="flex h-full flex-col gap-1 rounded-xl border border-hairline bg-surface p-4 hover:border-brand/40"
            >
              <span className="font-medium text-ink">{s.name}</span>
              <span className="text-sm text-muted">{s.description}</span>
              <span className="text-xs text-muted" data-testid="system-count">
                {s.primaryCount} {s.primaryCount === 1 ? "test" : "tests"}
                {s.secondaryCount > 0 ? ` · ${s.secondaryCount} cross-listed` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
