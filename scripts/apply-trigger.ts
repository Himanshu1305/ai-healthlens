/**
 * scripts/apply-trigger.ts — apply scripts/create-profiles-trigger.sql to the
 * Supabase database via the postgres client (SUPABASE_DB_URL). Idempotent.
 *
 *   tsx scripts/apply-trigger.ts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { loadDevVars, requireEnv, REPO_ROOT } from "./_env";

loadDevVars();
const DB_URL = requireEnv("SUPABASE_DB_URL");

async function main() {
  const sql = postgres(DB_URL, { max: 1, ssl: "require", onnotice: () => {} });
  try {
    const content = readFileSync(
      join(REPO_ROOT, "scripts", "create-profiles-trigger.sql"),
      "utf8",
    );
    await sql.unsafe(content).simple();
    console.log("✅ profiles trigger applied (handle_new_user + on_auth_user_created)");
  } catch (err) {
    console.error("❌ apply-trigger failed:", (err as Error).message);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

main();
