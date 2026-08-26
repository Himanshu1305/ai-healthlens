/**
 * tests/day9-schema.test.ts — Phase 1: the report_date / lab_name / panel_summary
 * columns on `reports`.
 *
 * Live-DB tests self-gate on credentials (describe.runIf) exactly like the other
 * integration suites. Every inserted row is deleted in a finally block so the
 * staging table is left untouched.
 */
import { describe, it, expect } from "vitest";
import { createClient as createSbClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

function admin(): SupabaseClient {
  return createSbClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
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

describe.runIf(hasDb)("day9 schema: report_date / lab_name / panel_summary (live DB)", () => {
  // --- Positive ---
  it("accepts a valid ISO report_date, a lab_name and a panel_summary array", async () => {
    const sb = admin();
    const { id, error } = await insertReport(sb, {
      report_date: "2024-10-10",
      lab_name: "MedPlus Diagnostics",
      panel_summary: ["cbc", "lipid", "thyroid"],
    });
    expect(error).toBeNull();
    expect(id).toBeTruthy();
    try {
      const { data } = await sb
        .from("reports")
        .select("report_date, lab_name, panel_summary")
        .eq("id", id!)
        .single();
      expect(data!.report_date).toBe("2024-10-10");
      expect(data!.lab_name).toBe("MedPlus Diagnostics");
      expect(data!.panel_summary).toEqual(["cbc", "lipid", "thyroid"]);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  it("the three columns exist and select cleanly", async () => {
    const sb = admin();
    const { error } = await sb
      .from("reports")
      .select("id, report_date, lab_name, panel_summary")
      .limit(1);
    expect(error).toBeNull();
  });

  // --- Negative ---
  it("rejects a non-date string for report_date", async () => {
    const sb = admin();
    const { id, error } = await insertReport(sb, { report_date: "not-a-date" });
    // Postgres rejects the bad date; nothing is inserted.
    expect(error).toBeTruthy();
    expect(id).toBeNull();
    if (id) await sb.from("reports").delete().eq("id", id);
  });

  it("existing rows with NULL metadata still read (backward compatibility)", async () => {
    const sb = admin();
    // The one existing complete report must still load with the new columns.
    const { data, error } = await sb
      .from("reports")
      .select("id, status, report_date, lab_name, panel_summary")
      .eq("id", "0db36264-0940-4470-adfa-8940914e7d2f")
      .maybeSingle();
    expect(error).toBeNull();
    // Row exists (the known Day-9 test report) and reads without error even
    // when the three new columns are NULL.
    if (data) {
      expect(data).toHaveProperty("report_date");
      expect(data).toHaveProperty("lab_name");
      expect(data).toHaveProperty("panel_summary");
    }
  });

  // --- Edge ---
  it("accepts NULL report_date (reports without a printed date)", async () => {
    const sb = admin();
    const { id, error } = await insertReport(sb, { report_date: null });
    expect(error).toBeNull();
    try {
      const { data } = await sb
        .from("reports")
        .select("report_date")
        .eq("id", id!)
        .single();
      expect(data!.report_date).toBeNull();
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  it("accepts an empty panel_summary array", async () => {
    const sb = admin();
    const { id, error } = await insertReport(sb, { panel_summary: [] });
    expect(error).toBeNull();
    try {
      const { data } = await sb
        .from("reports")
        .select("panel_summary")
        .eq("id", id!)
        .single();
      expect(data!.panel_summary).toEqual([]);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });

  it("accepts a lab_name with non-ASCII characters (Indian lab names)", async () => {
    const sb = admin();
    const name = "Śrī Diagnostics — पैथोलॉजी";
    const { id, error } = await insertReport(sb, { lab_name: name });
    expect(error).toBeNull();
    try {
      const { data } = await sb
        .from("reports")
        .select("lab_name")
        .eq("id", id!)
        .single();
      expect(data!.lab_name).toBe(name);
    } finally {
      await sb.from("reports").delete().eq("id", id!);
    }
  });
});
