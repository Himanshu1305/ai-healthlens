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

const LEARN_LINKS = [
  ...Object.values(CATEGORIES).map((c) => ({
    href: `/learn/${c.slug}`,
    label: c.title,
  })),
];

/**
 * Interactive site navigation (client island): Learn dropdown, primary links,
 * client-side search, the AuthNav auth island, and a full-screen mobile panel.
 * Uses only existing design tokens — no gradients, no new colours.
 */
export function HeaderNav() {
  const t = useTranslations("nav");
  const { view: authView } = useSignedIn();
  const { plan, ready: planReady } = usePlan();
  const showProTag = planReady && proTagVisible(plan);
  const showAdmin = planReady && adminLinkVisible(plan);
  const [learnOpen, setLearnOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const learnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (learnRef.current && !learnRef.current.contains(e.target as Node)) {
        setLearnOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const learnMenu = [
    ...LEARN_LINKS,
    { href: "/learn/reading-your-report", label: t("readingYourReport") },
    { href: "/pregnancy", label: t("pregnancyTests") },
    // FOODS — nutrient hubs sit in the Health Library alongside parameters and
    // articles: they are educational content that complements the parameter pages.
    { href: "/foods", label: t("foodsByNutrient") },
    { href: "/learn", label: t("allArticles") },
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
                  onClick={() => setLearnOpen(false)}
                  className="block px-4 py-2 text-sm text-ink hover:bg-paper"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        <Link href="/parameters" className="text-muted hover:text-ink">
          {t("parameters")}
        </Link>
        <Link href="/how-it-works" className="text-muted hover:text-ink">
          {t("howItWorks")}
        </Link>
        {/* Trust + differentiator pages in the nav, after How it works and before
            Pricing. RANGES C8: "Why us" (the ChatGPT/Gemini comparison) is now in
            the nav; /privacy-first moved to the footer. */}
        <Link href="/security" data-testid="nav-security" className="text-muted hover:text-ink">
          {t("security")}
        </Link>
        <Link href="/why-readmyreport" data-testid="nav-why" className="text-muted hover:text-ink">
          {t("whyUs")}
        </Link>
        <Link href="/pricing" className="text-muted hover:text-ink">
          {t("pricing")}
        </Link>
        <Link href="/compare" data-testid="nav-compare" className="text-muted hover:text-ink">
          {t("compare")}
        </Link>

        <SiteSearch />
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
                    className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              <li className="my-2 border-t border-hairline" />
              <li>
                <Link
                  href="/parameters"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("parameters")}
                </Link>
              </li>
              <li>
                <Link
                  href="/how-it-works"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("howItWorks")}
                </Link>
              </li>
              <li>
                <Link
                  href="/security"
                  data-testid="mobile-nav-security"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("security")}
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
              <li>
                <Link
                  href="/pricing"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("pricing")}
                </Link>
              </li>
              <li>
                <Link
                  href="/compare"
                  data-testid="mobile-nav-compare"
                  className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface"
                >
                  {t("compare")}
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
