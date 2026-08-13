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

  const { data: existing } = await admin.storage.getBucket("intake");
  if (existing) {
    console.log("bucket 'intake' already exists");
  } else {
    const { error } = await admin.storage.createBucket("intake", {
      public: false,
      fileSizeLimit: 15 * 1024 * 1024,
      allowedMimeTypes: ["application/pdf", "image/jpeg", "image/png"],
    });
    if (error) {
      console.error("createBucket failed:", error.message);
      process.exitCode = 1;
      return;
    }
    console.log("✅ created private bucket 'intake' (15MB, pdf/jpeg/png)");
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
