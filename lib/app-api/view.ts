/**
 * lib/app-api/view.ts — one finished report as plain data for the Android app.
 *
 * Built from the SAME functions as the website's results page, so the app and
 * the site can never disagree: flags and ranges come from the lab's values
 * (never from AI), prose from the stored analysis, questions from the
 * deterministic generator. Text is in the reader's language when it has been
 * written; `needsLocalizing` tells the app to ask for it.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalysisOutput } from "@/lib/types";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { buildCardModel } from "@/lib/results/parameter-card";
import { plainLabel, systemFor } from "@/lib/results/glance";
import { translator, type Translate } from "@/lib/results/report-prose";
import { generateReportQuestions } from "@/lib/questions/generate";
import { nativeRangeContext } from "@/content/i18n/range-context-text";
import { TUMOUR_MARKER_BANNER } from "@/content/parameters/types";
import { statusTone } from "@/lib/results/summary";

const BASE =
  "parameter_id, raw_name, value, canonical_value, unit, ref_low, ref_high, ref_source, ref_text, flag, quality_flags, source_location, parameters(display_name, canonical_unit, category)";

type Row = DbReportParameter & {
  parameters?: { display_name?: string | null; canonical_unit?: string | null; category?: string | null } | null;
};

export interface AppResult {
  name: string;
  plainName: string | null;
  /** Exactly what to show; null when the value could not be read. */
  value: string | null;
  unit: string;
  low: number | null;
  high: number | null;
  flag: string;
  tone: "good" | "warn" | "critical" | "muted";
  /** Why there is no comparison, when there is none. */
  reason: "no_range" | "calculated" | "unreadable" | "word" | null;
  /** For a word result: the word the lab expects. */
  expected: string | null;
  system: string;
  page: number | null;
  about: string;
  meaning: string;
  limits: string;
  note: string;
  labNote: string;
}

export interface AppReport {
  id: string;
  status: "complete";
  labName: string | null;
  date: string;
  urgent: boolean;
  counts: { total: number; within: number; outside: number; uncomparable: number };
  results: AppResult[];
  questions: string[];
  language: "en" | "hi";
  needsLocalizing: boolean;
}

export interface CompleteReportRow {
  id: string;
  lab_name: string | null;
  report_date: string | null;
  created_at: string;
  age_band: string | null;
  sex: string | null;
}

export async function loadRows(service: SupabaseClient, reportId: string): Promise<Row[]> {
  const ext = await service
    .from("report_parameters")
    .select(`${BASE}, value_text, value_operator, lab_note`)
    .eq("report_id", reportId);
  const res = ext.error ? await service.from("report_parameters").select(BASE).eq("report_id", reportId) : ext;
  // Never show a report as empty because a lookup failed.
  if (res.error) throw new Error("results lookup failed");
  return (res.data ?? []) as unknown as Row[];
}

export async function buildAppReport(
  service: SupabaseClient,
  report: CompleteReportRow,
  lang: "en" | "hi",
): Promise<AppReport> {
  const [rows, analysisRes] = await Promise.all([
    loadRows(service, report.id),
    service
      .from("analyses")
      .select("id, output")
      .eq("report_id", report.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (analysisRes.error) throw new Error("analysis lookup failed");
  const raw = analysisRes.data?.output as unknown;
  const analysis = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as AnalysisOutput) : null;
  const view = buildResultsView(rows, analysis);

  let tr: Translate | null = null;
  if (lang !== "en" && analysis && analysisRes.data?.id) {
    const { data } = await service
      .from("analysis_localizations")
      .select("output")
      .eq("analysis_id", analysisRes.data.id)
      .eq("language", lang)
      .maybeSingle();
    tr = translator(data?.output);
  }
  const say: Translate = tr ?? ((s) => s);

  const category = new Map<string, string>();
  for (const r of rows) {
    const name = r.parameters?.display_name || r.raw_name || "";
    if (name && r.parameters?.category) category.set(name, r.parameters.category);
  }
  // Checked one-liners for tests with no guide page (same rule as the site).
  const missing = [
    ...new Set(
      view.params.filter((p) => !buildCardModel(p, view.analysisByName[p.canonical]).oneLiner).map((p) => p.canonical),
    ),
  ];
  const fallback = new Map<string, string>();
  if (missing.length) {
    const { data } = await service.from("parameter_fallbacks").select("name, description, t2_passed").in("name", missing);
    for (const f of (data ?? []) as Array<{ name: string; description: string | null; t2_passed: boolean | null }>) {
      if (f.description && f.t2_passed !== false) fallback.set(f.name, f.description);
    }
  }

  const results = view.params.map((p): AppResult => {
    const m = buildCardModel(p, view.analysisByName[p.canonical]);
    const unreadable = p.flag === "unparsed" && p.unparsedReason === "unreadable" && !p.isQualitative;
    const plain = plainLabel(p.canonical);
    const about = m.oneLiner || fallback.get(p.canonical) || "";
    const note = m.rangeContextNote ? (nativeRangeContext(lang, p.canonical) ?? say(m.rangeContextNote)) : "";
    return {
      name: p.canonical,
      plainName: plain ? say(plain) : null,
      value: unreadable ? null : p.isQualitative ? (p.displayValue ?? "") : (p.displayValue ?? String(p.value)),
      unit: p.isQualitative ? "" : p.unit,
      low: p.hasRange ? p.refLow : null,
      high: p.hasRange ? p.refHigh : null,
      flag: p.flag,
      tone: statusTone(p.flag),
      reason: p.isQualitative ? "word" : p.unparsedReason,
      expected: p.isQualitative && p.refText ? p.refText.replace(/\s+/g, " ").trim() : null,
      system: systemFor(p.canonical, category.get(p.canonical)),
      page: p.page ?? null,
      about: about ? say(about) : "",
      meaning: m.valueMeaning ? say(m.valueMeaning) : "",
      limits: [m.isTumourMarker ? say(TUMOUR_MARKER_BANNER) : "", m.cannotTellYou ? say(m.cannotTellYou) : ""].filter(Boolean).join(" "),
      note,
      labNote: p.labNote ?? "",
    };
  });

  const questions = generateReportQuestions(
    view.params.map((p) => ({ canonical: p.canonical, value: p.value, unit: p.unit, flag: p.flag, refLow: p.refLow, refHigh: p.refHigh })),
    { sex: report.sex, ageBand: report.age_band },
  ).flatMap((g) => g.questions.map(say));

  return {
    id: report.id,
    status: "complete",
    labName: report.lab_name?.trim() || null,
    date: report.report_date ?? report.created_at.slice(0, 10),
    urgent: view.urgent,
    counts: {
      total: view.summary.total,
      within: view.summary.normal,
      outside: view.summary.outside,
      uncomparable: view.summary.uncomparable,
    },
    results,
    questions: [...new Set(questions)],
    language: tr ? lang : "en",
    needsLocalizing: lang !== "en" && !tr && !!analysis,
  };
}
