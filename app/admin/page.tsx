import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/current";
import { adminGate } from "@/lib/admin/access";

/**
 * app/admin/page.tsx — the admin business dashboard (admin-only).
 *
 * Server component. The AdminLayout already gates the whole /admin segment; this
 * page ALSO gates itself (defense in depth) with the SAME server-side plan check
 * — never a client-side hide, because the data is business-sensitive. All metric
 * queries run server-side via the service role; no Supabase client ships to the
 * admin's browser (this file is not a client component and imports no browser
 * client). Phase 4 fills the cards.
 */
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Server-side gate (same decision as the layout, read fresh per request).
  const gate = adminGate(!!user, user ? await getUserPlan(supabase, user.id) : null);
  if (gate === "redirect-login") redirect("/login?next=%2Fadmin");
  if (gate !== "allow") redirect("/dashboard");

  return (
    <div data-testid="admin-dashboard">
      <h1 className="font-serif text-3xl font-semibold text-ink">Business dashboard</h1>
      <p className="mt-2 text-muted">
        Aggregate numbers only — no individual names, emails or report contents.
      </p>
    </div>
  );
}
