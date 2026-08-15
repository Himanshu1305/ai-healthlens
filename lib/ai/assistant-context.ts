/**
 * lib/ai/assistant-context.ts — builds the grounded AssistantContext for a
 * report the user owns: the report's parameters (with the AI explanation) plus
 * that user's cross-report history (for trend questions). Owner-scoped queries
 * only; defensive (returns an empty context on any error).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AssistantContext, AssistantParameter } from "@/lib/ai/assistant";

export async function loadAssistantContext(
  supabase: SupabaseClient,
  userId: string,
  reportId: string,
): Promise<AssistantContext> {
  try {
    // Verify ownership.
    const { data: report } = await supabase
      .from("reports")
      .select("id, owner_id")
      .eq("id", reportId)
      .maybeSingle();
    if (!report || (report as { owner_id?: string }).owner_id !== userId) {
      return { parameters: [], history: [] };
    }

    const { data: rows } = await supabase
      .from("report_parameters")
      .select("parameter_id, canonical_value, value, unit, ref_low, ref_high, flag")
      .eq("report_id", reportId);
    const paramRows = rows ?? [];

    // Names + AI explanations.
    const paramIds = Array.from(
      new Set(paramRows.map((r) => r.parameter_id).filter(Boolean)),
    ) as string[];
    const nameById = new Map<string, string>();
    if (paramIds.length) {
      const { data: dict } = await supabase
        .from("parameters")
        .select("id, canonical_name, display_name")
        .in("id", paramIds);
      for (const d of dict ?? [])
        nameById.set(d.id as string, (d.display_name as string) ?? (d.canonical_name as string));
    }

    const { data: analysis } = await supabase
      .from("analyses")
      .select("output")
      .eq("report_id", reportId)
      .maybeSingle();
    const explByName = new Map<string, string>();
    const out = (analysis as { output?: { parameters?: unknown[] } } | null)?.output;
    for (const p of (out?.parameters ?? []) as Array<Record<string, unknown>>) {
      const name = typeof p.canonicalName === "string" ? p.canonicalName : "";
      const text =
        (p.whatYourValueMeans as string) || (p.explanation as string) || (p.whatItMeasures as string) || "";
      if (name) explByName.set(name, text);
    }

    const parameters: AssistantParameter[] = [];
    for (const r of paramRows) {
      const canonical = r.parameter_id ? nameById.get(r.parameter_id as string) : null;
      if (!canonical) continue;
      const value = (r.canonical_value ?? r.value) as number | null;
      parameters.push({
        canonical,
        value: value ?? 0,
        unit: (r.unit as string) ?? "",
        flag: (r.flag as string) ?? "unparsed",
        refLow: (r.ref_low as number) ?? undefined,
        refHigh: (r.ref_high as number) ?? undefined,
        explanation: explByName.get(canonical) ?? "",
      });
    }

    // History across all the user's reports for trends.
    const { data: myReports } = await supabase
      .from("reports")
      .select("id, created_at")
      .eq("owner_id", userId);
    const dateById = new Map<string, string>(
      (myReports ?? []).map((r) => [r.id as string, r.created_at as string]),
    );
    const ids = Array.from(dateById.keys());
    const history: AssistantContext["history"] = [];
    if (ids.length) {
      const { data: hist } = await supabase
        .from("report_parameters")
        .select("report_id, parameter_id, canonical_value")
        .in("report_id", ids);
      for (const h of hist ?? []) {
        const canonical = h.parameter_id ? nameById.get(h.parameter_id as string) : null;
        const dateISO = dateById.get(h.report_id as string);
        const value = h.canonical_value as number | null;
        if (!canonical || !dateISO || value === null) continue;
        history.push({ canonical, value, dateISO });
      }
    }

    return { parameters, history };
  } catch {
    return { parameters: [], history: [] };
  }
}
