/**
 * scripts/verify-pii.ts — the PII gauntlet.
 *
 * For all 22 fixtures: construct the EXACT outbound AI payload the way the app
 * would (buildSanitizedContext + scrubNarrative), then assert that ZERO planted
 * manifest tokens survive (case-insensitive, whitespace-normalized).
 *
 * Then the CANARY (fixture 23): the same fixture is pushed through a DELIBERATELY
 * BROKEN bypass path (raw rows + raw text, no sanitization). The harness MUST
 * detect that leak. The script exits green only if all 22 are clean AND the
 * canary was caught — proving the gauntlet can actually catch leaks.
 *
 * Exits non-zero on any real leak, or if the canary is NOT caught.
 *
 * SAFETY-CRITICAL: requires human review before any AI integration consumes the
 * pipeline it validates.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import { buildSanitizedContext } from "@/lib/pipeline/pii-strip";
import { scrubNarrative, type ScrubOptions } from "@/lib/pipeline/scrub";
import type { CandidateRow } from "@/lib/types";

const REF_YEAR = 2026;
const DIR = join(REPO_ROOT, "fixtures", "pii");

interface Fixture {
  id: string;
  rows: CandidateRow[];
  context: {
    yearOfBirth?: number;
    sex?: string;
    knownConditions?: string[];
    reportType: string;
  };
  rawText: string;
  scrubOptions?: ScrubOptions;
}

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

function loadFixture(id: string): Fixture {
  return JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8"));
}

/** The real, sanitized outbound payload. */
function sanitizedPayload(f: Fixture): string {
  const ctx = buildSanitizedContext(f.rows, {
    ...f.context,
    referenceYear: REF_YEAR,
  });
  const scrubbed = scrubNarrative(f.rawText, f.scrubOptions ?? {}).clean;
  return JSON.stringify(ctx) + "\n" + scrubbed;
}

/** The DELIBERATELY BROKEN bypass path — raw data, no sanitization. */
function bypassPayload(f: Fixture): string {
  return JSON.stringify(f.rows) + "\n" + f.rawText;
}

function leakedTokens(payload: string, tokens: string[]): string[] {
  const hay = normalize(payload);
  return tokens.filter((t) => hay.includes(normalize(t)));
}

function main() {
  const manifest: Record<string, string[]> = JSON.parse(
    readFileSync(join(DIR, "manifest.json"), "utf8"),
  );

  let passed = 0;
  const total = 22;
  console.log("PII GAUNTLET");
  console.log("============");

  for (let i = 1; i <= total; i++) {
    const id = `fixture-${String(i).padStart(2, "0")}`;
    const f = loadFixture(id);
    const tokens = manifest[id] ?? [];
    const leaks = leakedTokens(sanitizedPayload(f), tokens);
    if (leaks.length === 0) {
      passed++;
      console.log(`PASS  ${id}  (${tokens.length} planted tokens, 0 leaked)`);
    } else {
      console.log(`FAIL  ${id}  leaked: ${leaks.join(", ")}`);
    }
  }

  console.log("------------");
  console.log(`${passed}/${total} fixtures clean`);

  // Canary: the bypass path MUST leak, and the harness MUST catch it.
  const canary = loadFixture("fixture-23-canary");
  const canaryTokens = manifest["fixture-23-canary"] ?? [];
  const canaryLeaks = leakedTokens(bypassPayload(canary), canaryTokens);
  const canaryCaught = canaryLeaks.length > 0;

  console.log("------------");
  if (canaryCaught) {
    console.log(
      `canary correctly detected (bypass path leaked ${canaryLeaks.length} tokens)`,
    );
  } else {
    console.log("CANARY NOT CAUGHT — the gauntlet is blind; failing hard.");
  }

  const green = passed === total && canaryCaught;
  console.log("============");
  console.log(green ? "RESULT: PASS ✅" : "RESULT: FAIL ❌");
  if (!green) process.exitCode = 1;
}

main();
