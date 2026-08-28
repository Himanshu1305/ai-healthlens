/**
 * scripts/create-buckets.ts — create the private `intake` Storage bucket +
 * client-side RLS policies (defense in depth; the API uploads server-side via
 * the service role). Idempotent.
 *
 *   tsx scripts/create-buckets.ts
 */
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { loadDevVars, requireEnv } from "./_env";

loadDevVars();
const URL = requireEnv("SUPABASE_URL");
const SERVICE = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const DB_URL = requireEnv("SUPABASE_DB_URL");

const POLICIES = `
-- authenticated users may INSERT files under their own {user_id}/ prefix
drop policy if exists intake_insert_own on storage.objects;
create policy intake_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'intake' and (storage.foldername(name))[1] = auth.uid()::text);

-- anonymous users may INSERT under the anon/ prefix only
drop policy if exists intake_insert_anon on storage.objects;
create policy intake_insert_anon on storage.objects
  for insert to anon
  with check (bucket_id = 'intake' and (storage.foldername(name))[1] = 'anon');
-- no SELECT/DELETE policies for client roles → server-side (service role) only
`;

async function main() {
  const admin = createClient(URL, SERVICE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // The camera path adds WebP; HEIC is rejected client-side (not accepted here).
  const ALLOWED = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

  const { data: existing } = await admin.storage.getBucket("intake");
  if (existing) {
    // Keep the existing bucket's mime allow-list in sync (idempotent) so photo
    // formats (WebP) are accepted server-side too.
    const { error } = await admin.storage.updateBucket("intake", {
      public: false,
      fileSizeLimit: 15 * 1024 * 1024,
      allowedMimeTypes: ALLOWED,
    });
    if (error) console.warn("⚠️ updateBucket warning:", error.message);
    else console.log("bucket 'intake' exists — mime allow-list synced (pdf/jpeg/png/webp)");
  } else {
    const { error } = await admin.storage.createBucket("intake", {
      public: false,
      fileSizeLimit: 15 * 1024 * 1024,
      allowedMimeTypes: ALLOWED,
    });
    if (error) {
      console.error("createBucket failed:", error.message);
      process.exitCode = 1;
      return;
    }
    console.log("✅ created private bucket 'intake' (15MB, pdf/jpeg/png/webp)");
  }

  const sql = postgres(DB_URL, { max: 1, ssl: "require", onnotice: () => {} });
  try {
    await sql.unsafe(POLICIES).simple();
    console.log("✅ storage RLS policies applied (insert own / insert anon)");
  } catch (e) {
    console.warn("⚠️ storage policy apply warning:", (e as Error).message);
  } finally {
    await sql.end();
  }
}

main();
