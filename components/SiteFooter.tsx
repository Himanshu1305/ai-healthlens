import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

/** Footer with tagline, disclaimer, and legal links. */
export async function SiteFooter({ lang }: { lang?: string } = {}) {
  // Native homepages pass their language explicitly; everywhere else is English.
  const t = lang ? await getTranslations({ locale: lang, namespace: "footer" }) : await getTranslations("footer");
  const inLang = (href: string) => {
    if (!lang) return href;
    if (href === "/parameters") return `/${lang}/parameters`;
    if (href === "/patterns" && ["hi", "es", "pt"].includes(lang)) return `/${lang}/patterns`;
    return href;
  };

  const product = [
    { href: "/analyze", label: t("linkAnalyze") },
    { href: "/how-it-works", label: t("linkHowItWorks") },
    { href: "/pricing", label: t("linkPricing") },
    { href: "/meera", label: t("linkMeera") },
    { href: "/why-readmyreport", label: t("linkWhy") },
    { href: "/compare", label: t("linkCompare") },
    { href: "/security", label: t("linkSecurity") },
    { href: "/feedback", label: t("linkFeedback") },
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
    { href: "/about/editorial-policy", label: t("linkEditorial") },
    { href: "/about/grievance-redressal", label: t("linkGrievance") },
  ];

  return (
    <footer className="border-t border-hairline">
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        {/* Product description, then the finalised tagline beneath it (from
            lib/brand — the single source, never hardcoded). */}
        {/* Dense layout: brand blurb + three link columns on one row on desktop;
            the long Learn list flows into two columns. */}
        <div className="mb-5 grid grid-cols-2 gap-6 text-sm lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1.6fr)_minmax(0,0.6fr)]">
          <div className="col-span-2 lg:col-span-1">
            <p className="mb-2 max-w-md font-serif text-base text-ink">{t("tagline")}</p>
            <p data-testid="footer-tagline" className="max-w-md text-sm font-medium text-brand">
              {lang ? t("brandTagline") : <>{brand.tagline}</>}
            </p>
          </div>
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
            <ul className="gap-x-6 text-muted sm:columns-2 [&>li]:pb-1" data-testid="footer-learn">
              {learn.map((l) => (
                <li key={l.href}>
                  <Link href={inLang(l.href)} className="hover:text-ink">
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
          <MedicalDisclaimer variant="inline" locale={lang} />
          <p className="text-xs text-muted">
            © {brand.name}. {t("rightsReserved")}
          </p>
        </div>
      </div>
    </footer>
  );
}
