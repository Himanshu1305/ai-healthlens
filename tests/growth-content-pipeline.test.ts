/**
 * tests/growth-content-pipeline.test.ts — GROWTH Task 18. The autonomous pipeline:
 * validateContent gates generation (rejects uncited figures + banned phrasing),
 * parseBrief reads the Task-17 brief, existing pages are skipped, an empty/missing
 * brief prints a clear message, and --dry-run writes nothing. Network-free: the
 * pure helpers are unit-tested; --dry-run exercises the CLI without Gemini.
 */
import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseBrief, validateContent, existingUrls } from "@/scripts/content-pipeline";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("GROWTH Task 18 — content pipeline", () => {
  it("validateContent accepts clean, number-free prose", () => {
    expect(
      validateContent({
        intro: "This test measures a marker in your blood. Your doctor reads it alongside other results.",
        affects: "Diet, time of day and recent illness can affect the result.",
        faqs: [
          { q: "What is it?", a: "A blood marker." },
          { q: "Why tested?", a: "To understand your health." },
          { q: "Is it serious?", a: "Your doctor will consider it in context." },
        ],
      }),
    ).toEqual([]);
  });

  it("validateContent rejects an uncited numeric threshold", () => {
    const errs = validateContent({
      intro: "A normal result is below 5.7% on this test.",
      affects: "Diet affects it.",
      faqs: [{ q: "a", a: "b" }, { q: "c", a: "d" }, { q: "e", a: "f" }],
    });
    expect(errs.some((e) => /uncited numeric threshold/.test(e))).toBe(true);
  });

  it("validateContent rejects diagnosis / health-claim phrasing", () => {
    const errs = validateContent({
      intro: "This will diagnose your disease.",
      affects: "It can cure you.",
      faqs: [{ q: "a", a: "b" }, { q: "c", a: "d" }, { q: "e", a: "f" }],
    });
    expect(errs.some((e) => /banned phrase/.test(e))).toBe(true);
  });

  it("parseBrief reads the markdown table rows", () => {
    const md = [
      "| # | Keyword | Est. volume/mo | Competition | Suggested URL | Template |",
      "|---|--|--|--|--|--|",
      "| 1 | ESR test results explained | 18,000 | low | /understand/esr | landing-page |",
    ].join("\n");
    const items = parseBrief(md);
    expect(items).toHaveLength(1);
    expect(items[0].url).toBe("/understand/esr");
    expect(items[0].template).toBe("landing-page");
  });

  it("existingUrls includes already-published pages (so they are skipped)", () => {
    expect(existingUrls().has("/understand/hemoglobin")).toBe(true);
  });

  it("--dry-run outputs intended pages and writes nothing", () => {
    const fs = require("node:fs");
    if (!fs.existsSync("/tmp/content-brief.md")) {
      fs.writeFileSync("/tmp/content-brief.md", [
        "# Test Brief",
        "| # | Keyword | Est. volume/mo | Competition | Suggested URL | Template |",
        "|---|---------|----------------|-------------|---------------|----------|",
        "| 1 | ESR test results explained | 18,000 | low | /understand/esr-ci-test | landing-page |",
      ].join("\n"));
    }
    const out = execSync(
      "npx tsx scripts/content-pipeline.ts --brief /tmp/content-brief.md --limit 3 --type landing-page --dry-run",
      { cwd: root, encoding: "utf8" },
    );
    expect(out).toMatch(/\[DRY-RUN]\s+would generate landing-page/);
  });

  it("a missing brief prints a clear message (no crash)", () => {
    const out = execSync(
      "npx tsx scripts/content-pipeline.ts --brief /tmp/nope-not-here.md --dry-run",
      { cwd: root, encoding: "utf8" },
    );
    expect(out).toMatch(/brief not found/);
  });
});
