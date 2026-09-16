"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { brand } from "@/lib/brand";
import { CATEGORIES } from "@/content/learn/categories";
import { AuthNav } from "@/components/AuthNav";
import { SiteSearch } from "@/components/SiteSearch";
import { useSignedIn } from "@/hooks/use-signed-in";
import { usePlan } from "@/hooks/use-plan";
import { proTagVisible, adminLinkVisible } from "@/lib/auth/plan-cookie";
import { ProTag } from "@/components/ProTag";
import { FOUNDING_WINDOW_ENDS, isFoundingWindowOpen } from "@/lib/payments/plans";
import { ParametersMegaMenu } from "@/components/ParametersMegaMenu";
import { ParametersAccordion } from "@/components/ParametersAccordion";
import { LanguageSelector } from "@/components/LanguageSelector";
import type { NavPanel } from "@/lib/nav-panels";

const LEARN_LINKS = [
  ...Object.values(CATEGORIES).map((c) => ({
    href: `/learn/${c.slug}`,
    label: c.title,
  })),
];

/**
 * The founding-price close date, derived from the SAME constant checkout uses
 * (lib/payments/plans → FOUNDING_WINDOW_ENDS) — never hardcoded (N4). Formatted in
 * IST because the window boundary is defined in IST. Computed at module load so
 * server and client render the identical string (no hydration drift).
 */
const FOUNDING_DATE_LABEL = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
}).format(new Date(FOUNDING_WINDOW_ENDS));
const FOUNDING_OPEN = isFoundingWindowOpen();

/**
 * Interactive site navigation (client island): the Explore dropdown, Parameters,
 * Why us, a Pricing dropdown (Plans + Compare), client-side search, the AuthNav
 * island, and a full-screen mobile panel. Uses only existing design tokens — no
 * gradients, no new colours. Red is never used in navigation.
 */
export function HeaderNav({ navPanels }: { navPanels: NavPanel[] }) {
  const t = useTranslations("nav");
  const { view: authView } = useSignedIn();
  const { plan, ready: planReady } = usePlan();
  const showProTag = planReady && proTagVisible(plan);
  const showAdmin = planReady && adminLinkVisible(plan);
  const [learnOpen, setLearnOpen] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const learnRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);

  // A3 — dropdowns close on outside click and on Escape.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (learnRef.current && !learnRef.current.contains(e.target as Node)) {
        setLearnOpen(false);
      }
      if (pricingRef.current && !pricingRef.current.contains(e.target as Node)) {
        setPricingOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLearnOpen(false);
        setPricingOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // The four canonical Explore destinations sit at the top (Task 7), followed by the
  // article categories and the two guides. Each canonical item carries a testid so
  // the dropdown contract (all four visible + navigable) is assertable.
  const learnMenu: Array<{ href: string; label: string; testid?: string }> = [
    { href: "/learn", label: t("allArticles"), testid: "explore-all-articles" },
    { href: "/parameters", label: t("parameters"), testid: "explore-parameters" },
    { href: "/foods", label: t("foodsByNutrient"), testid: "explore-foods" },
    { href: "/glossary", label: t("glossary"), testid: "explore-glossary" },
    ...LEARN_LINKS,
    { href: "/learn/reading-your-report", label: t("readingYourReport") },
    { href: "/pregnancy", label: t("pregnancyTests") },
  ];

  return (
    <>
      {/* Desktop */}
      <nav className="hidden items-center gap-5 text-sm md:flex" aria-label="Primary">
        <div className="relative" ref={learnRef}>
          <button
            type="button"
            data-testid="nav-learn"
            aria-expanded={learnOpen}
            aria-haspopup="menu"
            onClick={() => setLearnOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-muted hover:text-ink"
          >
            {t("learn")}
            <ChevronDown className="size-4" aria-hidden />
          </button>
          {learnOpen && (
            <div
              role="menu"
              className="absolute left-0 z-30 w-56 translate-y-2 rounded-xl border border-hairline bg-surface py-2 shadow-sm"
            >
              {learnMenu.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  role="menuitem"
                  data-testid={l.testid}
                  onClick={() => setLearnOpen(false)}
                  className="block px-4 py-2 text-sm text-ink hover:bg-paper"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        <ParametersMegaMenu panels={navPanels} />
        {/* NIGHT5 Task 26 — the Languages hub, sitting beside Parameters. */}
        <Link href="/languages" data-testid="nav-languages" className="text-muted hover:text-ink">
          {t("languages")}
        </Link>
        <Link href="/why-readmyreport" data-testid="nav-why" className="text-muted hover:text-ink">
          {t("whyUs")}
        </Link>

        {/* Pricing dropdown (N4): Plans + Compare free vs Pro. */}
        <div className="relative" ref={pricingRef}>
          <button
            type="button"
            data-testid="nav-pricing"
            aria-expanded={pricingOpen}
            aria-haspopup="menu"
            onClick={() => setPricingOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-muted hover:text-ink"
          >
            {t("pricing")}
            <ChevronDown className="size-4" aria-hidden />
          </button>
          {pricingOpen && (
            <div
              role="menu"
              data-testid="nav-pricing-menu"
              className="absolute left-0 z-30 w-64 translate-y-2 rounded-xl border border-hairline bg-surface py-2 shadow-sm"
            >
              <Link
                href="/pricing"
                role="menuitem"
                data-testid="nav-pricing-plans"
                onClick={() => setPricingOpen(false)}
                className="block px-4 py-2 text-sm text-ink hover:bg-paper"
              >
                <span>{t("plans")}</span>
                {FOUNDING_OPEN && (
                  <span
                    data-testid="nav-pricing-founding-note"
                    className="ml-2 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand"
                  >
                    {t("foundingUntil", { date: FOUNDING_DATE_LABEL })}
                  </span>
                )}
              </Link>
              <Link
                href="/compare"
                role="menuitem"
                data-testid="nav-pricing-compare"
                onClick={() => setPricingOpen(false)}
                className="block px-4 py-2 text-sm text-ink hover:bg-paper"
              >
                {t("comparePlans")}
              </Link>
            </div>
          )}
        </div>

        <SiteSearch />
        {/* NIGHT5 Task 3 — user-facing language switcher (localStorage rmr_lang_pref). */}
        <LanguageSelector />
        <AuthNav />
        <Link
          href="/upload"
          className="rounded-md bg-brand px-3 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("analyzeCta")}
        </Link>
      </nav>

      {/* Mobile trigger */}
      <div className="flex items-center gap-2 md:hidden">
        <SiteSearch />
        <button
          type="button"
          data-testid="nav-hamburger"
          aria-label={t("openMenu")}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="inline-flex size-11 items-center justify-center rounded-md border border-hairline text-ink"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </div>

      {/* Mobile full-screen panel */}
      {mobileOpen && (
        <div
          data-testid="mobile-menu"
          className="fixed inset-0 z-50 flex flex-col bg-paper md:hidden"
        >
          <div className="flex items-center justify-between border-b border-hairline px-4 py-4">
            <span className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.svg"
                alt=""
                aria-hidden="true"
                width={24}
                height={24}
                className="size-6 shrink-0"
              />
              {brand.name}
            </span>
            <button
              type="button"
              aria-label={t("closeMenu")}
              onClick={() => setMobileOpen(false)}
              className="inline-flex size-11 items-center justify-center rounded-md border border-hairline text-ink"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          {/* NIGHT5 Task 3 — language switcher at the top of the mobile panel. In
              its own container (stops the panel's close-on-click) so the dropdown
              can open; choosing a language closes the panel via onChoose. */}
          <div
            className="border-b border-hairline px-4 py-3"
            onClick={(e) => e.stopPropagation()}
            data-testid="mobile-language-row"
          >
            <LanguageSelector onChoose={() => setMobileOpen(false)} />
          </div>

          <nav
            className="flex-1 overflow-y-auto px-4 py-4"
            aria-label="Mobile"
            onClick={() => setMobileOpen(false)}
          >
            <ul className="space-y-1 text-base">
              {learnMenu.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    data-testid={l.testid ? `mobile-${l.testid}` : undefined}
                    className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              <li className="my-2 border-t border-hairline" />
              <li>
                <ParametersAccordion
                  panels={navPanels}
                  onNavigate={() => setMobileOpen(false)}
                />
              </li>
              <li>
                <Link
                  href="/languages"
                  data-testid="mobile-nav-languages"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("languages")}
                </Link>
              </li>
              <li>
                <Link
                  href="/why-readmyreport"
                  data-testid="mobile-nav-why"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("whyUs")}
                </Link>
              </li>

              {/* Pricing group (N4) — Plans + Compare, no hover needed. */}
              <li className="my-2 px-2 text-xs font-medium uppercase tracking-wide text-muted">
                {t("pricing")}
              </li>
              <li>
                <Link
                  href="/pricing"
                  data-testid="mobile-nav-plans"
                  className="flex min-h-11 items-center gap-2 rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("plans")}
                  {FOUNDING_OPEN && (
                    <span
                      data-testid="mobile-nav-founding-note"
                      className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand"
                    >
                      {t("foundingUntil", { date: FOUNDING_DATE_LABEL })}
                    </span>
                  )}
                </Link>
              </li>
              <li>
                <Link
                  href="/compare"
                  data-testid="mobile-nav-compare"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("comparePlans")}
                </Link>
              </li>

              {authView === "signed-in" ? (
                <>
                  {showProTag && (
                    <li
                      className="flex min-h-11 items-center gap-2 px-2 text-ink"
                      data-testid="mobile-pro-tag-row"
                    >
                      <ProTag />
                    </li>
                  )}
                  <li>
                    <Link
                      href="/dashboard"
                      data-testid="mobile-nav-dashboard"
                      className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                    >
                      {t("dashboard")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/meera"
                      data-testid="mobile-nav-ask-meera"
                      className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                    >
                      {t("askMeera")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/profile"
                      data-testid="mobile-profile"
                      className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                    >
                      {t("profile")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/settings"
                      data-testid="mobile-nav-settings"
                      className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                    >
                      {t("settings")}
                    </Link>
                  </li>
                  {showAdmin && (
                    <li>
                      <Link
                        href="/admin"
                        data-testid="mobile-nav-admin"
                        className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                      >
                        {t("admin")}
                      </Link>
                    </li>
                  )}
                </>
              ) : authView === "signed-out" ? (
                <li>
                  <Link
                    href="/login"
                    data-testid="mobile-signin"
                    className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                  >
                    {t("signIn")}
                  </Link>
                </li>
              ) : null}
            </ul>
          </nav>

          <div className="border-t border-hairline px-4 py-4">
            <Link
              href="/upload"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-11 items-center justify-center rounded-md bg-brand px-4 text-sm font-medium text-brand-foreground"
            >
              {t("analyzeCta")}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
