/**
 * tests/camera-schema.test.ts — Phase 1: the encrypted `patient_name` column on
 * `reports`.
 *
 * The name is PERSONAL DATA: it is stored already-encrypted (the same
 * `v1:<iv>:<tag>:<ciphertext>` composite as report_parameters.raw_value), so the
 * live-DB tests here insert an ENCRYPTED value (as the pipeline will) and assert
 * that what lands at rest is a ciphertext that decrypts back to the original.
 *
 * Live-DB tests self-gate on credentials (describe.runIf) exactly like the other
 * integration suites; every inserted row is deleted in a finally block so the
 * staging table is left untouched.
 */
import { describe, it, expect } from "vitest";
import { createClient as createSbClient, type SupabaseClient } from "@supabase/supabase-js";
import { encrypt, decrypt, isEncrypted } from "@/lib/crypto/fields";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

function admin(): SupabaseClient {
  return createSbClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

function anon(): SupabaseClient {
  return createSbClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

async function insertReport(
  sb: SupabaseClient,
  fields: Record<string, unknown>,
): Promise<{ id: string | null; error: string | null }> {
  const { data, error } = await sb
    .from("reports")
    .insert({ owner_id: null, report_type: "blood", status: "queued", ...fields })
    .select("id")
    .single();
  return { id: data?.id ?? null, error: error?.message ?? null };
}

describe.runIf(hasDb)("camera schema: encrypted patient_name (live DB)", () => {
  // --- Positive ---
  it("stores a name encrypted at rest and it decrypts back to the original", async () => {
    const sb = admin();
    const plain = "Kamlesh Dixit";
    const { id, error } = await insertReport(sb, { patient_name: encrypt(plain) });
    expect(error).toBeNull();
    expect(id).toBeTruthy();
    try {
      const { data } = await sb
        .from("reports")
        .select("patient_name")
        .eq("id", id!)
        .single();
      const stored = data!.patient_name as string;
      // At rest it is a ciphertext, NOT the plaintext name.
      expect(isEncrypted(stored)).toBe(true);
      expect(stored).not.toContain(plain);
      // And it decrypts to exactly the original.
      expect(decrypt(stored)).toBe(plain);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  it("round-trips a name with Devanagari and accented characters", async () => {
    const sb = admin();
    const plain = "कमलेश दीक्षित (José Ñuñez)";
    const { id, error } = await insertReport(sb, { patient_name: encrypt(plain) });
    expect(error).toBeNull();
    try {
      const { data } = await sb
        .from("reports")
        .select("patient_name")
        .eq("id", id!)
        .single();
      expect(decrypt(data!.patient_name as string)).toBe(plain);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  it("the column exists and selects cleanly", async () => {
    const sb = admin();
    const { error } = await sb.from("reports").select("id, patient_name").limit(1);
    expect(error).toBeNull();
  });

  // --- Negative ---
  it("accepts NULL patient_name (reports without a readable name are normal)", async () => {
    const sb = admin();
    const { id, error } = await insertReport(sb, { patient_name: null });
    expect(error).toBeNull();
    try {
      const { data } = await sb
        .from("reports")
        .select("patient_name")
        .eq("id", id!)
        .single();
      expect(data!.patient_name).toBeNull();
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  it("an anon client (no session) cannot read a report's patient_name under RLS", async () => {
    const sb = admin();
    const { id } = await insertReport(sb, { patient_name: encrypt("Secret Name") });
    try {
      const { data } = await anon()
        .from("reports")
        .select("id, patient_name")
        .eq("id", id!);
      // The select policy is auth.uid() = owner_id; an anon client sees no rows.
      expect(data ?? []).toHaveLength(0);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  // --- Edge ---
  it("stores a very long name without truncation", async () => {
    const sb = admin();
    const plain = "Ravi ".repeat(60).trim(); // ~300 chars
    const { id, error } = await insertReport(sb, { patient_name: encrypt(plain) });
    expect(error).toBeNull();
    try {
      const { data } = await sb
        .from("reports")
        .select("patient_name")
        .eq("id", id!)
        .single();
      expect(decrypt(data!.patient_name as string)).toBe(plain);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  it("a name with quotes and special characters does not break encryption at rest", async () => {
    const sb = admin();
    const plain = `D'Souza "Junior" <A&B>; O\\Brien`;
    const { id, error } = await insertReport(sb, { patient_name: encrypt(plain) });
    expect(error).toBeNull();
    try {
      const { data } = await sb
        .from("reports")
        .select("patient_name")
        .eq("id", id!)
        .single();
      expect(decrypt(data!.patient_name as string)).toBe(plain);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });
});

// --- Pure encryption behaviour (no DB) — patient-name specific -----------------
describe("camera schema: patient_name encryption is well-formed", () => {
  it("encrypts a plain name into the v1 composite and back", () => {
    const ct = encrypt("Aarav Sharma");
    expect(isEncrypted(ct)).toBe(true);
    expect(ct).not.toContain("Aarav");
    expect(decrypt(ct)).toBe("Aarav Sharma");
  });

  it("two encryptions of the same name differ (random IV)", () => {
    expect(encrypt("Same Name")).not.toBe(encrypt("Same Name"));
  });
});
