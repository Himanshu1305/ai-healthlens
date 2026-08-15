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
    const { data: report, error: insErr } = await service
      .from("reports")
      .insert({ owner_id: ownerId, report_type: "blood", status: "queued" })
      .select("id")
      .single();

    if (insErr || !report) {
      console.error("[api/reports] insert error:", insErr?.message);
      return NextResponse.json(
        { error: "Could not create report" },
        { status: 500 },
      );
    }

    const path = buildStoragePath(ownerId, report.id, file.name);
    const { error: upErr } = await service.storage
      .from("intake")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (upErr) {
      console.error("[api/reports] upload error:", upErr.message);
      await service.from("reports").update({ status: "failed", failure_stage: "upload" }).eq("id", report.id);
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }

    // Kick off the pipeline via an internal self-call (fire-and-forget). This
    // makes the pipeline run without a provisioned Cloudflare Queue in dev.
    // TODO: replace self-call with a Queue message when Cloudflare Queue is
    // provisioned (see wrangler.toml commented placeholder).
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const internalSecret = process.env.INTERNAL_API_SECRET;
    if (internalSecret) {
      void fetch(`${appUrl}/api/reports/process`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-secret": internalSecret,
        },
        body: JSON.stringify({ reportId: report.id }),
      }).catch((err) =>
        console.error("[api/reports] process trigger failed:", (err as Error)?.message),
      );
    } else {
      console.error("[api/reports] INTERNAL_API_SECRET missing — pipeline not triggered");
    }

    return NextResponse.json({ reportId: report.id }, { status: 201 });
  } catch (err) {
    console.error("[api/reports] error:", (err as Error)?.message);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
