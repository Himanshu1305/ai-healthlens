/**
 * lib/ai/agent-context.ts — build the PII-STRIPPED AgentContext for a report the
 * user owns (their own or a family member's — both carry the account holder's
 * owner_id). NEVER includes the patient name, email or any identifier (G5/A1):
 * only the report label (lab + date), the profile age band/sex, the parameters
 * (value/unit/range/flag/one-liner/page-slug) and the deterministic whole-report
 * reading. Owner-scoped queries only; defensive (empty context on any error).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgentContext, AgentParameter } from "@/lib/ai/agent";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { foodSummaryForParameter } from "@/content/foods/data";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";

/** The nutrient-hub slug that relates to a parameter, or null (BIGBATCH — so Meera
 *  can point to a cited food list). Covers the five hub-linked parameters and the
 *  iron-studies group that map to a hub. */
function foodHubFor(slug: string | null): string | null {
  if (!slug) return null;
  const card = foodSummaryForParameter(slug);
  if (card) return card.hub.slug;
  return parameterFoodSection(slug)?.hubSlug ?? null;
}

function labelDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export interface AgentContextResult {
  ok: boolean;
  /** 403 when the report is not owned by the user; 404 when it does not exist. */
  status?: 403 | 404;
  context: AgentContext | null;
}

export async function loadAgentContext(
  supabase: SupabaseClient,
  userId: string,
  reportId: string,
): Promise<AgentContextResult> {
  try {
    const { data: report } = await supabase
      .from("reports")
      .select("id, owner_id, status, lab_name, report_date, age_band, sex")
      .eq("id", reportId)
      .maybeSingle();
    if (!report) return { ok: false, status: 404, context: null };
    if ((report as { owner_id?: string }).owner_id !== userId) {
      return { ok: false, status: 403, context: null };
    }
    const rep = report as {
      lab_name: string | null; report_date: string | null;
      age_band: string | null; sex: string | null;
    };

    // FINAL task-2 — pull value_text/value_operator so Meera can quote a
    // detection-limit "<0.005". Selected DEFENSIVELY: if migration 0028 is not yet
    // applied the extended select errors and we fall back to the base columns.
    const AGENT_BASE = "parameter_id, canonical_value, value, unit, ref_low, ref_high, ref_text, flag";
    let rows: Record<string, unknown>[] | null = null;
    {
      const ext = await supabase
        .from("report_parameters")
        .select(`${AGENT_BASE}, value_text, value_operator`)
        .eq("report_id", reportId);
      if (ext.error) {
        const base = await supabase.from("report_parameters").select(AGENT_BASE).eq("report_id", reportId);
        rows = (base.data as Record<string, unknown>[] | null) ?? null;
      } else {
        rows = (ext.data as Record<string, unknown>[] | null) ?? null;
      }
    }
    const paramRows = rows ?? [];

    const paramIds = Array.from(new Set(paramRows.map((r) => r.parameter_id).filter(Boolean))) as string[];
    const nameById = new Map<string, string>();
    if (paramIds.length) {
      const { data: dict } = await supabase
        .from("parameters")
        .select("id, canonical_name, display_name")
        .in("id", paramIds);
      for (const d of dict ?? [])
        nameById.set(d.id as string, (d.display_name as string) ?? (d.canonical_name as string));
    }

    const parameters: AgentParameter[] = [];
    for (const r of paramRows) {
      const name = r.parameter_id ? nameById.get(r.parameter_id as string) : null;
      if (!name) continue;
      const value = (r.canonical_value ?? r.value) as number | null;
      const page = getParameterPageByCanonical(name);
      // FINAL task-2 — the printed display form ("<0.005"/"Non-Reactive"), when it
      // differs from the bare number. From value_text, or reconstructed from the
      // operator + numeric value.
      const op =
        r.value_operator === "lessThan" ? "<" : r.value_operator === "greaterThan" ? ">" : "";
      const vt = ((r.value_text as string | null) ?? "").trim();
      const displayValue = vt || (op && value !== null ? `${op}${value}` : null);
      // FIX-12 — a parameter is "flagged" for care-context purposes when its flag
      // is anything other than normal / unparsed (low/high/critical/borderline).
      const flag = (r.flag as string) ?? "unparsed";
      const agentFlagged = flag !== "normal" && flag !== "unparsed" && flag !== "";
      parameters.push({
        name,
        value: value ?? 0,
        unit: (r.unit as string) ?? "",
        refLow: (r.ref_low as number | null) ?? null,
        refHigh: (r.ref_high as number | null) ?? null,
        refText: (r.ref_text as string | null) ?? null,
        flag: (r.flag as string) ?? "unparsed",
        displayValue,
        oneLiner: page?.inPlainWords ?? "",
        slug: page?.slug ?? null,
        foodHub: foodHubFor(page?.slug ?? null),
        // FIX-12 — cited care context, only for FLAGGED params (the ones a reader
        // asks about), so Meera answers family/time/supplement questions from the
        // curated note. Within-range params omit them to keep the prompt focused.
        familyContext: agentFlagged ? page?.familyContext ?? null : null,
        timeContext: agentFlagged ? page?.timeContext ?? null : null,
        medicationNote: agentFlagged ? page?.medicationNote ?? null : null,
      });
    }

    // The deterministic whole-report reading (the model's warm v3 opening if
    // present — already value-grounded and PII-free), else null.
    const { data: analysis } = await supabase
      .from("analyses")
      .select("output")
      .eq("report_id", reportId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const out = (analysis as { output?: { reportSummary?: unknown } } | null)?.output;
    const patternSummary = typeof out?.reportSummary === "string" && out.reportSummary.trim()
      ? out.reportSummary.trim()
      : null;

    const labelBits = [rep.lab_name?.trim() || "Your", labelDate(rep.report_date)].filter(Boolean);
    const context: AgentContext = {
      profile: { ageBand: rep.age_band, sex: rep.sex },
      report: { label: labelBits.join(" · ") },
      patternSummary,
      parameters,
    };
    return { ok: true, context };
  } catch {
    return { ok: false, status: 404, context: null };
  }
}
