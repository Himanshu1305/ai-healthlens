"use client";

import { usePathname } from "next/navigation";
import { useSignedIn } from "@/hooks/use-signed-in";
import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, useSidebar } from "@/components/sidebar/SidebarContext";

/**
 * AppShell — NAV_UX Fix 1. Wraps the whole page (header + main + footer) so the
 * persistent left sidebar (AppSidebar) can sit as a fixed rail and the content
 * shifts right with a CSS margin — not absolute positioning. The margin applies
 * ONLY on desktop (md+), ONLY for signed-in users, and NEVER on `/share/[token]`
 * (an unauthenticated page); it tracks the collapsed rail width (56px vs 220px).
 *
 * Server components (SiteHeader/SiteFooter/main) are passed through as `children`
 * so this client boundary does not force them dynamic.
 */
function Content({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const { view } = useSignedIn();
  const { collapsed } = useSidebar();

  const sidebarActive = view === "signed-in" && !pathname.startsWith("/share/");
  const marginClass = !sidebarActive
    ? ""
    : collapsed
      ? "md:ml-14"
      : "md:ml-[220px]";

  return (
    <div
      data-testid="app-shell-content"
      className={`transition-[margin] duration-200 ease-in-out ${marginClass}`}
    >
      {children}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <Content>{children}</Content>
    </SidebarProvider>
  );
}
