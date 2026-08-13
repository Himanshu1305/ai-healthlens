"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  addFamilyMember,
  softDeleteFamilyMember,
  validateFamilyMember,
  type FamilyInput,
} from "@/lib/family/logic";

export interface FamilyState {
  error?: "label" | "minor_consent";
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
