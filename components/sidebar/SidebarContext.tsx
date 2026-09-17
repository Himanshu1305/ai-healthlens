"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

/**
 * SidebarContext — shared state for the authenticated app sidebar (NAV_UX Fix 1).
 *
 * Two orthogonal pieces of UI state:
 *   • `collapsed` — the DESKTOP rail's expanded(220px)/collapsed(56px) preference,
 *     persisted in localStorage under `rmr_sidebar_collapsed` as the string
 *     "true"/"false" ONLY (never a user identifier — verify:pii). Default expanded.
 *   • `drawerOpen` — the MOBILE slide-over drawer's open/closed state (never
 *     persisted; always starts closed on load).
 *
 * The provider lives in AppShell (a client wrapper in the root layout) so that
 * both the sidebar (AppSidebar) and the header's mobile hamburger (HeaderNav)
 * — which live in different subtrees — share one source of truth.
 */
export const SIDEBAR_COLLAPSED_KEY = "rmr_sidebar_collapsed";

interface SidebarState {
  collapsed: boolean;
  toggleCollapsed: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const SidebarCtx = createContext<SidebarState | null>(null);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  // SSR + first client render must match, so start expanded (false) on both and
  // read the stored preference in a mount effect — same pattern as the auth/plan
  // cookies, which keeps hydration stable.
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true");
    } catch {
      /* storage unavailable (private mode / SSR) — keep the expanded default */
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        // Only ever the boolean string — never a user identifier (verify:pii).
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "true" : "false");
      } catch {
        /* ignore persistence failure */
      }
      return next;
    });
  }, []);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <SidebarCtx.Provider value={{ collapsed, toggleCollapsed, drawerOpen, openDrawer, closeDrawer }}>
      {children}
    </SidebarCtx.Provider>
  );
}

export function useSidebar(): SidebarState {
  const ctx = useContext(SidebarCtx);
  if (!ctx) throw new Error("useSidebar must be used within a SidebarProvider");
  return ctx;
}
