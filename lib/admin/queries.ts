/**
 * lib/admin/queries.ts — the admin dashboard's DATA layer (server-only).
 *
 * Issues ONLY aggregate queries: exact-count head requests for the bounded
 * dimensions (per plan / status / input_kind / date window) and DB group-by RPCs
 * for the unbounded ones (country, top parameters, revenue, free-at-limit). It
 * NEVER selects an individual user row, name, email, or report value — the
 * returned shape is counts + (parameter-name, count) pairs only. Must be called
 * with the SERVICE-ROLE client, server-side (see app/admin/page.tsx).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminMetricsInput } from "@/lib/admin/metrics";
import type { AdminUserRow } from "@/lib/admin/users";

/**
 * Operational user records for the admin console (finding G). Calls the
 * SECURITY DEFINER `admin_user_records` RPC (service-role only) which returns
 * ONLY operational fields — never any report content or health value. Returns []
 * on any error so the page degrades to an empty table rather than crashing.
 */
export async function fetchAdminUserRecords(
  supabase: SupabaseClient,
): Promise<AdminUserRow[]> {
  try {
    const { data, error } = await supabase.rpc("admin_user_records");
    if (error || !Array.isArray(data)) return [];
    return data as AdminUserRow[];
  } catch {
    return [];
  }
}

/** Run an exact-count HEAD query (no rows fetched) and return the count (0 if null). */
async function count(
  build: () => PromiseLike<{ count: number | null; error: unknown }>,
): Promise<number> {
  try {
    const { count: c } = await build();
    return c ?? 0;
  } catch {
    return 0;
  }
}

async function rpcRows<T>(
  supabase: SupabaseClient,
  fn: string,
  args?: Record<string, unknown>,
): Promise<T[]> {
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error || !Array.isArray(data)) return [];
    return data as T[];
  } catch {
    return [];
  }
}

async function rpcScalar(
  supabase: SupabaseClient,
  fn: string,
  args?: Record<string, unknown>,
): Promise<number> {
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error || data == null) return 0;
    return Number(data) || 0;
  } catch {
    return 0;
  }
}

const daysAgoISO = (days: number, now: number) =>
  new Date(now - days * 86_400_000).toISOString();

/**
 * Fetch every admin metric as pre-aggregated inputs. `now` is injectable for
 * deterministic date windows (defaults to Date.now()).
 */
export async function fetchAdminMetrics(
  supabase: SupabaseClient,
  now: number = Date.now(),
): Promise<AdminMetricsInput> {
  const iso7 = daysAgoISO(7, now);
  const iso30 = daysAgoISO(30, now);

  const profiles = () => supabase.from("profiles").select("*", { count: "exact", head: true });
  const reports = () => supabase.from("reports").select("*", { count: "exact", head: true });

  const [
    totalUsers,
    usersLast7,
    usersLast30,
    freePlan,
    proPlan,
    unlimitedPlan,
    adminPlan,
    activeSubscriptions,
    totalReports,
    completeReports,
    failedReports,
    reportsLast7,
    reportsLast30,
    pdfReports,
    imageReports,
  ] = await Promise.all([
    count(profiles),
    count(() => profiles().gte("created_at", iso7)),
    count(() => profiles().gte("created_at", iso30)),
    count(() => profiles().eq("plan", "free")),
    count(() => profiles().eq("plan", "pro")),
    count(() => profiles().eq("plan", "unlimited")),
    count(() => profiles().eq("plan", "admin")),
    count(() => profiles().eq("subscription_status", "active")),
    count(reports),
    count(() => reports().eq("status", "complete")),
    count(() => reports().eq("status", "failed")),
    count(() => reports().gte("created_at", iso7)),
    count(() => reports().gte("created_at", iso30)),
    count(() => reports().eq("input_kind", "pdf")),
    count(() => reports().eq("input_kind", "image")),
  ]);

  const [byCountryRaw, topParamsRaw, revenueRaw, freeAtLimit, seats] = await Promise.all([
    rpcRows<{ code: string | null; n: number }>(supabase, "admin_country_breakdown"),
    rpcRows<{ name: string; n: number }>(supabase, "admin_top_parameters", { p_limit: 10 }),
    rpcRows<{ currency: string; total_minor: number }>(supabase, "admin_revenue_this_month"),
    rpcScalar(supabase, "admin_free_users_at_limit"),
    (async () => {
      try {
        const { data } = await supabase
          .from("lifetime_seats")
          .select("claimed, cap")
          .eq("id", "founding")
          .maybeSingle();
        return { claimed: data?.claimed ?? 0, cap: data?.cap ?? 0 };
      } catch {
        return { claimed: 0, cap: 0 };
      }
    })(),
  ]);

  return {
    users: {
      total: totalUsers,
      last7: usersLast7,
      last30: usersLast30,
      byPlan: { free: freePlan, pro: proPlan, unlimited: unlimitedPlan, admin: adminPlan },
      byCountry: byCountryRaw.map((r) => ({ code: r.code, count: Number(r.n) || 0 })),
    },
    reports: {
      total: totalReports,
      complete: completeReports,
      failed: failedReports,
      processing: Math.max(0, totalReports - completeReports - failedReports),
      last7: reportsLast7,
      last30: reportsLast30,
      pdf: pdfReports,
      image: imageReports,
      unknownKind: Math.max(0, totalReports - pdfReports - imageReports),
    },
    conversion: {
      freeUsersAtLimit: freeAtLimit,
      activeSubscriptions,
      revenueByCurrency: revenueRaw.map((r) => ({
        currency: r.currency,
        totalMinor: Number(r.total_minor) || 0,
      })),
      lifetimeSeats: seats,
    },
    content: {
      topParameters: topParamsRaw.map((r) => ({ name: r.name, count: Number(r.n) || 0 })),
    },
  };
}
