/**
 * tests/ranges-vault.test.ts — RANGES Phase 4 (C1): the "encrypted vault" claim is
 * removed everywhere (no such feature exists), and replaced with the honest wording
 * — the file is always deleted; only extracted values are kept if you consent to
 * history, never the file.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, extname } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === ".open-next") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if ([".ts", ".tsx", ".json"].includes(extname(name))) out.push(p);
  }
  return out;
}

describe("Phase 4 — negative (critical): no vault anywhere", () => {
  it('the word "vault" appears in NO file under app/, components/, lib/, locales/, content/', () => {
    const offenders: string[] = [];
    for (const rootDir of ["app", "components", "lib", "locales", "content"]) {
      for (const f of walk(join(root, rootDir))) {
        if (/vault/i.test(readFileSync(f, "utf8"))) offenders.push(f.replace(root, ""));
      }
    }
    expect(offenders, `vault still referenced in: ${offenders.join(", ")}`).toEqual([]);
  });

  it("no page claims optional storage of the original file", () => {
    const en = read("locales/en.json");
    expect(en).not.toMatch(/save (?:it|a copy)[^.]*(?:encrypted|vault)/i);
    expect(en).not.toMatch(/keep (?:it|the file|the original)[^.]*(?:encrypted|vault)/i);
  });
});

describe("Phase 4 — positive: the honest wording is present", () => {
  it("the honest deletion wording appears in the locales and on the privacy-first content", () => {
    const en = read("locales/en.json");
    const privacy = read("content/privacy/privacy-first.ts");
    // Always deleted; only extracted values kept with consent, never the file.
    expect(en).toMatch(/deleted within seconds of being read — always[\s\S]*?only the extracted values are stored, never the file/);
    expect(privacy).toMatch(/only the extracted values are stored, never the file/);
  });

  it("the legal privacy policy no longer describes vault storage", () => {
    const legal = read("content/legal/content.ts");
    expect(legal).not.toMatch(/vault/i);
    expect(legal).toMatch(/only the extracted values are stored, never the original file/);
  });
});
