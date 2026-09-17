"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  ListChecks,
  Globe,
  Sparkles,
  User,
  Settings as SettingsIcon,
  CreditCard,
  ShieldCheck,
  Compass,
  HelpCircle,
  Tag,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { brand } from "@/lib/brand";
import { createClient } from "@/lib/supabase/client";
import { useSignedIn } from "@/hooks/use-signed-in";
import { usePlan } from "@/hooks/use-plan";
import { proTagVisible, adminLinkVisible } from "@/lib/auth/plan-cookie";
import { ProTag } from "@/components/ProTag";
import { useSidebar } from "@/components/sidebar/SidebarContext";

/**
 * AppSidebar — NAV_UX Fix 1. A persistent left sidebar for signed-in users that
 * moves the authenticated destinations (My Reports, Ask Meera, Profile, Settings,
 * Billing, Admin) out of the cluttered top nav into a structured vertical panel.
 *
 * Desktop (md+): a fixed left rail, 220px expanded / 56px collapsed (icon-only
 * with native tooltips), preference persisted in `rmr_sidebar_collapsed`. The
 * content area is shifted right with a CSS margin in AppShell (not absolute
 * positioning).
 *
 * Mobile (<md): the rail is hidden; the header's hamburger opens this as a
 * slide-over drawer with a dark backdrop, focus trap, Escape-to-close, and
 * auto-close on navigation.
 *
 * NEVER renders for signed-out users or on `/share/[token]` (an unauthenticated
 * page). Every real authorization stays server-side; the Admin item is gated on
 * the readable plan cookie purely to avoid revealing the route (fails closed).
 */
interface SidebarLink {
  href: string;
  label: string;
  icon: LucideIcon;
  testid?: string;
}

async function signOut() {
  // Same order as the former AuthNav.signOut (bugfix fix-10): clear the browser
  // Supabase session FIRST (fires SIGNED_OUT so the header demotes immediately),
  // then the server session, then hard-navigate so every RSC re-reads the state.
  try {
    await createClient().auth.signOut();
  } catch {
    /* ignore — still clear the server session below */
  }
  try {
    await fetch("/api/auth/signout", { method: "POST" });
  } catch {
    /* ignore */
  }
  window.location.href = "/";
}

/** Is `href` the active route for `pathname`? Exact, or a section prefix. */
function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar() {
  const t = useTranslations("nav");
  const pathname = usePathname() || "/";
  const { view } = useSignedIn();
  const { plan, ready: planReady } = usePlan();
  const { collapsed, toggleCollapsed, drawerOpen, closeDrawer } = useSidebar();
  const drawerRef = useRef<HTMLDivElement>(null);

  const onShare = pathname.startsWith("/share/");
  const showAdmin = planReady && adminLinkVisible(plan);
  const showProTag = planReady && proTagVisible(plan);

  // Mobile drawer: Escape closes, focus moves in on open and returns to the
  // hamburger on close, and Tab is trapped inside while it is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const node = drawerRef.current;
    const focusables = () =>
      Array.from(
        node?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => el.offsetParent !== null);
    focusables()[0]?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDrawer();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      // Return focus to the hamburger that opened the drawer.
      document.querySelector<HTMLElement>('[data-testid="sidebar-hamburger"]')?.focus();
    };
  }, [drawerOpen, closeDrawer]);

  // Do not render the sidebar (or its mobile drawer/backdrop) for signed-out
  // users or on the unauthenticated share page.
  if (view !== "signed-in" || onShare) return null;

  // SIDEBAR_PRICING Fix 1 — the DESKTOP rail carries only My Reports: it is the one
  // authenticated destination NOT in the top nav. Parameters, Languages and Ask
  // Meera live in the top nav (visible on desktop), so the rail no longer repeats
  // them, and the "Analyze a report" CTA is gone from the rail (also in the top nav).
  const railNav: SidebarLink[] = [
    { href: "/dashboard", label: t("myReports"), icon: FileText, testid: "nav-dashboard" },
  ];
  const accountNav: SidebarLink[] = [
    { href: "/profile", label: t("profile"), icon: User, testid: "nav-profile" },
    { href: "/settings", label: t("settings"), icon: SettingsIcon, testid: "nav-settings" },
    { href: "/settings/billing", label: t("billing"), icon: CreditCard, testid: "nav-billing" },
  ];
  // The general destinations that live in the desktop top nav (hidden on mobile).
  // Rendered ONLY in the mobile drawer so a signed-in phone user is never stranded
  // without Parameters / Languages / Ask Meera / Explore / Why us / Pricing.
  const generalNav: SidebarLink[] = [
    { href: "/parameters", label: t("parameters"), icon: ListChecks, testid: "drawer-nav-parameters" },
    { href: "/languages", label: t("languages"), icon: Globe, testid: "drawer-nav-languages" },
    { href: "/meera", label: t("askMeera"), icon: Sparkles, testid: "drawer-nav-ask-meera" },
    { href: "/learn", label: t("learn"), icon: Compass, testid: "drawer-nav-explore" },
    { href: "/why-readmyreport", label: t("whyUs"), icon: HelpCircle, testid: "drawer-nav-why" },
    { href: "/pricing", label: t("plans"), icon: Tag, testid: "drawer-nav-plans" },
    { href: "/compare", label: t("comparePlans"), icon: Tag, testid: "drawer-nav-compare" },
  ];

  /** One nav row. In the collapsed rail it is icon-only with a native tooltip. */
  const NavRow = ({ link, iconOnly }: { link: SidebarLink; iconOnly: boolean }) => {
    const active = isActive(pathname, link.href);
    const Icon = link.icon;
    return (
      <Link
        href={link.href}
        data-testid={link.testid}
        data-active={active ? "true" : undefined}
        aria-current={active ? "page" : undefined}
        title={iconOnly ? link.label : undefined}
        onClick={closeDrawer}
        className={[
          "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm",
          iconOnly ? "justify-center px-0" : "",
          active
            ? "border-l-2 border-brand bg-brand/10 font-semibold text-brand"
            : "text-ink hover:bg-surface",
        ].join(" ")}
      >
        <Icon className="size-5 shrink-0" aria-hidden />
        {!iconOnly && <span>{link.label}</span>}
      </Link>
    );
  };

  /** The full sidebar body, shared by the desktop rail and the mobile drawer.
      `withBrowse` adds the top-nav general links (drawer only — the desktop rail
      sits beside the visible top nav, so it does not repeat them).

      SIDEBAR_PRICING Fix 1 — tighter spacing: the column gap drops from gap-4 to
      gap-2, the section dividers from my-2 to my-1.5, and section headers use
      pt-3 (12px top) / pb-1 (4px bottom). No "Analyze a report" CTA, no
      "Navigation" header above the single My Reports item. */
  const Body = ({ iconOnly, withBrowse = false }: { iconOnly: boolean; withBrowse?: boolean }) => (
    <div className="flex h-full flex-col gap-2">
      {/* Logo — collapses to the mark only. */}
      <Link
        href="/"
        onClick={closeDrawer}
        data-testid="sidebar-logo"
        className="flex items-center gap-2 px-3 text-ink"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="" aria-hidden="true" width={28} height={28} className="size-7 shrink-0" />
        {!iconOnly && <span className="font-serif text-lg font-semibold tracking-tight">{brand.name}</span>}
      </Link>

      <div className="my-1.5 border-t border-hairline" />

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto" aria-label="Sidebar">
        {/* My Reports — the one nav item unique to the sidebar. */}
        {railNav.map((l) => (
          <NavRow key={l.href} link={l} iconOnly={iconOnly} />
        ))}

        {/* Mobile drawer only — the top-nav general links (the desktop rail sits
            beside the visible top nav, so it does not repeat them). */}
        {withBrowse &&
          generalNav.map((l) => <NavRow key={l.href} link={l} iconOnly={false} />)}

        <div className="my-1.5 border-t border-hairline" />
        {!iconOnly && (
          <div className="flex items-center justify-between px-3 pb-1 pt-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("account")}</p>
            {showProTag && <ProTag />}
          </div>
        )}
        {accountNav.map((l) => (
          <NavRow key={l.href} link={l} iconOnly={iconOnly} />
        ))}

        {showAdmin && (
          <>
            <div className="my-1.5 border-t border-hairline" />
            <NavRow
              link={{ href: "/admin", label: t("admin"), icon: ShieldCheck, testid: "nav-admin" }}
              iconOnly={iconOnly}
            />
          </>
        )}

        <div className="my-1.5 border-t border-hairline" />
        <button
          type="button"
          onClick={signOut}
          data-testid="sidebar-signout"
          title={iconOnly ? t("signOut") : undefined}
          className={[
            "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm text-ink hover:bg-surface",
            iconOnly ? "justify-center px-0" : "",
          ].join(" ")}
        >
          <LogOut className="size-5 shrink-0" aria-hidden />
          {!iconOnly && <span>{t("signOut")}</span>}
        </button>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent rail — hidden below md. Content is shifted right by a
          margin in AppShell (not absolute positioning). */}
      <aside
        data-testid="app-sidebar"
        data-collapsed={collapsed ? "true" : "false"}
        className={[
          "fixed inset-y-0 left-0 z-40 hidden flex-col gap-2 border-r border-hairline bg-paper p-3 md:flex",
          "transition-[width] duration-200 ease-in-out",
          collapsed ? "w-14" : "w-[220px]",
        ].join(" ")}
      >
        <div className="flex-1 overflow-hidden">
          <Body iconOnly={collapsed} />
        </div>
        {/* Collapse toggle pinned to the bottom. */}
        <button
          type="button"
          onClick={toggleCollapsed}
          data-testid="sidebar-collapse-toggle"
          aria-label={collapsed ? t("expandSidebar") : t("collapseSidebar")}
          aria-expanded={!collapsed}
          title={collapsed ? t("expandSidebar") : t("collapseSidebar")}
          className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm text-muted hover:bg-surface hover:text-ink"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-5 shrink-0" aria-hidden />
          ) : (
            <>
              <PanelLeftClose className="size-5 shrink-0" aria-hidden />
              <span>{t("collapseSidebar")}</span>
            </>
          )}
        </button>
      </aside>

      {/* Mobile slide-over drawer + backdrop — only mounted when open. */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          {/* Backdrop — tap to close. */}
          <div
            data-testid="sidebar-backdrop"
            onClick={closeDrawer}
            className="absolute inset-0 bg-ink/40"
          />
          <div
            ref={drawerRef}
            data-testid="sidebar-drawer"
            className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85%] flex-col border-r border-hairline bg-paper p-3 shadow-lg"
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={closeDrawer}
                aria-label={t("closeMenu")}
                data-testid="sidebar-drawer-close"
                className="inline-flex size-11 items-center justify-center rounded-md border border-hairline text-ink"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Body iconOnly={false} withBrowse />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
