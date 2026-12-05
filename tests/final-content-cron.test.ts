/**
 * tests/final-content-cron.test.ts — FINAL task-6. The autonomous content pipeline
 * workflows are valid, schedule/manual only (not on push), guard against empty
 * PRs, and the Search Console submitter is a safe no-op without its key.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parse } from "yaml";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const cronRaw = read(".github/workflows/content-cron.yml");
const genRaw = read(".github/workflows/content-generate.yml");
const submit = read("scripts/submit-to-search-console.ts");
const cron = parse(cronRaw) as Record<string, unknown>;
const gen = parse(genRaw) as Record<string, unknown>;
// `yaml` parses the bare `on:` key as boolean true (YAML 1.1).
const cronOn = (cron.on ?? cron[true as unknown as string]) as Record<string, unknown>;
const genOn = (gen.on ?? gen[true as unknown as string]) as Record<string, unknown>;

describe("FINAL task-6 — content cron", () => {
  it("content-cron is valid YAML and runs on schedule + manual only (not push)", () => {
    expect(cron.jobs).toBeTruthy();
    expect(cronOn.schedule).toBeTruthy();
    expect("workflow_dispatch" in cronOn).toBe(true);
    expect("push" in cronOn).toBe(false); // never on push
    expect(cronRaw).toMatch(/cron:\s*'0 2 \*\/3 \* \*'/);
  });

  // Dec 2026: the cron now commits the brief straight to develop (no PR) — see
  // .github/workflows/content-cron.yml. The zero-gap guard still prevents empty commits.
  it("content-cron discovers gaps, guards zero-gaps, and commits the brief to develop", () => {
    expect(cronRaw).toMatch(/keyword-gap-analysis\.ts --refresh/);
    expect(cronRaw).toMatch(/GEMINI_API_KEY:\s*\$\{\{\s*secrets\.GEMINI_API_KEY\s*\}\}/);
    expect(cronRaw).toMatch(/steps\.brief\.outputs\.gaps == '0'/); // no empty commit
    expect(cronRaw).toMatch(/if: steps\.brief\.outputs\.gaps != '0'/);
    expect(cronRaw).toMatch(/git add content\/briefs/);
    expect(cronRaw).toMatch(/git push origin develop/);
    expect(cronRaw).not.toMatch(/git push origin main/);
  });

  it("content-generate runs only on a merged content/auto-* PR to develop", () => {
    expect(genOn.pull_request).toBeTruthy();
    expect(genRaw).toMatch(/pull_request\.merged == true/);
    expect(genRaw).toMatch(/startsWith\(github\.event\.pull_request\.head\.ref, 'content\/auto-'\)/);
    expect(genRaw).toMatch(/verify:content && npm run verify:seo/);
    expect(genRaw).toMatch(/submit-to-search-console\.ts/);
  });

  it("the Search Console submitter is a no-op without its key and sends only URLs", () => {
    expect(submit).toMatch(/GOOGLE_SERVICE_ACCOUNT_KEY/);
    expect(submit).toMatch(/not set — skipping/);
    expect(submit).toMatch(/Math\.min\(200,/); // ≤200 per run
    expect(submit).toMatch(/type: "URL_UPDATED"/);
    // Sends only a URL — never a value/name/PII field.
    expect(submit).not.toMatch(/raw_value|canonical_value|patient_name/);
  });
});
