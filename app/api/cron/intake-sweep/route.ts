/**
 * POST /api/cron/intake-sweep — hourly (pg_cron, migration 0044). Deletes any
 * uploaded report file older than 2 hours from the private `intake` bucket.
 * Internal secret only. Returns counts, never file names.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { removePaths } from "@/lib/storage/intake-files";

export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-internal-secret");
  if (!secret || !process.env.INTERNAL_API_SECRET || secret !== process.env.INTERNAL_API_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const service = createServiceClient();
  const { data, error } = await service.rpc("intake_stale_paths", { max_age_minutes: 120 });
  if (error) return NextResponse.json({ error: "query_failed" }, { status: 500 });
  const paths = ((data ?? []) as Array<{ name: string }>).map((r) => r.name).filter(Boolean);
  const removed = await removePaths(service, paths);
  return NextResponse.json({ found: paths.length, removed });
}
