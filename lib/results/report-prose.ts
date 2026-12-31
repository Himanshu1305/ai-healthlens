/**
 * lib/results/report-prose.ts — every English sentence the results page shows
 * for one report, so the server can write it in the reader's language. The
 * localize API rebuilds these from the database itself; it never accepts text
 * from the browser. No patient name, lab name or id is ever included.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalysisOutput, QuestionGroup } from "@/lib/types";
import { buildResultsView, type DbReportParameter, type DisplayParam, type AnalysisParam } from "@/lib/results/build";
import { buildCardModel } from "@/lib/results/parameter-card";
import { buildReportSummary, type ReportSummary, type SynthParam } from "@/lib/results/synthesis";
import { buildAppointmentGuide, type AppointmentGuide } from "@/lib/results/appointment-guide";
import { buildGlance, plainLabel, type Glance } from "@/lib/results/glance";
import { triageParams } from "@/lib/results/triage";
import { generateReportQuestions, generateComparisonQuestions, type PriorReport } from "@/lib/questions/generate";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { PANEL_BY_KEY, TUMOUR_MARKER_BANNER } from "@/content/parameters/types";
import { analysisProse, uniqueStrings } from "@/lib/ai/localize-analysis";
import { nativeRangeContext } from "@/content/i18n/range-context-text";

/** English → native lookup; anything not localized stays English. */
export type Translate = (english: string) => string;

export function translator(output: unknown, englishOnlyLabel?: string): Translate | null {
  const strings = (output as { strings?: unknown } | null)?.strings;
  if (!strings || typeof strings !== "object") return null;
  const map = strings as Record<string, unknown>;
  // 31 Dec 2026 — a sentence the safety check kept in English is marked, in the
  // reader's language, so it is never read as part of a complete translation.
  const rejectedList = (output as { rejected?: unknown } | null)?.rejected;
  const rejected = new Set(Array.isArray(rejectedList) ? rejectedList.filter((x): x is string => typeof x === "string") : []);
  return (s) => {
    if (Object.hasOwn(map, s) && typeof map[s] === "string") return map[s] as string;
    if (englishOnlyLabel && rejected.has(s)) return `${s} (${englishOnlyLabel})`;
    return s;
  };
}

export function translateSummary(s: ReportSummary, tr: Translate): ReportSummary {
  return {
    ...s,
    partA: s.partA.map(tr),
    partB: s.partB.map((b) => ({ ...b, text: tr(b.text) })),
    reassuring: s.reassuring.map(tr),
    partC: tr(s.partC),
    cannotDetermine: s.cannotDetermine.map(tr),
  };
}

export function translateGuide(g: AppointmentGuide, tr: Translate): AppointmentGuide {
  return {
    ...g,
    whatToBring: g.whatToBring.map(tr),
    whatToTell: g.whatToTell.map(tr),
    questions: g.questions.map(tr),
    nextChecks: g.nextChecks.map(tr),
  };
}

export interface ReportProseParts {
  params: DisplayParam[];
  analysis: AnalysisOutput | null;
  analysisByName: Record<string, AnalysisParam>;
  fallbackByCanonical: Map<string, string>;
  reportSummary: ReportSummary;
  questionGroups: QuestionGroup[];
  guide: AppointmentGuide;
  glance: Glance;
}

export function panelOf(canonical: string) {
  const pg = getParameterPageByCanonical(canonical);
  return pg ? { key: pg.panel, label: PANEL_BY_KEY[pg.panel].name } : { key: "other", label: "Other results" };
}

/** Shown text first, then the rest of the analysis prose. */
export interface CollectOptions {
  /** 31 Dec 2026 (flag lang_shown_only) — only text the results page shows. */
  shownOnly?: boolean;
  /** The reader's language: range notes that exist natively are not sent. */
  lang?: string;
  /** Filled with the strings that are OUR library text (safe to reuse). */
  library?: Set<string>;
}

export function collectReportStrings(p: ReportProseParts, opts: CollectOptions = {}): string[] {
  const out: Array<string | null | undefined> = [];
  const lib = (...xs: Array<string | null | undefined>) => {
    for (const x of xs) {
      out.push(x);
      if (x) opts.library?.add(x);
    }
  };
  for (const param of p.params) {
    const m = buildCardModel(param, p.analysisByName[param.canonical]);
    lib(plainLabel(param.canonical), m.oneLiner, m.cannotTellYou);
    out.push(m.valueMeaning);
    if (!(opts.lang && nativeRangeContext(opts.lang, param.canonical))) lib(m.rangeContextNote);
    if (!m.oneLiner) lib(p.fallbackByCanonical.get(param.canonical));
    if (m.isTumourMarker) lib(TUMOUR_MARKER_BANNER);
  }
  const s = p.reportSummary;
  out.push(...s.partA, ...s.partB.map((b) => b.text), ...s.reassuring, s.partC, ...s.cannotDetermine);
  for (const g of p.questionGroups) out.push(...g.questions);
  lib(...p.guide.whatToBring);
  out.push(...p.guide.whatToTell, ...p.guide.questions, ...p.guide.nextChecks);
  lib(...p.glance.systems.map((g) => g.name), ...p.glance.foodTips.map((f) => f.nutrient));
  lib(p.glance.retest.systemName);
  const triage = triageParams(p.params, panelOf, (c) => getParameterPageByCanonical(c)?.isTumourMarker === true);
  lib(...triage.withinGroups.map((g) => g.label));
  // The AI's other fields (what-it-measures, lifestyle lists, summary drafts) are
  // not shown on the page; translating them only made readers wait.
  if (!opts.shownOnly) out.push(...analysisProse(p.analysis));
  return uniqueStrings(out);
}

interface ReportRow {
  id: string;
  owner_id: string | null;
  sex?: string | null;
  age_band?: string | null;
}

/** Load the same data the results page shows and list its English sentences. */
export async function loadReportStrings(
  service: SupabaseClient,
  report: ReportRow,
  analysis: AnalysisOutput | null,
  opts: CollectOptions = {},
): Promise<string[]> {
  const base =
    "parameter_id, raw_name, value, canonical_value, unit, ref_low, ref_high, ref_source, ref_text, flag, quality_flags, parameters(display_name, canonical_unit, category)";
  const ext = await service.from("report_parameters").select(`${base}, value_text, value_operator`).eq("report_id", report.id);
  const res = ext.error ? await service.from("report_parameters").select(base).eq("report_id", report.id) : ext;
  if (res.error) throw new Error("parameters lookup failed");
  const rows = (res.data ?? []) as unknown as Array<
    DbReportParameter & { parameters?: { display_name?: string | null; category?: string | null } | null }
  >;

  const view = buildResultsView(rows, analysis);
  const params = view.params;

  const categories = new Map<string, string>();
  for (const r of rows) {
    const name = r.parameters?.display_name || r.raw_name || "";
    if (name && r.parameters?.category) categories.set(name, r.parameters.category);
  }

  const fallbackByCanonical = new Map<string, string>();
  const noPage = [...new Set(params.map((p) => p.canonical).filter((c) => c && !getParameterPageByCanonical(c)))];
  if (noPage.length > 0) {
    const { data } = await service.from("parameter_fallbacks").select("name, description, t2_passed").in("name", noPage);
    for (const r of (data ?? []) as Array<{ name: string; description: string | null; t2_passed: boolean | null }>) {
      if (r.description && r.t2_passed !== false) fallbackByCanonical.set(r.name, r.description);
    }
  }

  const priorReports: PriorReport[] = [];
  if (report.owner_id) {
    const { data: prev } = await service
      .from("reports")
      .select("id")
      .eq("owner_id", report.owner_id)
      .eq("status", "complete")
      .neq("id", report.id)
      .order("created_at", { ascending: false })
      .limit(1);
    if (prev && prev.length) {
      const { data: prevParams } = await service
        .from("report_parameters")
        .select("raw_name, value, canonical_value, unit, parameters(display_name, canonical_unit)")
        .eq("report_id", prev[0].id);
      priorReports.push({
        label: "my last report",
        params: ((prevParams ?? []) as unknown as Array<{
          raw_name: string | null;
          value: number | null;
          canonical_value: number | null;
          unit: string | null;
          parameters?: { display_name?: string | null; canonical_unit?: string | null } | null;
        }>)
          .map((r) => ({
            canonical: r.parameters?.display_name || r.raw_name || "",
            value: r.value ?? r.canonical_value ?? 0,
            unit: r.unit || r.parameters?.canonical_unit || "",
          }))
          .filter((p) => p.canonical),
      });
    }
  }

  const engine = params.map((p) => ({
    canonical: p.canonical, value: p.value, unit: p.unit, flag: p.flag, refLow: p.refLow, refHigh: p.refHigh,
  }));
  const single = generateReportQuestions(engine, { sex: report.sex ?? null, ageBand: report.age_band ?? null });
  const synth: SynthParam[] = params.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.hasRange ? p.refLow : null,
    refHigh: p.hasRange ? p.refHigh : null,
    bodyRole: getParameterPageByCanonical(p.canonical)?.inPlainWords,
  }));

  return collectReportStrings({
    params,
    analysis,
    analysisByName: view.analysisByName,
    fallbackByCanonical,
    reportSummary: buildReportSummary(synth, { partACap: Infinity }),
    questionGroups: [...single, ...generateComparisonQuestions(engine, priorReports)],
    guide: buildAppointmentGuide({
      params: engine.map((p) => ({ canonical: p.canonical, flag: p.flag })),
      questions: single.flatMap((g) => g.questions),
    }),
    glance: buildGlance(
      params.map((p) => ({ canonical: p.canonical, flag: p.flag, hasRange: p.hasRange, isQualitative: p.isQualitative })),
      (c) => categories.get(c),
    ),
  }, opts);
}

/**
 * 31 Dec 2026 — every piece of OUR library text a report can show for the tests
 * users have actually uploaded (or, with scope "all", every dictionary test):
 * test names, one-liners, "what this cannot tell you", range notes, generic
 * fallback descriptions, fixed guide lines, body-system and food-tip names and
 * triage group labels. Used to pre-fill translation memory once per language,
 * so even a first report in a language only waits for its own text. Never
 * contains report-specific text: the fake rows carry no real values.
 */
export async function loadLibraryStrings(
  service: SupabaseClient,
  lang: string,
  scope: "seen" | "all" = "seen",
): Promise<string[]> {
  const { data: dict, error } = await service.from("parameters").select("display_name, category");
  if (error) throw new Error("dictionary lookup failed");
  let names = [...new Set(((dict ?? []) as Array<{ display_name: string | null }>).map((d) => d.display_name).filter((n): n is string => !!n))];
  if (scope === "seen") {
    const { data: seen } = await service.from("report_parameters").select("parameters(display_name)").not("parameter_id", "is", null).limit(20000);
    const seenNames = new Set(
      ((seen ?? []) as unknown as Array<{ parameters?: { display_name?: string | null } | null }>)
        .map((r) => r.parameters?.display_name)
        .filter((n): n is string => !!n),
    );
    names = names.filter((n) => seenNames.has(n));
  }
  const categories = new Map<string, string>();
  for (const d of (dict ?? []) as Array<{ display_name: string | null; category: string | null }>) {
    if (d.display_name && d.category) categories.set(d.display_name, d.category);
  }
  const fallbackByCanonical = new Map<string, string>();
  const noPage = names.filter((c) => !getParameterPageByCanonical(c));
  for (let i = 0; i < noPage.length; i += 200) {
    const { data } = await service.from("parameter_fallbacks").select("name, description, t2_passed").in("name", noPage.slice(i, i + 200));
    for (const r of (data ?? []) as Array<{ name: string; description: string | null; t2_passed: boolean | null }>) {
      if (r.description && r.t2_passed !== false) fallbackByCanonical.set(r.name, r.description);
    }
  }
  const library = new Set<string>();
  // Two passes (all in range, all above range) so every group label, body-system
  // name and food tip a real report could show is included.
  for (const flag of ["normal", "high"] as const) {
    const rows = names.map(
      (n) =>
        ({
          parameter_id: "library",
          raw_name: n,
          value: 1,
          canonical_value: 1,
          unit: null,
          ref_low: 0,
          ref_high: 2,
          ref_source: "printed_range",
          flag,
          parameters: { display_name: n, category: categories.get(n) ?? null },
        }) as unknown as DbReportParameter,
    );
    const params = buildResultsView(rows, null).params;
    collectReportStrings(
      {
        params,
        analysis: null,
        analysisByName: {},
        fallbackByCanonical,
        reportSummary: { partA: [], partB: [], reassuring: [], partC: "", cannotDetermine: [] } as unknown as ReportSummary,
        questionGroups: [],
        guide: buildAppointmentGuide({ params: [], questions: [] }),
        glance: buildGlance(
          params.map((p) => ({ canonical: p.canonical, flag: p.flag, hasRange: p.hasRange, isQualitative: p.isQualitative })),
          (c) => categories.get(c),
        ),
      },
      { shownOnly: true, lang, library },
    );
  }
  return [...library];
}
