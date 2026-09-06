/**
 * scripts/extraction2-blast.ts — EXTRACTION2 range-redaction blast radius.
 * Read-only. Measures how many stored ranges the narrative scrubber alters, whether
 * values/units are affected, and how many rows already carry a corrupted ref_text.
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { createClient } from "@supabase/supabase-js";
import { scrubNarrative } from "@/lib/pipeline/scrub";

async function main() {
  const url = process.env.SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const { data, error } = await sb
    .from("report_parameters")
    .select("raw_name, value, unit, ref_low, ref_high, ref_text");
  if (error) { console.error("query failed:", error.message); return; }
  const rows = data ?? [];
  console.log(`total report_parameters rows: ${rows.length}`);

  // (3) rows whose stored ref_text already contains "[redacted]".
  const corrupted = rows.filter((r) => typeof r.ref_text === "string" && r.ref_text.includes("[redacted]"));
  console.log(`\n[3] rows with "[redacted]" in ref_text (live DB): ${corrupted.length}`);
  corrupted.slice(0, 5).forEach((r) => console.log(`    ${r.raw_name}: ref_text=${JSON.stringify(r.ref_text)} low=${r.ref_low} high=${r.ref_high}`));

  // (1) run every RECONSTRUCTED clean range "low - high" through the scrubber.
  const cleanRanges = rows
    .filter((r) => r.ref_low != null && r.ref_high != null)
    .map((r) => ({ name: r.raw_name, s: `${r.ref_low}-${r.ref_high}` }));
  let altered = 0;
  const examples: string[] = [];
  for (const cr of cleanRanges) {
    const out = scrubNarrative(cr.s).clean;
    if (out !== cr.s) {
      altered++;
      if (examples.length < 5) examples.push(`${cr.name}: "${cr.s}" → "${out}"`);
    }
  }
  console.log(`\n[1] reconstructed ranges scrubbed: ${cleanRanges.length}, ALTERED by scrubber: ${altered}`);
  examples.forEach((e) => console.log(`    ${e}`));

  // (2) do values or units get altered too?
  let valAltered = 0, unitAltered = 0;
  const valEx: string[] = [];
  for (const r of rows) {
    if (r.value != null) {
      const vs = String(r.value);
      if (scrubNarrative(vs).clean !== vs) { valAltered++; if (valEx.length < 5) valEx.push(`${r.raw_name}: value "${vs}"`); }
    }
    if (typeof r.unit === "string" && r.unit) {
      if (scrubNarrative(r.unit).clean !== r.unit) unitAltered++;
    }
  }
  console.log(`\n[2] values altered by scrubber: ${valAltered}; units altered: ${unitAltered}`);
  valEx.forEach((e) => console.log(`    ${e}`));
}

main();
