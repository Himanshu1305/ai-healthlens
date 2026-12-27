import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import Link from "next/link";
import { brand } from "@/lib/brand";
import {
  publishedUnderstandPages,
  type UnderstandLanding,
  type UnderstandCondition,
  type UnderstandComparison,
} from "@/content/understand/data";

/**
 * app/understand/page.tsx — the /understand index. Lists every "results explained"
 * landing + condition page, so the whole cluster is reachable within two clicks
 * (footer → this index → any page) and no page is an orphan.
 */
export const metadata: Metadata = {
  title: `Understanding your test results | ${brand.name}`,
  description:
    "Just got a blood test result? Plain-language guides to what each value means, the normal range, and what your doctor will consider — for common Indian lab tests.",
  alternates: { canonical: `${brand.deployedUrl}/understand` },
};

export default function UnderstandIndex() {
  const all = publishedUnderstandPages();
  const conditions = all.filter((p): p is UnderstandCondition => p.kind === "condition");
  const landings = all.filter((p): p is UnderstandLanding => p.kind === "landing");
  const comparisons = all.filter((p): p is UnderstandComparison => p.kind === "comparison");

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
      <BreadcrumbJsonLd trail={[["Understanding your test results", "/understand"]]} />
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Understanding your test results
      </h1>
      <p className="mt-4 max-w-[72ch] text-lg leading-relaxed text-ink">
        Just got a lab report? These guides explain what each result means in plain
        words — the normal range, what a high or low value can mean, and what your
        doctor will consider.
      </p>

      {conditions.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-xl font-semibold text-ink">By condition</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {conditions.map((c) => (
              <li key={c.slug}>
                <Link href={`/understand/${c.slug}`} className="text-brand hover:underline">
                  {c.h1.replace(/^Understanding your /, "")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-serif text-xl font-semibold text-ink">By test</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {landings.map((l) => (
            <li key={l.slug}>
              <Link href={`/understand/${l.slug}`} className="text-brand hover:underline">
                {l.h1.replace(/^Understanding your /, "")}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {comparisons.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-xl font-semibold text-ink">Compare two tests</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {comparisons.map((c) => (
              <li key={c.slug}>
                <Link href={`/understand/${c.slug}`} className="text-brand hover:underline">
                  {c.h1.replace(/:.*$/, "")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-10 text-sm text-muted">
        <Link href="/parameters" className="text-brand hover:underline">Lab parameters</Link>
        {" · "}
        <Link href="/upload" className="text-brand hover:underline">Upload your report</Link>
      </p>
    </div>
  );
}
