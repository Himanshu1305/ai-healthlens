import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  validateUpload,
  buildStoragePath,
  MAX_FILE_BYTES,
} from "@/lib/upload/validation";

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

    return NextResponse.json({ reportId: report.id }, { status: 201 });
  } catch (err) {
    console.error("[api/reports] error:", (err as Error)?.message);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
