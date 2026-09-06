/**
 * tests/content-night-pipeline.test.ts — CONTENT_NIGHT Task 1. The pipeline
 * source-of-truth is version-controlled at content/understand/_pipeline/index.json;
 * neither pipeline script references /tmp; a missing index is created, not crashed on.
 */
import { describe, it, expect, afterAll } from "vitest";
import { readFileSync, existsSync, renameSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const INDEX = join(root, "content/understand/_pipeline/index.json");
const pipelineSrc = readFileSync(join(root, "scripts/content-pipeline.ts"), "utf8");
const assembleSrc = readFileSync(join(root, "scripts/assemble-understand.ts"), "utf8");

describe("Task 1 — pipeline scratch file in version control (positive)", () => {
  it("index.json exists, is tracked, and holds the pipeline data", () => {
    expect(existsSync(INDEX)).toBe(true);
    const data = JSON.parse(readFileSync(INDEX, "utf8"));
    expect(Object.keys(data.landings).length).toBeGreaterThan(0);
    expect(Object.keys(data.conditions).length).toBeGreaterThan(0);
    // .gitignore keeps index.json tracked (negated ignore).
    const gi = readFileSync(join(root, ".gitignore"), "utf8");
    expect(gi).toMatch(/!content\/understand\/_pipeline\/index\.json/);
  });

  it("both scripts point at content/understand/_pipeline/index.json", () => {
    expect(pipelineSrc).toContain("content/understand/_pipeline/index.json");
    expect(assembleSrc).toContain("content/understand/_pipeline/index.json");
  });
});

describe("Task 1 — negative: no /tmp references", () => {
  it("content-pipeline.ts references no /tmp path", () => {
    expect(pipelineSrc.includes("/tmp/")).toBe(false);
  });
  it("assemble-understand.ts references no /tmp path", () => {
    expect(assembleSrc.includes("/tmp/")).toBe(false);
  });
});

describe("Task 1 — edge: a missing index is created, not crashed on", () => {
  const landings = join(root, "content/understand/landings.ts");
  const conditions = join(root, "content/understand/conditions.ts");
  // Snapshot the real files in memory so afterAll always restores exact content.
  const saved = {
    index: readFileSync(INDEX, "utf8"),
    landings: readFileSync(landings, "utf8"),
    conditions: readFileSync(conditions, "utf8"),
  };
  const bak = INDEX + ".test-bak";

  afterAll(() => {
    writeFileSync(INDEX, saved.index);
    writeFileSync(landings, saved.landings);
    writeFileSync(conditions, saved.conditions);
    if (existsSync(bak)) renameSync(bak, bak + ".gone"); // leave no stray tracked file
  });

  it("assemble recreates a missing index.json and exits cleanly", () => {
    renameSync(INDEX, bak); // remove the real index
    let exit = 0;
    try {
      execSync("npx tsx scripts/assemble-understand.ts", { cwd: root, stdio: "pipe" });
    } catch {
      exit = 1;
    }
    expect(exit).toBe(0); // did not crash
    expect(existsSync(INDEX)).toBe(true); // recreated
    const recreated = JSON.parse(readFileSync(INDEX, "utf8"));
    expect(recreated).toHaveProperty("landings");
    expect(recreated).toHaveProperty("conditions");
  });
});
