/**
 * POST /api/admin/prefill-translations — 31 Dec 2026. Admin only.
 * Body: { lang, scope?: "seen" | "all", limit?: number }
 * Translates up to `limit` library strings that translation memory does not
 * hold yet (same write + back-check as every report) and stores the ones that
 * pass. Call repeatedly until `remaining` is 0. Reports nothing but counts.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/current";
import { canAccessAdmin } from "@/lib/admin/access";
import { isLocalizeLang, localizeStrings, LOCALIZE_MODEL } from "@/lib/ai/localize-analysis";
import { memoryLookup, memoryStore } from "@/lib/ai/translation-memory";
import { loadLibraryStrings } from "@/lib/results/report-prose";
import { estimateCost } from "@/lib/ai";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !canAccessAdmin(await getUserPlan(supabase, user.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const body = (await request.json().catch(() => null)) as { lang?: unknown; scope?: unknown; limit?: unknown; skip?: unknown } | null;
  const lang = body?.lang;
  if (!isLocalizeLang(lang)) return NextResponse.json({ error: "bad_language" }, { status: 400 });
  const scope = body?.scope === "all" ? "all" : "seen";
  const limit = Math.min(Math.max(Number(body?.limit) || 120, 10), 200);

  const service = createServiceClient();
  const library = await loadLibraryStrings(service, lang, scope);
  const known = await memoryLookup(service, lang, library);
  const missing = library.filter((s) => !known.has(s));
  // `skip`: strings earlier calls could not pass through the checks.
  const skip = Math.max(Number(body?.skip) || 0, 0);
  const batch = missing.slice(skip, skip + limit);
  if (batch.length === 0) {
    return NextResponse.json({ lang, total: library.length, done: known.size, remaining: 0, stored: 0, nextSkip: skip, costUsd: 0 });
  }
  const result = await localizeStrings(batch, lang);
  if (!result) {
    return NextResponse.json({ lang, total: library.length, done: known.size, remaining: missing.length, stored: 0, error: "localize_failed" }, { status: 502 });
  }
  const pairs = Object.entries(result.strings) as Array<[string, string]>;
  await memoryStore(service, lang, pairs, LOCALIZE_MODEL);
  return NextResponse.json({
    lang,
    total: library.length,
    done: known.size + pairs.length,
    // Strings the checks rejected stay missing (passed back as nextSkip): a
    // report that needs one simply translates it itself, as today.
    remaining: Math.max(missing.length - skip - batch.length, 0),
    stored: pairs.length,
    rejected: batch.length - pairs.length,
    nextSkip: skip + (batch.length - pairs.length),
    ms: result.durationMs,
    costUsd: estimateCost("gemini-flash", result.tokensIn, result.tokensOut),
  });
}
