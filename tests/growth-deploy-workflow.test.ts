/**
 * tests/growth-deploy-workflow.test.ts — GROWTH Task 5. The Cloudflare auto-deploy
 * workflow (.github/workflows/deploy.yml) is valid YAML, triggers on main only
 * (never develop — we deploy develop manually), restores the committed build
 * artifacts before deploy, references the CF secrets by name and hardcodes none.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parse } from "yaml";

const root = fileURLToPath(new URL("..", import.meta.url));
const raw = readFileSync(join(root, ".github/workflows/deploy.yml"), "utf8");
// `yaml` parses the YAML 1.1 `on:` key as the boolean true; read both forms.
const doc = parse(raw) as Record<string, unknown>;
const on = (doc.on ?? doc[true as unknown as string]) as { push: { branches: string[] } };
const steps = (doc.jobs as { deploy: { steps: { run?: string; name?: string; uses?: string; env?: Record<string, string> }[] } })
  .deploy.steps;

describe("GROWTH Task 5 — Cloudflare auto-deploy workflow", () => {
  it("is valid YAML", () => {
    expect(doc).toBeTruthy();
    expect(doc.jobs).toBeTruthy();
  });

  it("triggers on push to main, never develop", () => {
    expect(on.push.branches).toEqual(["main"]);
    expect(on.push.branches).not.toContain("develop");
  });

  it("restores the build artifacts before the deploy step", () => {
    const restoreIdx = steps.findIndex((s) => (s.run ?? "").includes("git checkout public/llms.txt public/search-index.json"));
    const deployIdx = steps.findIndex((s) => (s.run ?? "").includes("cf:deploy"));
    expect(restoreIdx, "artifact restore step present").toBeGreaterThanOrEqual(0);
    expect(deployIdx, "deploy step present").toBeGreaterThanOrEqual(0);
    expect(restoreIdx).toBeLessThan(deployIdx);
  });

  it("references CF secrets by name and hardcodes no credentials", () => {
    expect(raw).toMatch(/CLOUDFLARE_API_TOKEN:\s*\$\{\{\s*secrets\.CF_API_TOKEN\s*\}\}/);
    expect(raw).toMatch(/CLOUDFLARE_ACCOUNT_ID:\s*\$\{\{\s*secrets\.CF_ACCOUNT_ID\s*\}\}/);
    // No raw token-looking strings.
    expect(raw).not.toMatch(/CLOUDFLARE_API_TOKEN:\s*["']?[A-Za-z0-9_-]{20,}/);
  });
});
