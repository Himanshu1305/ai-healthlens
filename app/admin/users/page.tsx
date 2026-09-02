import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/current";
import { adminGate } from "@/lib/admin/access";
import { fetchAdminUserRecords } from "@/lib/admin/queries";
import {
  shapeUserRecords,
  searchUsers,
  sortUsers,
  mostActiveUsers,
  type UserSortKey,
} from "@/lib/admin/users";
import { AdminPlanControl } from "@/components/AdminPlanControl";
import { AdminDeleteControl } from "@/components/AdminDeleteControl";

/**
 * app/admin/users/page.tsx — operational user records (finding G, admin-only).
 *
 * THE PRIVACY LINE (the founder set it explicitly): this console shows email,
 * plan, signup date, last login, report COUNT, country and subscription status —
 * for admin/ops purposes only. It shows NO health data: no report contents, no
 * parameter value, no flag, no extracted patient name, no analysis text, no
 * uploaded file. The RPC returns only operational fields; this page only renders
 * them. Every view writes an append-only audit_log entry (6.4).
 */
export const dynamic = "force-dynamic";

const SORTS: { key: UserSortKey; label: string }[] = [
  { key: "signup", label: "Newest" },
  { key: "email", label: "Email" },
  { key: "reports", label: "Most reports" },
  { key: "lastLogin", label: "Last login" },
];

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Server-side gate (same decision as the layout, read fresh per request).
  const gate = adminGate(!!user, user ? await getUserPlan(supabase, user.id) : null);
  if (gate === "redirect-login") redirect("/login?next=%2Fadmin%2Fusers");
  if (gate !== "allow") redirect("/dashboard");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const sortKey: UserSortKey =
    sp.sort === "email" || sp.sort === "reports" || sp.sort === "lastLogin"
      ? sp.sort
      : "signup";

  const service = createServiceClient();
  const rows = shapeUserRecords(await fetchAdminUserRecords(service));
  const filtered = sortUsers(searchUsers(rows, q), sortKey);
  const active = mostActiveUsers(rows, 5);

  // 6.4 — every admin view of user records is audit-logged (who, when, scope).
  await service.from("audit_log").insert({
    user_id: user!.id,
    action: "admin_view_user_records",
    table_name: "profiles",
    target_id: null,
    metadata: { count: rows.length, query: q || null, sort: sortKey },
  });

  return (
    <div data-testid="admin-users">
      <h1 className="font-serif text-3xl font-semibold text-ink">Users</h1>
      <p className="mt-2 mb-6 text-muted">
        Operational records only — email, plan, activity and country. No report
        contents or health data appear here.{" "}
        <Link href="/admin" className="font-medium text-brand hover:underline">
          Full country breakdown →
        </Link>
      </p>

      {/* Most active users (by report count). */}
      <section
        data-testid="most-active"
        className="mb-6 rounded-xl border border-hairline bg-surface p-card"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">Most active users</h2>
        {active.length ? (
          <ol className="mt-3 space-y-1.5">
            {active.map((u, i) => (
              <li key={u.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-sm text-ink/80">
                  <span className="tabular-nums text-muted">{i + 1}.</span> {u.email}
                </span>
                <span className="shrink-0 font-medium tabular-nums text-ink">
                  {u.reportCount}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-muted">No reports uploaded yet.</p>
        )}
      </section>

      {/* Search by email + sort. */}
      <form method="get" className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by email"
          data-testid="user-search"
          className="min-h-11 flex-1 rounded-md border border-hairline bg-surface px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-brand"
        />
        <input type="hidden" name="sort" value={sortKey} />
        <button
          type="submit"
          data-testid="user-search-submit"
          className="min-h-11 rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Search
        </button>
      </form>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Sort:</span>
        {SORTS.map((s) => (
          <Link
            key={s.key}
            href={`/admin/users?sort=${s.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={
              s.key === sortKey
                ? "rounded-md bg-brand/10 px-2 py-1 font-medium text-brand"
                : "rounded-md px-2 py-1 text-muted hover:text-ink"
            }
          >
            {s.label}
          </Link>
        ))}
      </div>

      {/* Users table — scrolls within its container at 390px. */}
      <div className="overflow-x-auto rounded-xl border border-hairline">
        <table className="w-full min-w-[720px] text-left text-sm" data-testid="users-table">
          <thead className="bg-surface text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Email</th>
              <th className="px-3 py-2 font-medium">Plan</th>
              <th className="px-3 py-2 font-medium">Country</th>
              <th className="px-3 py-2 font-medium">Signed up</th>
              <th className="px-3 py-2 font-medium">Last login</th>
              <th className="px-3 py-2 font-medium tabular-nums">Reports</th>
              <th className="px-3 py-2 font-medium">Subscription</th>
              <th className="px-3 py-2 font-medium">Plan action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-muted" data-testid="users-empty">
                  No users match.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.id} data-testid="user-row" className="border-t border-hairline">
                  <td className="px-3 py-2 text-ink" data-testid="user-email">{u.email}</td>
                  <td className="px-3 py-2">
                    <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-ink" data-testid="user-plan">
                      {u.plan}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-ink/80">{u.country}</td>
                  <td className="px-3 py-2 tabular-nums text-ink/80">{u.signupDate}</td>
                  <td className="px-3 py-2 tabular-nums text-ink/80">{u.lastLogin}</td>
                  <td className="px-3 py-2 tabular-nums text-ink/80">{u.reportCount}</td>
                  <td className="px-3 py-2 text-ink/80">{u.subscriptionStatus}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-col gap-2">
                      <AdminPlanControl
                        userId={u.id}
                        canGrant={u.canGrant}
                        canRevoke={u.canRevoke}
                        subscriptionManaged={u.isSubscriptionManaged}
                      />
                      <AdminDeleteControl
                        userId={u.id}
                        email={u.email}
                        isSelf={u.id === user!.id}
                        subscriptionManaged={u.isSubscriptionManaged}
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
