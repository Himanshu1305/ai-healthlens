"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  addFamilyMember,
  softDeleteFamilyMember,
  validateFamilyMember,
  canAddFamilyMember,
  type FamilyInput,
} from "@/lib/family/logic";
import { getUserEntitlements } from "@/lib/plans/current";

export interface FamilyState {
  error?: "label" | "minor_consent" | "locked" | "cap";
  ok?: boolean;
}

export async function addMemberAction(
  _prev: FamilyState,
  formData: FormData,
): Promise<FamilyState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Ffamily");

  const yobRaw = String(formData.get("yearOfBirth") ?? "").trim();
  const input: FamilyInput = {
    label: String(formData.get("label") ?? ""),
    yearOfBirth: yobRaw ? Number(yobRaw) : null,
    sex: (String(formData.get("sex") ?? "") || null) as string | null,
    knownConditions: formData.getAll("conditions").map((c) => String(c)),
    minorConsent: formData.get("minorConsent") === "on",
  };

  const currentYear = new Date().getFullYear();
  const v = validateFamilyMember(input, currentYear);
  if (!v.ok) return { error: v.error };

  // Entitlement + cap enforcement (Session B, Phase 5.2). Free (cap 0) can never
  // add; pro is capped at 4. A block is a clear message, never a crash.
  const entitlements = await getUserEntitlements(supabase, user.id);
  if (entitlements.familyMembers <= 0) return { error: "locked" };
  const { count } = await supabase
    .from("family_members")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .is("deleted_at", null);
  if (!canAddFamilyMember(count ?? 0, entitlements.familyMembers)) {
    return { error: "cap" };
  }

  await addFamilyMember(supabase, user.id, input, currentYear);
  revalidatePath("/family");
  return { ok: true };
}

export async function deleteMemberAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Ffamily");

  const id = String(formData.get("id") ?? "");
  if (id) await softDeleteFamilyMember(supabase, id);
  revalidatePath("/family");
}
