import { reportCountSince } from "@/lib/entitlements";
import { checkDailyBudget, BUSY_BODY } from "@/lib/ai/budget";
import { parseGuestConsent, uploadConsentOk } from "@/lib/consent/upload-gate";
import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  validateUploadSet,
  buildStoragePath,
  buildPageStoragePath,
  MAX_TOTAL_UPLOAD_BYTES,
} from "@/lib/upload/validation";
import {
  evaluateUploadGate,
  GUEST_UPLOAD_COOKIE,
  parseGuestCount,
} from "@/lib/upload/gate";
import {
  decideAttestation,
  validateAttestation,
  recordThirdPartyConsent,
} from "@/lib/consent/third-party";
import {
  checkUploadRateLimit,
  guestIpHash,
  rateLimitedBody,
} from "@/lib/upload/rate-limit";

/** POST — create a report + upload the file to the intake bucket. */
export async function POST(request: NextRequest) {
  try {
    // Reject oversize bodies before parsing. A multi-image report can carry up to
    // MAX_TOTAL_UPLOAD_BYTES across its pages; PDFs stay under MAX_FILE_BYTES. Use
    // the larger ceiling plus multipart slack.
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_TOTAL_UPLOAD_BYTES + 1024 * 1024) {
      return NextResponse.json({ error: "File too large" }, { status: 413 });
    }

    const form = await request.formData();
    // A multi-image report sends several `file` parts (one per captured page), in
    // order; a PDF or single photo sends exactly one. getAll preserves order.
    const files = form.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);

    if (files.length === 0) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const v = validateUploadSet(files.map((f) => ({ type: f.type, size: f.size, name: f.name })));
    if (!v.ok) {
      const status =
        v.reason === "size" || v.reason === "total_size"
          ? 413
          : v.reason === "type" || v.reason === "heic"
            ? 415
            : v.reason === "too_many"
              ? 422
              : 400;
      return NextResponse.json({ error: `Invalid upload: ${v.reason}` }, { status });
    }

    // Session is optional — anonymous (session-only) uploads are allowed.
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    // Jan 2027 — consent is enforced on the SERVER, not only by the /upload page
    // (lib/consent/upload-gate.ts): an account needs its recorded consent; a guest
    // needs the explicit consent tick from the form.
    if (!(await uploadConsentOk(supabase, user?.id ?? null, parseGuestConsent(form.get("guestConsent"))))) {
      return NextResponse.json({ error: "consent_required" }, { status: 403 });
    }
    const ownerId = user?.id ?? null;

    // Privileged, server-side writes (anon reports have owner_id null, which RLS
    // would otherwise reject).
    const service = createServiceClient();

    // --- Application-level upload rate limit (ratelimit session). ------------
    // The SECOND layer behind the Cloudflare per-IP rule: Cloudflare stops an
    // unauthenticated IP flood, but not a logged-in session (one IP, or rotating
    // IPs with a valid token) scripting uploads. Every upload costs Gemini
    // tokens, so we cap uploads at 3 per 60s per SUBJECT (per user, or per guest
    // IP), independent of IP. This runs BEFORE the member/attestation and plan
    // checks so scripted load is shed as early as possible — and BEFORE any
    // report row is created, so a blocked request never reaches the pipeline
    // (no Gemini call, nothing metered). It is DISTINCT from the free-tier 402:
    // a rate-limited request is a structured 429, a different failure entirely.
    // The count-then-insert is made atomic in the DB (advisory-locked function),
    // so a double-click / retry race cannot let a 4th request slip through.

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

    // --- Third-party upload (Phase 5). If the report is for a family member,
    // verify the member belongs to this user and that the authorisation
    // attestation is complete BEFORE we upload anything. Guests have no family,
    // so a memberId from an anon request is ignored (treated as self).
    const memberIdRaw = form.get("memberId");
    const memberId: string | null =
      ownerId && typeof memberIdRaw === "string" && memberIdRaw ? memberIdRaw : null;
    if (memberId) {
      const { data: member } = await service
        .from("family_members")
        .select("id, is_minor")
        .eq("id", memberId)
        .eq("owner_id", ownerId!)
        .maybeSingle();
      if (!member) {
        return NextResponse.json({ error: "member_not_found" }, { status: 400 });
      }
      const req = decideAttestation({
        isForSelf: false,
        memberIsMinor: !!member.is_minor,
      });
      const ok = validateAttestation(
        {
          permissionGranted: form.get("permissionGranted") === "true",
          minorGuardianConfirmed: form.get("minorGuardian") === "true",
          signature: typeof form.get("signature") === "string" ? String(form.get("signature")) : "",
        },
        req,
      );
      if (!ok) {
        return NextResponse.json(
          { error: "attestation_required" },
          { status: 400 },
        );
      }
    }

    // --- Report-limit gate (Session B, Phase 2). ----------------------------
    // The free tier allows 1 report per calendar month (Jan 2027); more is what Pro
    // unlocks. We check BEFORE writing anything and return a structured 402 on a
    // block — never a 500, never a silent failure. Failed reports do not count
    // (the user got no value from them).
    let guestCount = 0;
    if (ownerId) {
      // Authenticated: gate on the account's plan + its own report count.
      const { data: profile } = await service
        .from("profiles")
        .select("plan")
        .eq("id", ownerId)
        .single();
      const plan = profile?.plan ?? "free";
      const { count } = await service
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", ownerId)
        .neq("status", "failed")
        .gte("created_at", reportCountSince(plan) ?? "1970-01-01T00:00:00Z");
      const gate = evaluateUploadGate(plan, count ?? 0, { signedIn: true });
      if (!gate.allowed) {
        return NextResponse.json(gate.body, { status: 402 });
      }
    } else {
      // Anonymous/guest: signed-out visitors have no durable account, so the
      // limit is metered per-browser via a cookie. This is a "try it" gate, not
      // a security boundary — real enforcement is per-account. A guest is
      // treated as `free`, so they may try up to the free limit before an
      // account is required; their owner_id-null reports are never deleted and
      // can be claimed when they sign up.
      guestCount = parseGuestCount(request.cookies.get(GUEST_UPLOAD_COOKIE)?.value);
      const gate = evaluateUploadGate("free", guestCount);
      if (!gate.allowed) {
        return NextResponse.json(gate.body, { status: 402 });
      }
    }

    // Day 9: the pipeline auto-runs via a DB webhook that fires on the report's
    // INSERT (0011_process_report_webhook.sql). We therefore UPLOAD THE FILE
    // FIRST, then insert the report row — otherwise the Edge Function could try
    // to download the PDF before it exists. We pre-generate the report id so the
    // storage path is known before the row is created.
    const reportId = crypto.randomUUID();
    // Upload every page, IN ORDER, under a zero-padded `page-NN__` key so the Edge
    // Function reads them back in capture order. A single file (PDF or one photo)
    // is just page 1 — the single-image and PDF paths are unchanged downstream.
    const uploadedPaths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const path =
        files.length > 1
          ? buildPageStoragePath(ownerId, reportId, i, f.name)
          : buildStoragePath(ownerId, reportId, f.name);
      const { error: upErr } = await service.storage
        .from("intake")
        .upload(path, f, { contentType: f.type, upsert: false });
      if (upErr) {
        console.error("[api/reports] upload error:", upErr.message);
        // Clean up any pages already written for this failed multi-page upload.
        if (uploadedPaths.length) {
          await service.storage.from("intake").remove(uploadedPaths).catch(() => {});
        }
        return NextResponse.json({ error: "Upload failed" }, { status: 500 });
      }
      uploadedPaths.push(path);
    }

    // Insert the report LAST, with status='queued'. The AFTER INSERT webhook
    // fires the Edge Function, which downloads the already-present file and runs
    // the full pipeline. No self-call, no Cloudflare Queue.
    const { data: report, error: insErr } = await service
      .from("reports")
      .insert({
        id: reportId,
        owner_id: ownerId,
        member_id: memberId,
        report_type: "blood",
        status: "queued",
      })
      .select("id")
      .single();

    if (insErr || !report) {
      console.error("[api/reports] insert error:", insErr?.message);
      // Clean up the orphaned upload(s) (the bucket TTL is the backstop).
      await service.storage.from("intake").remove(uploadedPaths).catch(() => {});
      return NextResponse.json(
        { error: "Could not create report" },
        { status: 500 },
      );
    }

    // Record the third-party authorisation consent now the report exists (per
    // member, idempotent, with the typed signature + one audit entry). A failure
    // here must not lose the already-created report.
    if (memberId && ownerId) {
      try {
        await recordThirdPartyConsent(service, {
          userId: ownerId,
          memberId,
          purpose: "third_party_upload",
          signature: String(form.get("signature") ?? ""),
        });
      } catch (e) {
        console.error("[api/reports] consent record failed:", (e as Error)?.message);
      }
    }

    const created = NextResponse.json({ reportId: report.id }, { status: 201 });
    if (!ownerId) {
      // Increment the per-browser guest counter so a signed-out visitor is
      // metered against the free limit across uploads.
      created.cookies.set(GUEST_UPLOAD_COOKIE, String(guestCount + 1), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return created;
  } catch (err) {
    console.error("[api/reports] error:", (err as Error)?.message);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
