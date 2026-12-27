/**
 * lib/engagement/load.ts — reads a user's reports + parameter history for the
 * engagement surfaces (annual review, trend improvement, family completeness).
 *
 * Uses simple owner-scoped queries joined in JS (no relationship-name guessing),
 * and is fully defensive: any query error degrades to empty data so the pages
 * render their empty state rather than crashing. canonical_value is plaintext
 * (trends), so no decryption is needed here.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnnualReport, AnnualParameterReading } from "@/lib/engagement/annual-review";
import type { Reading } from "@/lib/engagement/trends";
import type { FamilyMemberReportState } from "@/lib/engagement/family";
import { loadDocumentTypes } from "@/lib/documents/store";

export interface EngagementData {
  reports: AnnualReport[];
  /** Flat readings for annual review (canonical + outOfRange). */
  annualReadings: AnnualParameterReading[];
  /** Per-canonical readings series for trend detection. */
  seriesByCanonical: Map<string, (Reading & { unit: string })[]>;
  family: FamilyMemberReportState[];
}

const EMPTY: EngagementData = {
  reports: [],
  annualReadings: [],
  seriesByCanonical: new Map(),
  family: [],
};

function isOutOfRange(v: number | null, lo: number | null, hi: number | null): boolean {
  if (v === null || lo === null || hi === null) return false;
  return v < lo || v > hi;
}

export async function loadEngagementData(
  supabase: SupabaseClient,
  userId: string,
): Promise<EngagementData> {
  try {
    const { data: reportRows } = await supabase
      .from("reports")
      .select("id, created_at, member_id")
      .eq("owner_id", userId);
    // Explained documents carry no lab values: they are not part of any series.
    const documents = await loadDocumentTypes(supabase, (reportRows ?? []).map((r) => r.id as string));
    const reports = (reportRows ?? []).filter((r) => !documents.has(r.id as string));
    if (reports.length === 0) return { ...EMPTY, seriesByCanonical: new Map() };

    const reportDate = new Map<string, string>(
      reports.map((r) => [r.id as string, r.created_at as string]),
    );
    const ids = reports.map((r) => r.id as string);

    const { data: paramRows } = await supabase
      .from("report_parameters")
      .select("report_id, parameter_id, canonical_value, ref_low, ref_high, flag, unit")
      .in("report_id", ids);
    const params = paramRows ?? [];

    // Resolve parameter names.
    const paramIds = Array.from(
      new Set(params.map((p) => p.parameter_id).filter(Boolean)),
    ) as string[];
    const nameById = new Map<string, string>();
    if (paramIds.length) {
      const { data: dict } = await supabase
        .from("parameters")
        .select("id, canonical_name, display_name")
        .in("id", paramIds);
      for (const d of dict ?? []) {
        nameById.set(d.id as string, (d.display_name as string) ?? (d.canonical_name as string));
      }
    }

    const annualReadings: AnnualParameterReading[] = [];
    const seriesByCanonical = new Map<string, (Reading & { unit: string })[]>();

    for (const p of params) {
      const canonical = p.parameter_id ? nameById.get(p.parameter_id as string) : null;
      const dateISO = reportDate.get(p.report_id as string);
      const value = p.canonical_value as number | null;
      if (!canonical || !dateISO || value === null) continue;
      annualReadings.push({
        canonical,
        value,
        dateISO,
        outOfRange: isOutOfRange(value, p.ref_low as number, p.ref_high as number),
      });
      if (p.ref_low !== null && p.ref_high !== null) {
        const arr = seriesByCanonical.get(canonical) ?? [];
        arr.push({
          value,
          dateISO,
          refLow: p.ref_low as number,
          refHigh: p.ref_high as number,
          unit: (p.unit as string) ?? "",
        });
        seriesByCanonical.set(canonical, arr);
      }
    }

    // Family: latest report date per family member.
    const { data: memberRows } = await supabase
      .from("family_members")
      .select("id")
      .eq("owner_id", userId)
      .is("deleted_at", null);
    const members = memberRows ?? [];
    const latestByMember = new Map<string, string>();
    for (const r of reports) {
      const mid = r.member_id as string | null;
      if (!mid) continue;
      const prev = latestByMember.get(mid);
      if (!prev || new Date(r.created_at as string) > new Date(prev)) {
        latestByMember.set(mid, r.created_at as string);
      }
    }
    const family: FamilyMemberReportState[] = members.map((m) => ({
      lastReportISO: latestByMember.get(m.id as string),
    }));

    const annualReports: AnnualReport[] = reports.map((r) => ({
      dateISO: r.created_at as string,
    }));

    return { reports: annualReports, annualReadings, seriesByCanonical, family };
  } catch {
    return { ...EMPTY, seriesByCanonical: new Map() };
  }
}
