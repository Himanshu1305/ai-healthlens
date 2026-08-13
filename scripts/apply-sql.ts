/**
 * scripts/apply-sql.ts — apply an arbitrary SQL file to the Supabase DB via the
 * postgres client (SUPABASE_DB_URL). For post-migration, idempotent DDL tweaks
 * (migrations themselves are frozen).
 *
 *   tsx scripts/apply-sql.ts scripts/create-consent-constraint.sql
 */
import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import postgres from "postgres";
import { loadDevVars, requireEnv, REPO_ROOT } from "./_env";

loadDevVars();
const DB_URL = requireEnv("SUPABASE_DB_URL");

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error("usage: tsx scripts/apply-sql.ts <path-to.sql>");
    process.exitCode = 1;
    return;
  }
  const path = isAbsolute(arg) ? arg : join(REPO_ROOT, arg);
  const sql = postgres(DB_URL, { max: 1, ssl: "require", onnotice: () => {} });
  try {
    await sql.unsafe(readFileSync(path, "utf8")).simple();
    console.log(`✅ applied ${arg}`);
  } catch (err) {
    console.error(`❌ apply-sql failed for ${arg}:`, (err as Error).message);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

main();
