/**
 * scripts/apply-migrations.ts — apply supabase/migrations/*.sql in order via the
 * `postgres` client (SUPABASE_DB_URL). Uses the simple query protocol so that
 * multi-statement files with dollar-quoted function bodies run intact.
 *
 *   npm run seed:dictionary   (separate)
 *   tsx scripts/apply-migrations.ts            # apply
 *   RESET=1 tsx scripts/apply-migrations.ts    # drop known tables first, re-apply
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { loadDevVars, requireEnv, REPO_ROOT } from "./_env";

loadDevVars();
const DB_URL = requireEnv("SUPABASE_DB_URL");

// Reverse-dependency order for a clean reset.
const TABLES = [
  "deletion_requests",
  "audit_log",
  "usage_events",
  "webhook_events",
  "subscriptions",
  "chat_messages",
  "chat_sessions",
  "vault_documents",
  "ocr_snapshots",
  "analyses",
  "report_parameters",
  "reports",
  "reference_ranges",
  "unit_conversions",
  "parameter_synonyms",
  "parameters",
  "user_consents",
  "consent_versions",
  "family_members",
  "profiles",
];

async function main() {
  const sql = postgres(DB_URL, {
    max: 1,
    ssl: "require",
    onnotice: () => {},
  });
  try {
    if (process.env.RESET === "1") {
      console.log("RESET=1 → dropping known tables (cascade)…");
      for (const t of TABLES) {
        await sql.unsafe(`drop table if exists public.${t} cascade;`).simple();
      }
    }

    const dir = join(REPO_ROOT, "supabase", "migrations");
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const f of files) {
      const content = readFileSync(join(dir, f), "utf8");
      process.stdout.write(`applying ${f} … `);
      await sql.unsafe(content).simple();
      console.log("ok");
    }
    console.log(`\n✅ applied ${files.length} migration(s)`);
  } catch (err) {
    console.error("\n❌ migration failed:", (err as Error).message);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

main();
