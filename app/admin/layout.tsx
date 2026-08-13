import { redirect } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin-only shell. Middleware already blocks unauthenticated access to /admin;
 * this additionally requires an admin profile (profiles.plan = 'admin', set
 * manually in Studio). Non-admins get a 403 view.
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
  if (!user) redirect("/login?next=%2Fadmin%2Fdictionary");

  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .maybeSingle();

  const t = await getTranslations("admin");

  if (profile?.plan !== "admin") {
    return (
      <div
        data-testid="admin-403"
        className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6"
      >
        <h1 className="font-serif text-3xl font-semibold text-ink">403</h1>
        <p className="mt-2 font-medium text-ink">{t("forbiddenTitle")}</p>
        <p className="mt-1 text-muted">{t("forbiddenBody")}</p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-md border border-hairline px-5 py-2.5 text-sm font-medium text-ink hover:bg-surface"
        >
          Home
        </Link>
      </div>
    );
  }

  const nav = [
    { href: "/admin/dictionary", label: t("nav_dictionary") },
    { href: "/admin/ranges", label: t("nav_ranges") },
    { href: "/admin/queue", label: t("nav_queue") },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row">
      <aside className="md:w-48 md:shrink-0" data-testid="admin-nav">
        <nav className="flex gap-2 md:flex-col">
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
