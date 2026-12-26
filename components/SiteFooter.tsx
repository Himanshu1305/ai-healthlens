import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

/** Footer with tagline, disclaimer, and legal links. */
export async function SiteFooter() {
  const t = await getTranslations("footer");

  const product = [
    { href: "/analyze", label: t("linkAnalyze") },
    { href: "/how-it-works", label: t("linkHowItWorks") },
    { href: "/pricing", label: t("linkPricing") },
    { href: "/meera", label: t("linkMeera") },
    { href: "/why-readmyreport", label: t("linkWhy") },
    { href: "/compare", label: t("linkCompare") },
    { href: "/security", label: t("linkSecurity") },
  ];
  const legal = [
    { href: "/legal/privacy", label: t("linkPrivacy") },
    { href: "/legal/terms", label: t("linkTerms") },
    { href: "/legal/disclaimer", label: t("linkDisclaimer") },
    { href: "/legal/cookies", label: t("linkCookies") },
    { href: "/legal/refunds", label: t("linkRefunds") },
  ];
  // "How it works" intentionally stays only in the Product column (kept single
  // across the footer). The Learn column groups the new content clusters.
  const learn = [
    { href: "/learn", label: t("linkAllArticles") },
    { href: "/parameters", label: t("linkParameters") },
    { href: "/understand", label: t("linkUnderstand") },
    { href: "/patterns", label: t("linkPatterns") },
    { href: "/conditions", label: t("linkConditions") },
    { href: "/foods", label: t("linkFoods") },
    { href: "/parameters/panels/cbc", label: t("linkPanels") },
    { href: "/learn/reading-your-report", label: t("linkReadingReport") },
    { href: "/glossary", label: t("linkGlossary") },
    { href: "/calculators", label: t("linkCalculators") },
    { href: "/calculators/biological-age", label: t("linkBiologicalAge") },
    { href: "/parents-health", label: t("linkParentsHealth") },
    { href: "/pregnancy", label: t("linkPregnancy") },
    { href: "/languages", label: t("linkLanguages") },
    { href: "/privacy-first", label: t("linkPrivacyFirst") },
    { href: "/about/methodology", label: t("linkMethodology") },
    { href: "/about/medical-safety", label: t("linkMedicalSafety") },
    // NIGHT23 Task 31 — trust pages.
    { href: "/about/editorial-policy", label: "Editorial policy" },
    { href: "/about/grievance-redressal", label: "Grievance redressal" },
  ];

  return (
    <footer className="border-t border-hairline">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Product description, then the finalised tagline beneath it (from
            lib/brand — the single source, never hardcoded). */}
        <p className="mb-2 max-w-md font-serif text-base text-ink">{t("tagline")}</p>
        <p
          data-testid="footer-tagline"
          className="mb-6 max-w-md text-sm font-medium text-brand"
        >
          {brand.tagline}
        </p>

        <div className="mb-8 grid grid-cols-2 gap-6 text-sm sm:grid-cols-4">
          <div>
            <p className="mb-2 font-medium text-ink">{t("product")}</p>
            <ul className="space-y-1 text-muted">
              {product.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 font-medium text-ink">{t("learn")}</p>
            <ul className="space-y-1 text-muted" data-testid="footer-learn">
              {learn.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 font-medium text-ink">{t("legal")}</p>
            <ul className="space-y-1 text-muted">
              {legal.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mb-6">
          <MedicalDisclaimer variant="inline" />
        </div>

        <p className="text-xs text-muted">
          © {brand.name}. {t("rightsReserved")}
        </p>
      </div>
    </footer>
  );
}
