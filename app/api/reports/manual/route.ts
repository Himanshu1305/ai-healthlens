import { reportCountSince } from "@/lib/entitlements";
/**
 * POST /api/reports/manual — create a report from hand-entered values.
 *
 * Same guards, in the same order, as the upload route (app/api/reports): body
 * size, validation, optional session, rate limit, third-party attestation, plan
 * / guest limit. Then the pipeline's own canonicalise → dedupe → analyse → store
 * steps. No file, no AI extraction, no AI name matching: flags are computed in
 * code from the typed range (or a unit-checked dictionary range).
 *
 * The row is inserted as 'extracting', never 'queued', so the upload webhook
 * (0011) does not send it to the Edge Function.
 */
import { checkDailyBudget, BUSY_BODY } from "@/lib/ai/budget";
import { parseGuestConsent, uploadConsentOk } from "@/lib/consent/upload-gate";
import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { evaluateUploadGate, GUEST_UPLOAD_COOKIE, parseGuestCount } from "@/lib/upload/gate";
import {
  decideAttestation,
  validateAttestation,
  recordThirdPartyConsent,
} from "@/lib/consent/third-party";
import { checkUploadRateLimit, guestIpHash, rateLimitedBody } from "@/lib/upload/rate-limit";
import { canonicalizeRows } from "@/lib/pipeline/canonicalize";
import { dedupeMatches } from "@/lib/pipeline/dedupe";
import { storeResults } from "@/lib/pipeline/store";
import { sendCompletionEmails } from "@/lib/pipeline/notify";
import { analyzeReport, type AnalysisResult } from "@/lib/ai/index";
import { runAfterResponse } from "@/lib/run-after-response";
import { manualReportSchema } from "@/lib/manual/schema";
import { MANUAL_MAX_BODY_BYTES } from "@/lib/manual/number";
import { applyManualRangeRules, manualCandidates } from "@/lib/manual/matches";
import type { AnalysisOutput, ParameterMatch } from "@/lib/types";

const ANALYSIS_TIMEOUT_MS = 25_000;

const invalid = (detail?: string) =>
  NextResponse.json({ error: "invalid", ...(detail ? { detail } : {}) }, { status: 400 });

/** Read the body, giving up as soon as it passes the cap (null = too big). */
async function readCapped(request: NextRequest): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MANUAL_MAX_BODY_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MANUAL_MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/** The explanatory prose is optional here: a failure never blocks the results. */
async function explain(
  matches: ParameterMatch[],
  member: { year_of_birth?: number | null; sex?: string | null } | null,
): Promise<AnalysisResult | null> {
  // Only rows whose unit is known, each labelled with the unit of ITS value.
  const forModel = matches
    .filter((m) => m.canonicalName && (m.unit || m.refSource !== "none"))
    .map((m) => ({
      ...m,
      canonicalUnit:
        m.refSource === "printed_range" || m.refSource === "none" ? m.unit || null : m.canonicalUnit,
    }));
  if (forModel.length === 0) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      analyzeReport(
        forModel,
        {
          reportType: "blood",
          yearOfBirth: member?.year_of_birth ?? undefined,
          sex: member?.sex ?? undefined,
        },
        1,
        "IN",
      ),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), ANALYSIS_TIMEOUT_MS);
      }),
    ]);
  } catch (err) {
    console.warn(`[api/reports/manual] analysis skipped: ${(err as Error)?.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function emptyAnalysis(matches: ParameterMatch[]): AnalysisOutput {
  return {
    summary: "",
    urgentCare: matches.some((m) => m.flag === "critical_low" || m.flag === "critical_high"),
    parameters: [],
    overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
    doctorDiscussionPoints: [],
    language: "en",
  };
}

async function discard(service: SupabaseClient, reportId: string): Promise<void> {
  try {
    await service.from("usage_events").delete().eq("report_id", reportId);
    await service.from("reports").delete().eq("id", reportId);
  } catch (err) {
    console.error(`[api/reports/manual] cleanup failed: ${(err as Error)?.message}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    // JSON only: a cross-site form post cannot send this content type.
    if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
      return invalid("content_type");
    }
    const text = await readCapped(request);
    if (text === null) return invalid("too_large");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return invalid("json");
    }
    const parsed = manualReportSchema.safeParse(json);
    if (!parsed.success) return invalid("schema");
    const input = parsed.data;

    // Session is optional — anonymous entry is allowed, as for uploads.
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    // Jan 2027 — consent is enforced on the SERVER, not only by the /upload page
    // (lib/consent/upload-gate.ts): an account needs its recorded consent; a guest
    // needs the explicit consent tick from the form.
    if (!(await uploadConsentOk(supabase, user?.id ?? null, parseGuestConsent(input.guestConsent)))) {
      return NextResponse.json({ error: "consent_required" }, { status: 403 });
    }
    const ownerId = user?.id ?? null;
    const service = createServiceClient();

    // Same limiter (and same budget) as uploads.

    // Daily AI spending cap (lib/ai/budget.ts) — checked before the rate-limit
    // slot is taken, so a paused day never burns a user's attempt.
    const budget = await checkDailyBudget(service);
    if (budget.over) {
      console.warn(`[budget] daily cap reached spent=${budget.spentUsd?.toFixed(2)} cap=${budget.budgetUsd}`);
      return NextResponse.json(BUSY_BODY, { status: 503 });
    }
    const ipSalt = process.env.RATE_LIMIT_IP_SALT ?? process.env.INTERNAL_API_SECRET;
    const rl = await checkUploadRateLimit(service, {
      userId: ownerId,
      ipHash: ownerId ? null : await guestIpHash(request.headers, ipSalt),
    });
    if (!rl.allowed) {
      return NextResponse.json(rateLimitedBody(rl.retryAfterSeconds), {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, rl.retryAfterSeconds)) },
      });
    }

    // Third-party entry for a family member (guests have no family).
    const memberId = ownerId ? (input.memberId ?? null) : null;
    let member: { year_of_birth?: number | null; sex?: string | null } | null = null;
    if (memberId) {
      const { data } = await service
        .from("family_members")
        .select("id, is_minor, year_of_birth, sex")
        .eq("id", memberId)
        .eq("owner_id", ownerId!)
        .maybeSingle();
      if (!data) return NextResponse.json({ error: "member_not_found" }, { status: 400 });
      member = data;
      const req = decideAttestation({ isForSelf: false, memberIsMinor: !!data.is_minor });
      const ok = validateAttestation(
        {
          permissionGranted: input.permissionGranted === true,
          minorGuardianConfirmed: input.minorGuardian === true,
          signature: input.signature ?? "",
        },
        req,
      );
      if (!ok) return NextResponse.json({ error: "attestation_required" }, { status: 400 });
    }

    // Same report limit as uploads.
    let guestCount = 0;
    if (ownerId) {
      const { data: profile } = await service
        .from("profiles")
        .select("plan")
        .eq("id", ownerId)
        .single();
      const { count } = await service
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", ownerId)
        .neq("status", "failed")
        .gte("created_at", reportCountSince(profile?.plan ?? "free") ?? "1970-01-01T00:00:00Z");
      const gate = evaluateUploadGate(profile?.plan ?? "free", count ?? 0, { signedIn: true });
      if (!gate.allowed) return NextResponse.json(gate.body, { status: 402 });
    } else {
      guestCount = parseGuestCount(request.cookies.get(GUEST_UPLOAD_COOKIE)?.value);
      const gate = evaluateUploadGate("free", guestCount);
      if (!gate.allowed) return NextResponse.json(gate.body, { status: 402 });
    }

    // Insert first: before migration 0034 the database refuses 'manual', and we
    // stop here with a clear answer — nothing written, no model call.
    const reportId = crypto.randomUUID();
    const { error: insErr } = await service.from("reports").insert({
      id: reportId,
      owner_id: ownerId,
      member_id: memberId,
      report_type: "blood",
      status: "extracting",
      input_kind: "manual",
    });
    if (insErr) {
      console.error("[api/reports/manual] insert error:", insErr.message);
      if (insErr.code === "23514" && insErr.message.includes("input_kind")) {
        return NextResponse.json({ error: "manual_unavailable" }, { status: 503 });
      }
      return NextResponse.json({ error: "Could not create report" }, { status: 500 });
    }

    let matches: ParameterMatch[];
    try {
      const canonical = await canonicalizeRows(manualCandidates(input.rows), service, "IN");
      matches = dedupeMatches(applyManualRangeRules(canonical));
      const analysis = await explain(matches, member);
      await storeResults(service, {
        reportId,
        ownerId,
        matches,
        analysisOutput: analysis?.output ?? emptyAnalysis(matches),
        modelUsed: analysis?.meta.model_used ?? "none",
        tokensIn: analysis?.meta.tokens_in ?? 0,
        tokensOut: analysis?.meta.tokens_out ?? 0,
        costUsd: analysis?.meta.cost_usd ?? 0,
        promptVersion: analysis?.promptVersion ?? "manual-no-analysis",
        geminiKeyUsed: analysis?.meta.gemini_key_used,
      });
      const panels = [...new Set(matches.map((m) => (m.category ?? "").trim()).filter(Boolean))];
      const { error: doneErr } = await service
        .from("reports")
        .update({ status: "complete", panel_summary: panels })
        .eq("id", reportId);
      if (doneErr) throw new Error(`complete_failed:${doneErr.message}`);
    } catch (err) {
      console.error(`[api/reports/manual] processing failed report=${reportId}: ${(err as Error)?.message}`);
      await discard(service, reportId);
      return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }

    if (memberId && ownerId) {
      try {
        await recordThirdPartyConsent(service, {
          userId: ownerId,
          memberId,
          purpose: "third_party_upload",
          signature: input.signature ?? "",
        });
      } catch (e) {
        console.error("[api/reports/manual] consent record failed:", (e as Error)?.message);
      }
    }
    if (ownerId) {
      await runAfterResponse(sendCompletionEmails(service, { id: reportId, owner_id: ownerId }, matches));
    }

    const created = NextResponse.json({ reportId }, { status: 201 });
    if (!ownerId) {
      created.cookies.set(GUEST_UPLOAD_COOKIE, String(guestCount + 1), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return created;
  } catch (err) {
    console.error("[api/reports/manual] error:", (err as Error)?.message);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
