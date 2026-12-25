import Link from "next/link";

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

function LinkList({ items, testId }: { items: readonly { href: string; label: string }[]; testId: string }) {
  return (
    <ul className="flex flex-wrap gap-2" data-testid={testId}>
      {items.map((i) => (
        <li key={i.href}>
          <Link
            href={i.href}
            className="inline-block rounded-full border border-hairline bg-paper px-3 py-1.5 text-sm text-ink hover:border-brand hover:text-brand"
          >
            {i.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ExploreLinks() {
  return (
    <section className="w-full bg-surface border-b border-hairline" data-testid="explore-links">
      <div className="px-6 py-16 sm:py-8">
        <h2 className="mb-6 font-serif text-2xl font-bold text-ink sm:text-3xl">Explore your results</h2>
        <div className="space-y-6">
          {(
            [
              ["Browse", HUBS, "explore-hubs"],
              ["Popular tests", POPULAR_TESTS, "explore-popular"],
              ["Guides", NEW_GUIDES, "explore-guides"],
            ] as const
          ).map(([title, items, testId]) => (
            <div key={testId} className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
              <LinkList items={items} testId={testId} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
