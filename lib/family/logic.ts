/** lib/family/logic.ts — family member validation + writes. */
import type { SupabaseClient } from "@supabase/supabase-js";

export function isMinor(yearOfBirth: number, currentYear: number): boolean {
  if (!Number.isFinite(yearOfBirth)) return false;
  return currentYear - yearOfBirth < 18;
}

/**
 * May a user on a plan whose family cap is `maxMembers` add another member,
 * given they already have `currentCount`? A cap of 0 (free) can never add.
 * The gate is INCLUSIVE — at the cap, no more may be added.
 */
export function canAddFamilyMember(
  currentCount: number,
  maxMembers: number,
): boolean {
  if (maxMembers <= 0) return false;
  return currentCount < maxMembers;
}

export interface FamilyInput {
  label: string;
  yearOfBirth?: number | null;
  sex?: string | null;
  knownConditions: string[];
  minorConsent: boolean;
}

export type FamilyValidation = { ok: true } | { ok: false; error: "label" | "minor_consent" };

export function validateFamilyMember(
  input: FamilyInput,
  currentYear: number,
): FamilyValidation {
  if (!input.label || !input.label.trim()) return { ok: false, error: "label" };
  if (
    input.yearOfBirth != null &&
    isMinor(input.yearOfBirth, currentYear) &&
    !input.minorConsent
  ) {
    return { ok: false, error: "minor_consent" };
  }
  return { ok: true };
}

export async function addFamilyMember(
  supabase: SupabaseClient,
  ownerId: string,
  input: FamilyInput,
  currentYear: number,
): Promise<string> {
  const minor =
    input.yearOfBirth != null && isMinor(input.yearOfBirth, currentYear);
  const { data, error } = await supabase
    .from("family_members")
    .insert({
      owner_id: ownerId,
      label: input.label.trim(),
      year_of_birth: input.yearOfBirth ?? null,
      sex: input.sex ?? null,
      known_conditions: input.knownConditions ?? [],
      minor_consent_confirmed_at:
        minor && input.minorConsent ? new Date().toISOString() : null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function softDeleteFamilyMember(
  supabase: SupabaseClient,
  id: string,
): Promise<void> {
  const { error } = await supabase
    .from("family_members")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
