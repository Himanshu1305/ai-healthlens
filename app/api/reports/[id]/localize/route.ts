/**
 * POST /api/reports/[id]/localize { lang } — write this report's explanation in
 * the reader's language, once per (analysis, language).
 *
 * Access is exactly the results page's: anonymous reports are open by id, owned
 * reports (including family members') only to the owner. All writes use the
 * service role. Answers: ready (200), pending (202), failed / unavailable (200,
 * the reader keeps English), limit (409), rate_limited (429). If migration 0036
 * is not applied yet, the answer is "unavailable".
 */
import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { checkUploadRateLimit, guestIpHash, rateLimitedBody } from "@/lib/upload/rate-limit";
import { isLocalizeLang, localizeStrings, LOCALIZE_MODEL } from "@/lib/ai/localize-analysis";
import { estimateCost } from "@/lib/ai";
import { loadReportStrings } from "@/lib/results/report-prose";
import { flagOn } from "@/lib/flags";
import { memoryLookup, memoryStore } from "@/lib/ai/translation-memory";
import type { AnalysisOutput } from "@/lib/types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROWS = "analysis_localizations";
const JOBS = "analysis_localization_jobs";
/** Longest a generation can run (2 attempts × 2 calls × 45 s) plus slack. */
const STALE_MS = 240_000;
/** After a failure, wait before paying for another attempt. */
const FAILED_HOLD_MS = 5 * 60_000;
const MAX_LANGUAGES = 3;

const answer = (status: string, http = 200) => NextResponse.json({ status }, { status: http });

/** Take the in-flight slot for (analysis, language). */
async function claim(service: SupabaseClient, analysisId: string, lang: string): Promise<"claimed" | "pending" | "failed" | "unavailable"> {
  const now = new Date().toISOString();
  const { error } = await service.from(JOBS).insert({ analysis_id: analysisId, language: lang, started_at: now });
  if (!error) return "claimed";
  if (error.code !== "23505") return "unavailable";
  const { data: job } = await service
    .from(JOBS)
    .select("started_at, failed_at")
    .eq("analysis_id", analysisId)
    .eq("language", lang)
    .maybeSingle();
  if (!job) return "pending"; // just released — the next poll sorts it out
  if (job.failed_at) {
    if (Date.now() - Date.parse(job.failed_at) < FAILED_HOLD_MS) return "failed";
  } else if (Date.now() - Date.parse(job.started_at) < STALE_MS) {
    return "pending";
  }
  // Take over an old job; matching started_at lets only one caller win.
  const { data: taken } = await service
    .from(JOBS)
    .update({ started_at: now, failed_at: null })
    .eq("analysis_id", analysisId)
    .eq("language", lang)
    .eq("started_at", job.started_at)
    .select("language");
  return taken && taken.length > 0 ? "claimed" : "pending";
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = (await request.json().catch(() => null)) as { lang?: unknown } | null;
  const lang = body?.lang;
  if (!isLocalizeLang(lang)) return NextResponse.json({ error: "bad_language" }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const service = createServiceClient();
  const { data: report, error } = await service
    .from("reports")
    .select("id, owner_id, status, age_band, sex")
    .eq("id", id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (report.owner_id && (!user || user.id !== report.owner_id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (report.status !== "complete") return NextResponse.json({ error: "not_ready" }, { status: 409 });

  const { data: analysisRow } = await service
    .from("analyses")
    .select("id, output")
    .eq("report_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!analysisRow?.id || !analysisRow.output || typeof analysisRow.output !== "object") return answer("unavailable");
  const analysisId = analysisRow.id as string;

  const cached = () =>
    service.from(ROWS).select("id").eq("analysis_id", analysisId).eq("language", lang).maybeSingle();
  const first = await cached();
  if (first.error) return answer("unavailable"); // e.g. table not created yet
  if (first.data) return answer("ready");

  const slot = await claim(service, analysisId, lang);
  if (slot === "pending") return answer("pending", 202);
  if (slot !== "claimed") return answer(slot);

  const release = () => service.from(JOBS).delete().eq("analysis_id", analysisId).eq("language", lang);
  const markFailed = () =>
    service.from(JOBS).update({ failed_at: new Date().toISOString() }).eq("analysis_id", analysisId).eq("language", lang);

  try {
    // Someone may have finished between the first look and the claim.
    if ((await cached()).data) {
      await release();
      return answer("ready");
    }

    // At most 3 languages per report (finished ones plus ones being written).
    const [done, running] = await Promise.all([
      service.from(ROWS).select("language").eq("analysis_id", analysisId),
      service.from(JOBS).select("language, started_at, failed_at").eq("analysis_id", analysisId),
    ]);
    const others = new Set<string>((done.data ?? []).map((r) => r.language as string));
    for (const j of running.data ?? []) {
      if (!j.failed_at && Date.now() - Date.parse(j.started_at) < STALE_MS) others.add(j.language as string);
    }
    others.delete(lang);
    if (others.size >= MAX_LANGUAGES) {
      await release();
      return answer("limit", 409);
    }

    // The upload limiter, in its own bucket so it never eats upload slots.
    const salt = process.env.RATE_LIMIT_IP_SALT ?? process.env.INTERNAL_API_SECRET;
    const subject = user?.id ?? (await guestIpHash(request.headers, salt));
    const rl = await checkUploadRateLimit(service, { userId: null, ipHash: `localize:${subject}` });
    if (!rl.allowed) {
      await release();
      return NextResponse.json({ status: "rate_limited", ...rateLimitedBody(rl.retryAfterSeconds) }, { status: 429 });
    }

    // 31 Dec 2026 — speed release B (each behind a switch in feature_flags):
    // only text the page shows; our library text from translation memory.
    const shownOnly = await flagOn(service, "lang_shown_only", true);
    const useMemory = await flagOn(service, "lang_memory", true);
    const library = new Set<string>();
    const allStrings = await loadReportStrings(service, report, analysisRow.output as AnalysisOutput, {
      shownOnly,
      lang,
      library,
    });
    const remembered = useMemory ? await memoryLookup(service, lang, allStrings.filter((s) => library.has(s))) : new Map<string, string>();
    const strings = allStrings.filter((s) => !remembered.has(s));
    const fresh = strings.length > 0 ? await localizeStrings(strings, lang) : null;
    const result =
      strings.length === 0
        ? { strings: {}, fallbackFields: 0, tokensIn: 0, tokensOut: 0, durationMs: 0, batches: [], rejected: [] as string[] }
        : fresh;
    if (result) {
      if (useMemory) {
        const newLibrary = Object.entries(result.strings).filter(([en]) => library.has(en));
        await memoryStore(service, lang, newLibrary as Array<[string, string]>, LOCALIZE_MODEL);
      }
      for (const [en, native] of remembered) result.strings[en] = native;
    }
    if (!result) {
      await markFailed();
      return answer("failed");
    }
    const base = {
      analysis_id: analysisId,
      language: lang,
      output: { strings: result.strings, rejected: result.rejected ?? [] },
      model: LOCALIZE_MODEL,
      fallback_fields: result.fallbackFields,
    };
    // 31 Dec 2026 — cost and timing (migration 0039). Before the migration the
    // columns are missing: save without them rather than lose the language.
    const withMetrics = {
      ...base,
      tokens_in: result.tokensIn,
      tokens_out: result.tokensOut,
      cost_usd: estimateCost("gemini-flash", result.tokensIn, result.tokensOut),
      duration_ms: result.durationMs ?? null,
      batches: result.batches ?? null,
      model_version: result.modelVersion ?? null,
    };
    let saved = await service.from(ROWS).upsert(withMetrics, { onConflict: "analysis_id,language", ignoreDuplicates: true });
    if (saved.error && /column|schema cache/i.test(saved.error.message ?? "")) {
      saved = await service.from(ROWS).upsert(base, { onConflict: "analysis_id,language", ignoreDuplicates: true });
    }
    if (saved.error) {
      await markFailed();
      return answer("failed");
    }
    await release();
    console.info(
      `[localize] ${lang} done: remembered=${remembered.size} sent=${strings.length} ms=${result.durationMs} batches=${result.batches?.length} tokensIn=${result.tokensIn} tokensOut=${result.tokensOut} fallbackFields=${result.fallbackFields} model=${result.modelVersion}`,
    );
    return answer("ready");
  } catch (e) {
    console.error(`[localize] ${lang} error: ${(e as Error)?.message?.slice(0, 120)}`);
    await markFailed();
    return answer("failed");
  }
}
