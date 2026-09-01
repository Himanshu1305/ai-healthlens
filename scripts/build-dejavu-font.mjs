/**
 * scripts/build-dejavu-font.mjs — regenerate lib/invoices/dejavu-font.ts from the
 * committed subset TrueType files in assets/fonts/.
 *
 * The Rupee sign (U+20B9) is absent from Helvetica's WinAnsi encoding, so the
 * invoice embeds DejaVu Sans (which contains it) via @pdf-lib/fontkit. The Worker
 * cannot read a file at runtime, so the bytes are base64-inlined here.
 *
 * The subsets were produced with pyftsubset over the invoice character set
 * (ASCII + Latin-1 + punctuation + currency), 24KB + 23KB (from ~757KB full):
 *   pyftsubset DejaVuSans.ttf \
 *     --unicodes="U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-205E,U+20A0-20BF,U+2122,U+2212" \
 *     --output-file=assets/fonts/DejaVuSans-subset.ttf --no-hinting --desubroutinize
 *
 *   node scripts/build-dejavu-font.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const reg = readFileSync(join(root, "assets/fonts/DejaVuSans-subset.ttf")).toString("base64");
const bold = readFileSync(join(root, "assets/fonts/DejaVuSans-Bold-subset.ttf")).toString("base64");

const out = `/**
 * lib/invoices/dejavu-font.ts — DejaVu Sans SUBSET (regular + bold), base64.
 *
 * INVOICE session: Helvetica (WinAnsi) has no U+20B9 glyph, so the invoice fell
 * back to "INR". The founder ruled that out — the Rupee sign is a government-
 * approved mark used across every other USD Vision product. DejaVu Sans contains
 * U+20B9 and is the established choice; embedded via @pdf-lib/fontkit.
 *
 * Subset to the invoice character set (ASCII + Latin-1 + punctuation + currency),
 * base64 here so the bytes bundle into the Cloudflare Worker (no runtime file
 * read). GENERATED — do not hand-edit; re-run scripts/build-dejavu-font.mjs.
 */
const REGULAR_B64 =
  "${reg}";
const BOLD_B64 =
  "${bold}";

function decode(b64: string): Uint8Array {
  const bin = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** DejaVu Sans (regular) bytes — contains the Rupee sign U+20B9. */
export const DEJAVU_SANS: Uint8Array = decode(REGULAR_B64);
/** DejaVu Sans Bold bytes. */
export const DEJAVU_SANS_BOLD: Uint8Array = decode(BOLD_B64);
`;
writeFileSync(join(root, "lib/invoices/dejavu-font.ts"), out);
console.log(`wrote lib/invoices/dejavu-font.ts (regular ${reg.length}b64, bold ${bold.length}b64)`);
