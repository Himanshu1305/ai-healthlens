import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  validateUpload,
  buildStoragePath,
  MAX_FILE_BYTES,
} from "@/lib/upload/validation";
import {
  evaluateUploadGate,
  GUEST_UPLOAD_COOKIE,
  parseGuestCount,
} from "@/lib/upload/gate";

/** POST — create a report + upload the file to the intake bucket. */
export async function POST(request: NextRequest) {
  try {
    // Reject oversize bodies before parsing (a valid 15MB file + multipart
    // overhead stays well under this slack threshold).
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_FILE_BYTES + 512 * 1024) {
      return NextResponse.json({ error: "File too large" }, { status: 413 });
    }

    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const v = validateUpload({ type: file.type, size: file.size });
    if (!v.ok) {
      const status = v.reason === "size" ? 413 : v.reason === "type" ? 415 : 400;
      return NextResponse.json(
        { error: `Invalid file: ${v.reason}` },
        { status },
      );
    }

    // Session is optional — anonymous (session-only) uploads are allowed.
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const ownerId = user?.id ?? null;

    // Privileged, server-side writes (anon reports have owner_id null, which RLS
    // would otherwise reject).
    const service = createServiceClient();

    // --- Report-limit gate (Session B, Phase 2). ----------------------------
    // The free tier stores 2 reports EVER; "report 3 and beyond" is what Pro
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
        .neq("status", "failed");
      const gate = evaluateUploadGate(plan, count ?? 0);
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
    const path = buildStoragePath(ownerId, reportId, file.name);
    const { error: upErr } = await service.storage
      .from("intake")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (upErr) {
      console.error("[api/reports] upload error:", upErr.message);
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }

    // Insert the report LAST, with status='queued'. The AFTER INSERT webhook
    // fires the Edge Function, which downloads the already-present file and runs
    // the full pipeline. No self-call, no Cloudflare Queue.
    const { data: report, error: insErr } = await service
      .from("reports")
      .insert({ id: reportId, owner_id: ownerId, report_type: "blood", status: "queued" })
      .select("id")
      .single();

    if (insErr || !report) {
      console.error("[api/reports] insert error:", insErr?.message);
      // Clean up the orphaned upload (the bucket TTL is the backstop).
      await service.storage.from("intake").remove([path]).catch(() => {});
      return NextResponse.json(
        { error: "Could not create report" },
        { status: 500 },
      );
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
