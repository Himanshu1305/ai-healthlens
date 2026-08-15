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

// Day-5 ABSOLUTE CONTENT TRUTH RULES (T1–T6). A hit is a launch-blocking
// failure. These govern every word of public copy. Grouped by rule for clarity.
const BANNED_TERMS = [
  // T1 — never claim data does not go to the internet (it does: Document AI + Gemini).
  "never leaves your device",
  "never goes to the internet",
  "never goes online",
  "fully offline",
  "we never see your data",
  "zero-knowledge",
  "end-to-end encrypted",
  // Security absolutes no online service can honestly promise.
  "100% secure",
  "completely safe",
  // T3 — the IMA does not publish reference ranges.
  "IMA range",
  "Indian Medical Association range",
  // T5/T6 — regulatory marketing boundary + no medical reviewer exists.
  "diagnose",
  "detect disease",
  "screen for",
  "know what's wrong",
  "AI doctor",
  "medically reviewed",
  "doctor-approved",
  "cure",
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

// The two security absolutes are BANNED as a claim ("we are 100% secure") but
// the honest hedge that no service can be perfectly secure ("no method is 100%
// secure") is explicitly endorsed by truth rule T2. So they are only flagged
// when NOT preceded by a negation within the surrounding window.
const HEDGEABLE = new Set(["100% secure", "completely safe"]);
const NEGATION_RE = /\b(no|not|never|cannot|can't|isn't|aren't|won't|n't|without)\b/i;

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
          let m: RegExpExecArray | null;
          while ((m = re.exec(line)) !== null) {
            if (HEDGEABLE.has(term)) {
              const before = line.slice(Math.max(0, m.index - 80), m.index);
              if (NEGATION_RE.test(before)) continue; // honest hedge (T2) — allowed
            }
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
