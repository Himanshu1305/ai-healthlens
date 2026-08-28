/**
 * lib/consent/third-party.ts — third-party (someone-else's-data) consent.
 *
 * Uploading or deleting a report that belongs to another person processes THEIR
 * health data. The account holder must attest they are authorised. The rules
 * here are PURE and unit-tested; the recording helpers write to user_consents
 * with the family member + the typed-name signature (a new purpose, never
 * overloading an existing one). Consent is PER-MEMBER, so it is asked once per
 * member, not on every upload (T6, and the Phase 5 edge decision).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type ThirdPartyPurpose = "third_party_upload" | "third_party_deletion";

export const THIRD_PARTY_VERSION = "1";

const THIRD_PARTY_BODY: Record<ThirdPartyPurpose, string> = {
  third_party_upload:
    "You confirm you have this person's permission to upload and analyse their report. If they are under 18, you confirm you are their parent or legal guardian.",
  third_party_deletion:
    "You confirm you are authorised to delete this person's report and the results we hold for it. This cannot be undone.",
};

// --- Pure decision + validation (no I/O) -------------------------------------

export interface AttestationContext {
  /** Is the report for the account holder themselves? */
  isForSelf: boolean;
  /** Does the selected family member's age band indicate a minor? */
  memberIsMinor: boolean;
}

export interface AttestationRequirement {
  /** Is the attestation required at all? (Only when NOT for the account holder.) */
  required: boolean;
  /** Show the extra "under 18 / I am the guardian" checkbox? */
  showMinorCheckbox: boolean;
}

/**
 * Decide whether the attestation is required and whether the minor checkbox
 * shows. The minor checkbox appears ONLY for a minor age band — never alongside
 * the permission checkbox for an adult (Phase 5.2).
 */
export function decideAttestation(ctx: AttestationContext): AttestationRequirement {
  const required = !ctx.isForSelf;
  return {
    required,
    showMinorCheckbox: required && ctx.memberIsMinor,
  };
}

export interface AttestationInput {
  /** "I have this person's permission…" — always required when attesting. */
  permissionGranted: boolean;
  /** "…under 18 and I am their guardian" — required only for a minor. */
  minorGuardianConfirmed: boolean;
  /** The account holder's typed-name signature. */
  signature: string;
}

/**
 * Is the completed attestation valid? The permission checkbox and a non-empty
 * signature are always required; the minor checkbox is required only when the
 * member is a minor. Neither checkbox is ever pre-ticked (enforced in the UI).
 */
export function validateAttestation(
  input: AttestationInput,
  req: AttestationRequirement,
): boolean {
  if (!req.required) return true; // for self — no attestation needed
  if (input.permissionGranted !== true) return false;
  if (req.showMinorCheckbox && input.minorGuardianConfirmed !== true) return false;
  if (!input.signature || !input.signature.trim()) return false;
  return true;
}

// --- Recording (I/O) ---------------------------------------------------------

/** Ensure the consent_versions row for a third-party purpose exists. */
async function ensureThirdPartyVersion(
  supabase: SupabaseClient,
  purpose: ThirdPartyPurpose,
): Promise<string> {
  await supabase.from("consent_versions").upsert(
    {
      purpose,
      version: THIRD_PARTY_VERSION,
      lang: "en",
      body_md: THIRD_PARTY_BODY[purpose],
    },
    { onConflict: "purpose,version,lang", ignoreDuplicates: true },
  );
  const { data, error } = await supabase
    .from("consent_versions")
    .select("id")
    .eq("purpose", purpose)
    .eq("version", THIRD_PARTY_VERSION)
    .eq("lang", "en")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error(`consent version missing for ${purpose}`);
  return data.id as string;
}

export interface RecordThirdPartyConsentParams {
  userId: string;
  memberId: string;
  purpose: ThirdPartyPurpose;
  signature: string;
}

/**
 * Record a third-party consent for a specific member (idempotent per member via
 * the (user_id, consent_version_id, member_id) unique index). Writes one
 * append-only audit_log entry.
 */
export async function recordThirdPartyConsent(
  supabase: SupabaseClient,
  params: RecordThirdPartyConsentParams,
): Promise<void> {
  const versionId = await ensureThirdPartyVersion(supabase, params.purpose);
  const now = new Date().toISOString();
  const { error } = await supabase.from("user_consents").upsert(
    {
      user_id: params.userId,
      consent_version_id: versionId,
      member_id: params.memberId,
      signature: params.signature.trim(),
      granted: true,
      granted_at: now,
      revoked_at: null,
    },
    { onConflict: "user_id,consent_version_id,member_id" },
  );
  if (error) throw error;

  await supabase.from("audit_log").insert({
    user_id: params.userId,
    action: `consent_${params.purpose}`,
    table_name: "user_consents",
    target_id: params.memberId,
    metadata: { purpose: params.purpose },
  });
}

/** Does a per-member third-party consent already exist (granted)? */
export async function hasThirdPartyConsent(
  supabase: SupabaseClient,
  userId: string,
  memberId: string,
  purpose: ThirdPartyPurpose,
): Promise<boolean> {
  const { data: versions } = await supabase
    .from("consent_versions")
    .select("id")
    .eq("purpose", purpose);
  const ids = (versions ?? []).map((v: { id: string }) => v.id);
  if (!ids.length) return false;
  const { data } = await supabase
    .from("user_consents")
    .select("granted")
    .eq("user_id", userId)
    .eq("member_id", memberId)
    .in("consent_version_id", ids)
    .eq("granted", true)
    .limit(1);
  return !!(data && data.length);
}

/**
 * Revoke the third-party consent(s) for a member when the data they cover is
 * deleted (Phase 6.3). Soft update — the history row is kept.
 */
export async function revokeThirdPartyConsentsForMember(
  supabase: SupabaseClient,
  userId: string,
  memberId: string,
  purposes: ThirdPartyPurpose[] = ["third_party_upload", "third_party_deletion"],
): Promise<void> {
  const { data: versions } = await supabase
    .from("consent_versions")
    .select("id")
    .in("purpose", purposes);
  const ids = (versions ?? []).map((v: { id: string }) => v.id);
  if (!ids.length) return;
  await supabase
    .from("user_consents")
    .update({ granted: false, revoked_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("member_id", memberId)
    .in("consent_version_id", ids);
}
