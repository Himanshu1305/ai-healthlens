/**
 * scripts/seed-dictionary.ts — seed the parameter dictionary.
 *
 * The seed is DERIVED from the site's own parameter content (every parameter
 * page + its `aka` synonyms) plus the raw names Indian labs actually print, so
 * the DB dictionary and the parameter pages are one source of truth. See
 * lib/parameters/dictionary-seed.ts. Upserts on canonical_name — safe to re-run;
 * the originally-seeded 10 keep their ids (their canonical_name is preserved).
 *
 *   npm run seed:dictionary
 */
import postgres from "postgres";
import { loadDevVars, requireEnv } from "./_env";
import { DICTIONARY_SEED } from "@/lib/parameters/dictionary-seed";

loadDevVars();
const DB_URL = requireEnv("SUPABASE_DB_URL");

const PARAMS = DICTIONARY_SEED;

async function main() {
  const sql = postgres(DB_URL, { max: 1, ssl: "require", onnotice: () => {} });
  try {
    let paramCount = 0;
    let synCount = 0;

    for (const p of PARAMS) {
      const [row] = await sql`
        insert into public.parameters
          (canonical_name, display_name, category, canonical_unit, verified)
        values
          (${p.canonical_name}, ${p.display_name}, ${p.category},
           ${p.canonical_unit}, true)
        on conflict (canonical_name) do update set
          display_name    = excluded.display_name,
          category        = excluded.category,
          canonical_unit  = excluded.canonical_unit,
          verified        = true
        returning id
      `;
      paramCount++;

      for (const syn of p.synonyms) {
        await sql`
          insert into public.parameter_synonyms (parameter_id, synonym, source_lab)
          values (${row.id}, ${syn}, 'generic')
          on conflict (parameter_id, synonym, source_lab) do nothing
        `;
        synCount++;
      }
    }

    console.log(
      `✅ seeded ${paramCount} parameters, ${synCount} synonyms (upsert)`,
    );
  } catch (err) {
    console.error("❌ seed failed:", (err as Error).message);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

main();
