import Link from "next/link";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { BODY_SYSTEMS, SYSTEM_SLUGS } from "@/content/systems/taxonomy";
import { BLOG_ARTICLES } from "@/content/blog";
import type { HomeDict } from "@/content/home/i18n/types";
import { fill, guideHref } from "@/lib/i18n/home-format";

/**
 * ExploreLinks — homepage crawl hub (Dec 2026). Google had "discovered but not
 * indexed" ~410 pages; the homepage is the most-crawled page and linked to only
 * six deep pages. This block links every content hub plus the tests Search
 * Console already shows the site for most, so they are crawled sooner.
 */
const HUBS = [
  { href: "/parameters", label: "All 180+ blood tests" },
  { href: "/patterns", label: "Result patterns" },
  { href: "/understand", label: "Understand your results" },
  { href: "/conditions", label: "Tests by condition" },
  { href: "/foods", label: "Foods by nutrient" },
  { href: "/learn", label: "Guides" },
  { href: "/calculators", label: "Calculators" },
  { href: "/languages", label: "Read in your language" },
] as const;

const POPULAR_TESTS = [
  { href: "/parameters/alkaline-phosphatase-alp", label: "Alkaline phosphatase" },
  { href: "/parameters/tsh", label: "TSH" },
  { href: "/parameters/hba1c", label: "HbA1c" },
  { href: "/parameters/vitamin-d-25-oh", label: "Vitamin D" },
  { href: "/parameters/crp", label: "CRP" },
  { href: "/parameters/esr", label: "ESR" },
  { href: "/parameters/rheumatoid-factor", label: "Rheumatoid factor" },
  { href: "/parameters/parathyroid-hormone-pth", label: "Parathyroid hormone (PTH)" },
  { href: "/parameters/bnp", label: "BNP" },
  { href: "/parameters/pt-prothrombin-time", label: "Prothrombin time" },
  { href: "/parameters/d-dimer", label: "D-dimer" },
  { href: "/parameters/ferritin", label: "Ferritin" },
  { href: "/parameters/neutrophils", label: "Neutrophils" },
  { href: "/parameters/mchc", label: "MCHC" },
  { href: "/parameters/rdw", label: "RDW" },
  { href: "/parameters/uric-acid", label: "Uric acid" },
  { href: "/parameters/total-cholesterol", label: "Total cholesterol" },
  { href: "/parameters/egfr", label: "eGFR" },
  { href: "/parameters/homocysteine", label: "Homocysteine" },
  { href: "/parameters/fsh", label: "FSH" },
] as const;

const NEW_GUIDES = [
  { href: "/learn/understanding-results/high-neutrophils-low-lymphocytes", label: "High neutrophils, low lymphocytes" },
  { href: "/learn/understanding-results/high-mchc-blood-test", label: "High MCHC" },
  { href: "/learn/understanding-results/high-rdw-low-mcv", label: "High RDW, low MCV" },
  { href: "/learn/reading-your-report", label: "How to read your report" },
  { href: "/best-ai-medical-report-readers", label: "Best AI report readers" },
  { href: "/parents-health", label: "Parents' health" },
  { href: "/calculators/biological-age", label: "Biological age calculator" },
] as const;

function InlineLinks({ title, items, testId }: { title: string; items: readonly { href: string; label: string }[]; testId: string }) {
  return (
    <p className="text-[13px] leading-7 text-muted" data-testid={testId}>
      <span className="pe-2 font-bold text-ink">{title}</span>
      {items.map((i, n) => (
        <span key={i.href}>
          {n > 0 && <span aria-hidden> · </span>}
          <Link href={i.href} className="text-muted hover:text-brand hover:underline">
            {i.label}
          </Link>
        </span>
      ))}
    </p>
  );
}

const VISIBLE = 7;

/**
 * The homepage "test library": every one of the 180 parameter guides, grouped by
 * body system (first 7 visible, the rest one click away in a <details>, still in
 * the HTML for crawlers), followed by compact rows of hubs, most-read tests and
 * new guides. Server component — plain links, no JS.
 */
export function ExploreLinks({
  t,
  lang,
  guides,
}: {
  t: HomeDict["library"];
  lang: string;
  guides: Record<string, string>;
}) {
  // Hubs that exist in the page's language point there; the rest stay English.
  const hubHref = (href: string) => {
    if (lang === "en") return href;
    if (href === "/parameters") return `/${lang}/parameters`;
    if (href === "/patterns" && ["hi", "es", "pt"].includes(lang)) return `/${lang}/patterns`;
    return href;
  };
  const local = (items: readonly { href: string; label: string }[], names: Record<string, string>) =>
    items.map((i) => ({ href: hubHref(i.href), label: names[i.href] ?? i.label }));
  const groups = SYSTEM_SLUGS.map((slug) => ({
    slug,
    name: t.systems[slug] ?? BODY_SYSTEMS[slug].name,
    pages: PARAMETER_PAGES.filter((p) => p.primarySystem === slug),
  })).filter((g) => g.pages.length > 0);

  return (
    <section className="w-full border-t border-hairline bg-surface" data-testid="explore-links" aria-labelledby="home-library">
      <div className="mx-auto max-w-[1560px] px-5 pb-5 pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
          <h2 id="home-library" className="font-serif text-2xl font-bold text-ink">
            {t.title}{" "}
            <span className="font-sans text-[15px] font-semibold text-muted">
              {fill(t.sub, { n: PARAMETER_PAGES.length, m: groups.length })}
            </span>
          </h2>
          <Link href={hubHref("/parameters")} className="text-[15px] font-bold text-brand hover:underline">
            {t.browseAll}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 pb-3.5 sm:grid-cols-4 lg:grid-cols-7">
          {groups.map((g) => (
            <div key={g.slug} data-testid="library-group">
              <Link href={`/systems/${g.slug}`} className="block pb-1 text-[13px] font-bold text-ink hover:text-brand">
                {g.name} <span className="text-brand">{g.pages.length}</span>
              </Link>
              {g.pages.slice(0, VISIBLE).map((p) => (
                <Link key={p.slug} href={guideHref(guides, p.slug)} className="block text-[12.5px] leading-7 text-muted hover:text-brand">
                  {p.canonical}
                </Link>
              ))}
              {g.pages.length > VISIBLE && (
                <details className="group">
                  <summary className="cursor-pointer list-none text-[12.5px] font-bold leading-7 text-brand">
                    {fill(t.more, { n: g.pages.length - VISIBLE })}
                  </summary>
                  {g.pages.slice(VISIBLE).map((p) => (
                    <Link key={p.slug} href={guideHref(guides, p.slug)} className="block text-[12.5px] leading-7 text-muted hover:text-brand">
                      {p.canonical}
                    </Link>
                  ))}
                </details>
              )}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1 border-t border-hairline pt-3">
          <InlineLinks title={t.browseRow} items={local(HUBS, t.hubs)} testId="explore-hubs" />
          <InlineLinks title={t.popularRow} items={POPULAR_TESTS.map((i) => ({ href: guideHref(guides, i.href.replace("/parameters/", "")), label: t.popular[i.href] ?? i.label }))} testId="explore-popular" />
          <InlineLinks title={t.guidesRow} items={local(NEW_GUIDES, t.guides)} testId="explore-guides" />
          <InlineLinks title={t.blogRow} items={BLOG_ARTICLES.map((a) => ({ href: `/blog/${a.slug}`, label: t.blog[a.slug] ?? a.title.split(":")[0].trim() }))} testId="explore-blog" />
        </div>
        <p className="pt-4 text-center text-[13px] text-muted">{t.disclaimer}</p>
      </div>
    </section>
  );
}
