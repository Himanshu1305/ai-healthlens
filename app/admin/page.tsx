import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/current";
import { adminGate } from "@/lib/admin/access";
import { fetchAdminMetrics } from "@/lib/admin/queries";
import { buildAdminMetrics, type AdminMetricsVM, type LabelledCount } from "@/lib/admin/metrics";

/**
 * app/admin/page.tsx — the admin business dashboard (admin-only).
 *
 * Server component. The AdminLayout gates the whole /admin segment; this page
 * ALSO gates itself (defense in depth) with the SAME server-side plan check —
 * never a client-side hide, because the data is business-sensitive. All metric
 * queries run server-side via the SERVICE ROLE; no Supabase client ships to the
 * admin's browser (this file is not a client component). The page renders ONLY
 * pre-computed aggregates — never an individual user's name, email, or report
 * value.
 */
export const dynamic = "force-dynamic";

function Stat({ label, value, testId }: { label: string; value: string | number; testId?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-sm text-muted">{label}</span>
      <span className="font-medium tabular-nums text-ink" data-testid={testId}>
        {value}
      </span>
    </div>
  );
}

function Breakdown({ rows, empty }: { rows: LabelledCount[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.label} className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-sm text-ink/80">{r.label}</span>
          <span className="shrink-0 font-medium tabular-nums text-ink">{r.count}</span>
        </li>
      ))}
    </ul>
  );
}

function Card({
  title,
  testId,
  children,
}: {
  title: string;
  testId: string;
  children: React.ReactNode;
}) {
  return (
    <section
      data-testid={testId}
      className="rounded-xl border border-hairline bg-surface p-card"
    >
      <h2 className="font-serif text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Subhead({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">{children}</p>;
}

function Dashboard({ vm }: { vm: AdminMetricsVM }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Users ------------------------------------------------------------- */}
      <Card title="Users" testId="card-users">
        <div className="space-y-1.5">
          <Stat label="Total signups" value={vm.users.total} testId="users-total" />
          <Stat label="New in the last 7 days" value={vm.users.last7} />
          <Stat label="New in the last 30 days" value={vm.users.last30} />
        </div>
        <div>
          <Subhead>By plan</Subhead>
          <Breakdown rows={vm.users.plans} empty="No users yet." />
        </div>
        <div>
          <Subhead>By country</Subhead>
          <Breakdown rows={vm.users.countries} empty="No countries yet." />
        </div>
      </Card>

      {/* Reports ----------------------------------------------------------- */}
      <Card title="Reports" testId="card-reports">
        <div className="space-y-1.5">
          <Stat label="Total processed" value={vm.reports.total} testId="reports-total" />
          <Stat label="New in the last 7 days" value={vm.reports.last7} />
          <Stat label="New in the last 30 days" value={vm.reports.last30} />
        </div>
        <div>
          <Subhead>By status</Subhead>
          <Breakdown rows={vm.reports.statuses} empty="No reports yet." />
        </div>
        <div>
          <Subhead>By upload type</Subhead>
          <Breakdown rows={vm.reports.kinds} empty="No reports yet." />
        </div>
      </Card>

      {/* Conversion and revenue ------------------------------------------- */}
      <Card title="Conversion and revenue" testId="card-conversion">
        <div className="space-y-1.5">
          <Stat label="Free users at the 2-report limit" value={vm.conversion.freeUsersAtLimit} />
          <Stat
            label="Conversion rate (paid of all users)"
            value={`${vm.conversion.conversionRatePct}%`}
            testId="conversion-rate"
          />
          <Stat label="Paid users" value={vm.conversion.paidUsers} />
          <Stat label="Active subscriptions" value={vm.conversion.activeSubscriptions} />
          <Stat label="Founding seats" value={vm.conversion.lifetime.label} />
        </div>
        <div>
          <Subhead>Revenue this month</Subhead>
          {vm.conversion.revenue.length ? (
            <ul className="space-y-1.5" data-testid="revenue-list">
              {vm.conversion.revenue.map((r) => (
                <li key={r.label} className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-ink/80">{r.label}</span>
                  <span className="font-medium tabular-nums text-ink">{r.amount}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No payments this month.</p>
          )}
        </div>
      </Card>

      {/* Content signal --------------------------------------------------- */}
      <Card title="Content signal" testId="card-content">
        <Subhead>Most common parameters in real reports</Subhead>
        {vm.content.topParameters.length ? (
          <ol className="space-y-1.5" data-testid="top-parameters">
            {vm.content.topParameters.map((p, i) => (
              <li key={p.label} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-sm text-ink/80">
                  <span className="text-muted tabular-nums">{i + 1}.</span> {p.label}
                </span>
                <span className="shrink-0 font-medium tabular-nums text-ink">{p.count}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">No parameters yet — this fills as reports are processed.</p>
        )}
      </Card>
    </div>
  );
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Server-side gate (same decision as the layout, read fresh per request).
  const gate = adminGate(!!user, user ? await getUserPlan(supabase, user.id) : null);
  if (gate === "redirect-login") redirect("/login?next=%2Fadmin");
  if (gate !== "allow") redirect("/dashboard");

  // Business metrics via the service role — never a raw user row, name or email.
  const service = createServiceClient();
  const vm = buildAdminMetrics(await fetchAdminMetrics(service));

  return (
    <div data-testid="admin-dashboard">
      <h1 className="font-serif text-3xl font-semibold text-ink">Business dashboard</h1>
      <p className="mt-2 mb-6 text-muted">
        Aggregate numbers only — no individual names, emails or report contents.
      </p>
      <Dashboard vm={vm} />
    </div>
  );
}
