/**
 * scripts/extraction2-fixtures.ts — EXTRACTION2 Phase 4. Run EVERY fixture through
 * the NEW path (Layer 1 structured extraction + Layer 2 evidence validation) with
 * REAL Gemini, print the full parsed output, and check each against its expected
 * values. The two TATA 1mg bugs must be fixed; all seven regression fixtures must
 * still pass. Never edits an expected value to match wrong output.
 *
 *   npx tsx scripts/extraction2-fixtures.ts
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { structuredExtract } from "@/lib/pipeline/structured-extract";
import { validateEvidence } from "@/lib/pipeline/evidence-validator";
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";
import { FIXTURES, type Fixture, type FixtureRowExpect } from "@/tests/fixtures/extraction2-fixtures";

const approx = (a: number | null | undefined, b: number | null | undefined): boolean => {
  if (a === null || a === undefined || b === null || b === undefined) return a === b;
  return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
};

function matchRow(rows: ExtractedRow[], exp: FixtureRowExpect): string[] {
  const errs: string[] = [];
  const r = rows.find((x) => exp.name.test(x.name));
  if (!r) return [`no row matching ${exp.name}`];
  if (exp.value !== undefined && !approx(r.value, exp.value)) errs.push(`value ${r.value} != ${exp.value}`);
  if (exp.unit !== undefined && (r.unit ?? "") !== exp.unit) errs.push(`unit "${r.unit}" != "${exp.unit}"`);
  if (exp.refLow !== undefined && !approx(r.refLow, exp.refLow)) errs.push(`refLow ${r.refLow} != ${exp.refLow}`);
  if (exp.refHigh !== undefined && !approx(r.refHigh, exp.refHigh)) errs.push(`refHigh ${r.refHigh} != ${exp.refHigh}`);
  if (exp.resultType !== undefined && r.resultType !== exp.resultType) errs.push(`resultType ${r.resultType} != ${exp.resultType}`);
  if (exp.valueOperator !== undefined && r.valueOperator !== exp.valueOperator) errs.push(`valueOperator ${r.valueOperator} != ${exp.valueOperator}`);
  if (exp.valueText !== undefined) {
    const vt = r.valueText ?? "";
    const ok = exp.valueText instanceof RegExp ? exp.valueText.test(vt) : vt === exp.valueText;
    if (!ok) errs.push(`valueText "${vt}" !~ ${exp.valueText}`);
  }
  if (exp.refTextContains) {
    for (const s of exp.refTextContains) if (!(r.refText ?? "").toLowerCase().includes(s.toLowerCase())) errs.push(`refText missing "${s}"`);
  }
  return errs;
}

/** Light name-based dedupe keeping the richer (has-range) row — mirrors downstream. */
function dedupeByName(rows: ExtractedRow[]): ExtractedRow[] {
  const byName = new Map<string, ExtractedRow>();
  for (const r of rows) {
    const key = r.name.toLowerCase().replace(/\s+/g, " ").trim();
    const prev = byName.get(key);
    if (!prev) byName.set(key, r);
    else {
      const rangier = (r.refLow !== null || r.refHigh !== null) && prev.refLow === null && prev.refHigh === null;
      if (rangier) byName.set(key, r);
    }
  }
  return [...byName.values()];
}

function checkFixture(f: Fixture, valid: ExtractedRow[]): string[] {
  const errs: string[] = [];
  if (f.expect.mustNotContainName) {
    for (const bad of f.expect.mustNotContainName) {
      if (valid.some((r) => r.name.toLowerCase().includes(bad.toLowerCase())))
        errs.push(`FORBIDDEN name "${bad}" present`);
    }
  }
  if (f.expect.minRows !== undefined && valid.length < f.expect.minRows)
    errs.push(`only ${valid.length} rows (< minRows ${f.expect.minRows})`);
  for (const exp of f.expect.rows ?? []) errs.push(...matchRow(valid, exp));
  if (f.expect.afterDedupe) {
    const deduped = dedupeByName(valid);
    if (f.expect.afterDedupeCount !== undefined && deduped.length !== f.expect.afterDedupeCount)
      errs.push(`afterDedupe count ${deduped.length} != ${f.expect.afterDedupeCount}`);
    for (const exp of f.expect.afterDedupe) errs.push(...matchRow(deduped, exp));
  }
  return errs;
}

async function main() {
  let pass = 0;
  const failed: string[] = [];
  for (const f of FIXTURES) {
    let rows: ExtractedRow[] | null = null;
    try {
      rows = await structuredExtract(f.text);
    } catch (e) {
      console.log(`\n### ${f.id} — EXTRACT ERROR: ${(e as Error).message}`);
      failed.push(f.id);
      continue;
    }
    const { valid, rejected } = validateEvidence(rows ?? [], f.text);
    console.log(`\n### ${f.id}`);
    for (const r of valid) {
      console.log(
        `  ✓ name="${r.name}" type=${r.resultType} value=${r.value} valueText=${JSON.stringify(r.valueText)} op=${r.valueOperator} unit="${r.unit}" refLow=${r.refLow} refHigh=${r.refHigh} conf=${r.confidence} refText=${JSON.stringify((r.refText ?? "").slice(0, 60))}`,
      );
    }
    for (const rj of rejected) console.log(`  ✗ rejected name="${rj.row.name}" — ${rj.reason}`);
    const errs = checkFixture(f, valid);
    if (errs.length === 0) {
      console.log(`  → PASS`);
      pass++;
    } else {
      console.log(`  → FAIL: ${errs.join("; ")}`);
      failed.push(f.id);
    }
    await new Promise((r) => setTimeout(r, 2000)); // rate-limit
  }
  console.log(`\n================\n${pass}/${FIXTURES.length} fixtures passed`);
  if (failed.length) console.log(`FAILED: ${failed.join(", ")}`);
}

main();
