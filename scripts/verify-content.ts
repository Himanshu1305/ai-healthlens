/**
 * scripts/verify-content.ts — guardrails for public copy + palette.
 *
 *  1. Banned marketing terms must NOT appear in app/, locales/, content/.
 *     Boundary language: we "help you understand / track / prepare questions",
 *     never "diagnose / detect disease / screen for / ...".
 *  2. Hex colors in app/ + components/ must all belong to the DESIGN-SYSTEM
 *     token set (defined in app/globals.css). Everything else uses Tailwind
 *     token classes; a stray hex is off-palette and fails.
 *
 * Exits non-zero on any hit.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { REPO_ROOT } from "./_env";

const BANNED_TERMS = [
  "diagnose",
  "detect disease",
  "screen for",
  "know what's wrong",
  "AI doctor",
  "medically reviewed",
];

// DESIGN-SYSTEM palette (lowercase, no #). Anything else in app/ + components/ is off-palette.
const ALLOWED_HEX = new Set([
  "faf7f2",
  "ffffff",
  "e7e0d6",
  "1c2b3a",
  "5b6673",
  "1f6b4a",
  "2e7d52",
  "b45309",
  "b91c1c",
  // Google "G" logo — required exact brand colors (third-party asset, not part
  // of our palette). Used only in the "Continue with Google" button icon.
  "4285f4",
  "34a853",
  "fbbc05",
  "ea4335",
]);

const BANNED_ROOTS = ["app", "locales", "content"];
const HEX_ROOTS = ["app", "components"];

const TEXT_EXTS = new Set([".ts", ".tsx", ".css", ".json", ".md"]);

function walk(dir: string): string[] {
  const out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...walk(full));
    } else if (TEXT_EXTS.has(extname(name))) {
      out.push(full);
    }
  }
  return out;
}

interface Hit {
  file: string;
  line: number;
  detail: string;
}

function scanBanned(): Hit[] {
  const hits: Hit[] = [];
  const regexes = BANNED_TERMS.map(
    (t) =>
      [t, new RegExp("\\b" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "\\b", "gi")] as const,
  );
  for (const root of BANNED_ROOTS) {
    for (const file of walk(join(REPO_ROOT, root))) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        for (const [term, re] of regexes) {
          re.lastIndex = 0;
          if (re.test(line)) {
            hits.push({ file, line: i + 1, detail: `banned term "${term}"` });
          }
        }
      });
    }
  }
  return hits;
}

function scanHex(): Hit[] {
  const hits: Hit[] = [];
  const hexRe = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
  for (const root of HEX_ROOTS) {
    for (const file of walk(join(REPO_ROOT, root))) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        let m: RegExpExecArray | null;
        hexRe.lastIndex = 0;
        while ((m = hexRe.exec(line)) !== null) {
          const hex = m[1].toLowerCase();
          if (!ALLOWED_HEX.has(hex)) {
            hits.push({ file, line: i + 1, detail: `off-palette hex #${hex}` });
          }
        }
      });
    }
  }
  return hits;
}

function main() {
  const rel = (f: string) => f.replace(REPO_ROOT + "/", "");
  const banned = scanBanned();
  const hex = scanHex();

  console.log("CONTENT GUARDRAILS");
  console.log("==================");
  console.log(`banned-term hits: ${banned.length}`);
  console.log(`off-palette hex hits: ${hex.length}`);

  const all = [...banned, ...hex];
  if (all.length) {
    console.log("------------------");
    for (const h of all) console.log(`  ${rel(h.file)}:${h.line} — ${h.detail}`);
    console.log("==================");
    console.log("RESULT: FAIL ❌");
    process.exitCode = 1;
  } else {
    console.log("==================");
    console.log("RESULT: PASS ✅");
  }
}

main();
