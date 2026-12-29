/**
 * lib/manual/paste.ts — read pasted "Name  value  unit  range" lines into form
 * rows. Runs in the browser only, fills editable fields, and never guesses: a
 * line without a clear plain number is reported back, not half-read.
 */
import { MANUAL_MAX_NAME, MANUAL_MAX_UNIT, parseStrictNumber } from "@/lib/manual/number";

export interface PastedRow {
  name: string;
  value: string;
  unit: string;
  low: string;
  high: string;
}

const NUM = String.raw`-?\d+(?:,\d{2,3})*(?:\.\d+)?`;
const RANGE = new RegExp(String.raw`(?<=^|[\s(\[:])(${NUM})\s*(?:-|–|—|to)\s*(${NUM})(?=$|[\s)\]])`, "gi");
const BOUND = new RegExp(String.raw`(?<=^|[\s(\[:])(<=|>=|<|>|≤|≥|up ?to)\s*(${NUM})(?=$|[\s)\]])`, "gi");
// Unit tokens do not start with a digit, except "10^3/µL" style.
const UNIT_TOKEN = String.raw`(?:(?:[x×*]\s*)?10\s*[\^*]\s*\d+\s*\/\s*[^\s]+|[^\d\s<>][^\s]*)`;
const LINE = new RegExp(String.raw`^(.*\S)[\s:=]+(${NUM})((?:\s+${UNIT_TOKEN}){0,3})$`);

export function parsePastedLine(line: string): PastedRow | null {
  let s = line.replace(/[\t|;]+/g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;

  let low = "";
  let high = "";
  const ranges = [...s.matchAll(RANGE)];
  const bounds = [...s.matchAll(BOUND)];
  const range = ranges[ranges.length - 1];
  const bound = bounds[bounds.length - 1];
  if (range) {
    [low, high] = [range[1], range[2]];
    s = s.slice(0, range.index) + s.slice(range.index + range[0].length);
  } else if (bound) {
    if (/^(<|≤|up)/i.test(bound[1])) high = bound[2];
    else low = bound[2];
    s = s.slice(0, bound.index) + s.slice(bound.index + bound[0].length);
  }
  // Drop the empty brackets a removed range leaves, and lone H / L / * markers.
  s = s
    .replace(/[([]\s*[)\]]/g, " ")
    .replace(/(\d)\s+(?:H|L|High|Low|\*)(?=\s|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  const m = LINE.exec(s);
  if (!m) return null;
  const name = m[1].replace(/[\s:=-]+$/, "").trim();
  if (!/\p{L}/u.test(name) || name.length > MANUAL_MAX_NAME) return null;
  if (parseStrictNumber(m[2]) === null) return null;
  // "Glucose 5,6" must not become name "Glucose 5," / value 6.
  if (/\d,$|\d,\s*$|[<>≤≥]$/.test(m[1].trim())) return null;
  return { name, value: m[2], unit: m[3].trim().slice(0, MANUAL_MAX_UNIT), low, high };
}

export function parsePasted(text: string): { rows: PastedRow[]; skipped: string[] } {
  const rows: PastedRow[] = [];
  const skipped: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row = parsePastedLine(line);
    if (row) rows.push(row);
    else skipped.push(line.trim());
  }
  return { rows, skipped };
}
