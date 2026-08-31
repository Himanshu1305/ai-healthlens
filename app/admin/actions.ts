"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { targetPlanFor, type ManualPlanChange } from "@/lib/admin/users";

/** Assert the caller is an admin; returns their id (for audit). Redirects otherwise. */
async function requireAdminUser(next = "%2Fadmin"): Promise<{ id: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${next}`);
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.plan !== "admin") redirect("/");
  return { id: user.id };
}

async function requireAdmin(): Promise<void> {
  await requireAdminUser("%2Fadmin%2Fdictionary");
}

/**
 * Grant or revoke Pro from the admin console (finding G, Phase 6.3). This is a
 * MANUAL grant, entirely separate from Razorpay: it writes ONLY `plan`, never a
 * subscription field, so it never creates or cancels a subscription and — with
 * subscription_id left null — is protected from the downgrade sweep. Only the two
 * safe transitions are permitted (free→pro, a manual pro→free); a subscription-
 * managed, unlimited or admin account is never touched. Every change is
 * audit-logged (who, what, when).
 */
export async function setUserPlanAction(formData: FormData): Promise<void> {
  const admin = await requireAdminUser("%2Fadmin%2Fusers");
  const targetUserId = String(formData.get("userId") ?? "");
  const change = String(formData.get("change") ?? "") as ManualPlanChange;
  const confirmed = formData.get("confirm") === "true";
  if (!targetUserId || !confirmed || (change !== "grant_pro" && change !== "revoke_free")) {
    revalidatePath("/admin/users");
    return;
  }

  const service = createServiceClient();
  const { data: prof } = await service
    .from("profiles")
    .select("plan, subscription_id")
    .eq("id", targetUserId)
    .maybeSingle();
  if (!prof) {
    revalidatePath("/admin/users");
    return;
  }
  const currentPlan = (prof as { plan: string | null }).plan;
  const managed = !!(prof as { subscription_id: string | null }).subscription_id;

  // Guard: only the two safe manual transitions, and never on a subscription-
  // managed / unlimited / admin account (protects billing state — the edge case).
  const allowed =
    (change === "grant_pro" && currentPlan === "free" && !managed) ||
    (change === "revoke_free" && currentPlan === "pro" && !managed);
  if (!allowed) {
    revalidatePath("/admin/users");
    return;
  }

  const target = targetPlanFor(change);
  // Set ONLY plan. subscription_id stays null → the sweep protects the grant.
  await service.from("profiles").update({ plan: target }).eq("id", targetUserId);
  await service.from("audit_log").insert({
    user_id: admin.id,
    action: change === "grant_pro" ? "admin_grant_pro" : "admin_revoke_pro",
    table_name: "profiles",
    target_id: targetUserId,
    metadata: { from: currentPlan, to: target, manual: true },
  });
  revalidatePath("/admin/users");
}

/** Dictionary tables are service-role-writable only (RLS). */
export async function setParameterVerified(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const verified = formData.get("verified") === "true";
  if (id) {
    const service = createServiceClient();
    await service.from("parameters").update({ verified }).eq("id", id);
  }
  revalidatePath("/admin/dictionary");
}

export async function setRangeVerified(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const verified = formData.get("verified") === "true";
  if (id) {
    const service = createServiceClient();
    await service.from("reference_ranges").update({ verified }).eq("id", id);
  }
  revalidatePath("/admin/ranges");
}
