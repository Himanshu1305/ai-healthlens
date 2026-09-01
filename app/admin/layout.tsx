import { redirect } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/current";
import { adminGate } from "@/lib/admin/access";

/**
 * Admin-only shell. Middleware already blocks unauthenticated access to /admin;
 * this additionally requires an admin profile (profiles.plan = 'admin', set
 * manually in Studio, read fresh per request). The gate REDIRECTS rather than
 * showing a 403 view — a non-admin is sent to their normal dashboard and never
 * told the admin area exists (the data here is business-sensitive).
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const gate = adminGate(!!user, user ? await getUserPlan(supabase, user.id) : null);
  if (gate === "redirect-login") redirect("/login?next=%2Fadmin");
  if (gate === "redirect-dashboard") redirect("/dashboard");

  const t = await getTranslations("admin");

  // FIXES5 Phase 3 — /admin/ranges removed: the reference_ranges table is
  // INTENTIONALLY empty (the product compares against the range printed on each
  // user's own report), so an admin editor for it would only invite inventing
  // ranges. See PROJECT_CONTEXT.
  const nav = [
    { href: "/admin", label: t("nav_dashboard") },
    { href: "/admin/users", label: t("nav_users") },
    { href: "/admin/dictionary", label: t("nav_dictionary") },
    { href: "/admin/queue", label: t("nav_queue") },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row">
      <aside className="md:w-48 md:shrink-0" data-testid="admin-nav">
        {/* flex-wrap so the five items never force horizontal scroll at 390px. */}
        <nav className="flex flex-wrap gap-2 md:flex-col md:flex-nowrap">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-md px-3 py-2 text-sm text-muted hover:bg-surface hover:text-ink"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
