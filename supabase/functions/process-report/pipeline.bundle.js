// supabase/functions/_shared/pipeline.ts
import { createClient } from "npm:@supabase/supabase-js@2.112.3";

// lib/crypto/fields.ts
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
var VERSION = "v1";
var ALGO = "aes-256-gcm";
var IV_BYTES = 12;
var KEY_BYTES = 32;
function getKey() {
  const hex = process.env.FIELD_ENCRYPTION_KEY;
  if (!hex) {
    throw new Error(
      "FIELD_ENCRYPTION_KEY is required \u2014 see .dev.vars.example"
    );
  }
  const key = Buffer.from(hex, "hex");
  if (key.length !== KEY_BYTES) {
    throw new Error(
      "FIELD_ENCRYPTION_KEY must be a 32-byte hex string (64 hex chars)"
    );
  }
  return key;
}
function encrypt(plaintext) {
  const key = getKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return `${VERSION}:${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}
function decrypt(ciphertext) {
  const key = getKey();
  if (typeof ciphertext !== "string" || !ciphertext.startsWith(`${VERSION}:`)) {
    throw new Error("Invalid ciphertext: missing version prefix");
  }
  const parts = ciphertext.split(":");
  if (parts.length !== 4) {
    throw new Error("Invalid ciphertext: malformed format");
  }
  const [, ivHex, tagHex, dataHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const tag = Buffer.from(tagHex, "hex");
  const data = Buffer.from(dataHex, "hex");
  if (iv.length !== IV_BYTES) {
    throw new Error("Invalid ciphertext: bad IV length");
  }
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(data), decipher.final()]);
  return plaintext.toString("utf8");
}
function isEncrypted(value) {
  return typeof value === "string" && value.startsWith(`${VERSION}:`);
}

// supabase/functions/_shared/pdf-text.ts
import { extractText, getDocumentProxy } from "npm:unpdf@1.8.1";
var EMPTY = { rawText: "", pageCount: 0, perPageText: [] };
function linesFromItems(items) {
  const buckets = /* @__PURE__ */ new Map();
  for (const it of items) {
    const s = it.str;
    if (!s || !s.trim() || !it.transform) continue;
    const y = Math.round(it.transform[5]);
    const x = it.transform[4] ?? 0;
    let key = y;
    if (!buckets.has(key)) {
      if (buckets.has(y + 1)) key = y + 1;
      else if (buckets.has(y - 1)) key = y - 1;
      else if (buckets.has(y + 2)) key = y + 2;
      else if (buckets.has(y - 2)) key = y - 2;
    }
    const arr = buckets.get(key) ?? [];
    arr.push([x, s]);
    buckets.set(key, arr);
  }
  return [...buckets.entries()].sort((a, b) => b[0] - a[0]).map(
    ([, arr]) => arr.sort((a, b) => a[0] - b[0]).map((i) => i[1]).join(" ").replace(/\s+/g, " ").trim()
  ).filter(Boolean).join("\n");
}
async function extractPdfText(bytes) {
  if (!bytes || bytes.length === 0) return { ...EMPTY };
  try {
    const pdf = await getDocumentProxy(bytes);
    const pageCount = typeof pdf.numPages === "number" ? pdf.numPages : 0;
    const perPageText = [];
    for (let i = 1; i <= pageCount; i++) {
      try {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        perPageText.push(linesFromItems(tc.items ?? []));
      } catch {
        perPageText.push("");
      }
    }
    let rawText = perPageText.join("\n").trim();
    if (!rawText) {
      const merged = await extractText(pdf, { mergePages: false });
      const arr = Array.isArray(merged.text) ? merged.text.map((t) => String(t ?? "")) : [String(merged.text ?? "")];
      perPageText.length = 0;
      perPageText.push(...arr);
      rawText = arr.join("\n").trim();
      return {
        rawText,
        pageCount: pageCount || arr.length,
        perPageText
      };
    }
    return { rawText, pageCount: pageCount || perPageText.length, perPageText };
  } catch {
    return { ...EMPTY };
  }
}

// supabase/functions/_shared/report-meta.ts
var MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12
};
var DRAWN_LABELS = [
  "sample drawn",
  "sample collected",
  "collection date",
  "collected on",
  "sample accepted",
  "specimen collected",
  "drawn on",
  "collected"
];
var REPORTED_LABELS = [
  "reported on",
  "report date",
  "reported date",
  "released on",
  "date"
];
function pad2(n) {
  return String(n).padStart(2, "0");
}
function isValidYmd(y, m, d) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  if (y < 1900 || y > 2100) return false;
  return true;
}
function normalizeYear(y) {
  if (y < 100) return 2e3 + y;
  return y;
}
function parseDateToken(token) {
  const s = token.trim();
  let m = s.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (isValidYmd(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }
  m = s.match(/\b(\d{1,2})[-\s/]([A-Za-z]{3,9})[-\s/](\d{2,4})\b/);
  if (m) {
    const d = Number(m[1]);
    const mo = MONTHS[m[2].slice(0, 4).toLowerCase()] ?? MONTHS[m[2].slice(0, 3).toLowerCase()];
    const y = normalizeYear(Number(m[3]));
    if (mo && isValidYmd(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }
  m = s.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    const y = normalizeYear(Number(m[3]));
    if (isValidYmd(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }
  return null;
}
function dateAfterLabel(text, label) {
  const lower = text.toLowerCase();
  let from = 0;
  for (; ; ) {
    const idx = lower.indexOf(label, from);
    if (idx < 0) return null;
    const window = text.slice(idx + label.length, idx + label.length + 40);
    const iso = parseDateToken(window);
    if (iso) return iso;
    from = idx + label.length;
  }
}
function extractReportDate(rawText) {
  if (!rawText) return null;
  for (const label of DRAWN_LABELS) {
    const iso = dateAfterLabel(rawText, label);
    if (iso) return iso;
  }
  for (const label of REPORTED_LABELS) {
    const iso = dateAfterLabel(rawText, label);
    if (iso) return iso;
  }
  return null;
}
var KNOWN_LABS = [
  "MedPlus",
  "SRL",
  "Thyrocare",
  "Metropolis",
  "Dr Lal PathLabs",
  "Apollo",
  "Redcliffe",
  "Agilus",
  "Vijaya",
  "Lucid",
  "Tata 1mg"
];
var LAB_KEYWORDS = /(diagnostics?|laborator(?:y|ies)|labs?|pathology)/i;
var ACCREDITATION = /\b(nabl|cap|iso\s?\d{3,}|nabh|clia)\b/i;
var PACKAGE_WORDS = /\b(wellness|package|profile|checkup|check[-\s]?up|panel|health\s*plan|screening|combo|advantage|care\s*plan|preventive)\b/i;
function looksLikePackageName(s) {
  return PACKAGE_WORDS.test(s ?? "");
}
function extractLabName(rawText) {
  if (!rawText) return null;
  const byLength = [...KNOWN_LABS].sort((a, b) => b.length - a.length);
  const lower = rawText.toLowerCase();
  for (const lab of byLength) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(lab.toLowerCase())}(?:$|[^a-z0-9])`);
    if (re.test(lower)) return lab;
  }
  const lines = rawText.split(/\r?\n/).slice(0, 10);
  for (const requireAccreditation of [true, false]) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.length > 60) continue;
      const context = `${lines[i - 1] ?? ""} ${line} ${lines[i + 1] ?? ""}`;
      const hasAccreditation = ACCREDITATION.test(context);
      if (requireAccreditation && !hasAccreditation) continue;
      if (!LAB_KEYWORDS.test(line)) continue;
      if (/patient|name\s*:|age|sex|dob|reg\.?\s*no|uhid/i.test(line)) continue;
      const cleaned = line.split(/\s[—–-]\s|[|,]/)[0].replace(/\s{2,}/g, " ").trim();
      if (cleaned.length >= 3 && LAB_KEYWORDS.test(cleaned) && !looksLikePackageName(cleaned)) {
        return titleCaseIfShouty(cleaned);
      }
    }
  }
  return null;
}
function sanitizeLabName(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s || s.length > 80) return null;
  const known = KNOWN_LABS.find((l) => l.toLowerCase() === s.toLowerCase());
  if (known) return known;
  if (looksLikePackageName(s)) return null;
  if (!LAB_KEYWORDS.test(s)) return null;
  return titleCaseIfShouty(s);
}
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function isPlausibleAge(age) {
  return Number.isFinite(age) && age >= 0 && age <= 120;
}
function ageToBand(age) {
  if (!isPlausibleAge(age)) return null;
  if (age < 18) return "under 18";
  if (age <= 29) return "18-29";
  if (age >= 80) return "80+";
  const decade = Math.floor(age / 10) * 10;
  return `${decade}-${decade + 9}`;
}
function bandMidpointAge(band) {
  if (!band) return null;
  if (band === "under 18") return 12;
  if (band === "80+") return 85;
  const m = band.match(/^(\d+)-(\d+)$/);
  if (!m) return null;
  return Math.round((Number(m[1]) + Number(m[2])) / 2);
}
function parseAgeYears(raw) {
  if (!raw) return null;
  const m = String(raw).match(/(\d{1,3})\s*(?:y(?:ears?|rs?)?)?\b/i);
  if (!m) return null;
  const age = Number(m[1]);
  return isPlausibleAge(age) ? age : null;
}
function normalizeSexPrinted(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const low = s.toLowerCase();
  if (low === "m" || low === "male") return "Male";
  if (low === "f" || low === "female") return "Female";
  if (/^[a-z][a-z\s-]{0,19}$/i.test(s)) {
    return s.replace(/\b([a-z])/g, (_, c) => c.toUpperCase());
  }
  return null;
}
var AGE_SEX_COMBINED = /\bage\s*[/&]\s*(?:sex|gender)\b\s*[:\-]?\s*(\d{1,3})\s*(?:y(?:ears?|rs?)?)?\s*[/,|]?\s*(male|female|m|f|other|[a-z]{3,20})?/i;
var AGE_SEX_COMPACT = /\b(\d{1,3})\s*y(?:ears?|rs?)?\s*[/]\s*(male|female|m|f)\b/i;
var AGE_LABEL = /\bage\b\s*[:\-]?\s*(\d{1,3})\s*(?:y(?:ears?|rs?)?)?\b/i;
var SEX_LABEL = /\b(?:sex|gender)\b\s*[:\-]?\s*(male|female|m|f|other)\b/i;
function extractAgeSex(rawText) {
  if (!rawText) return { ageBand: null, sex: null };
  let ageNum = null;
  let sexRaw = null;
  const combined = AGE_SEX_COMBINED.exec(rawText);
  if (combined) {
    ageNum = parseAgeYears(combined[1]);
    if (combined[2]) sexRaw = combined[2];
  }
  if (ageNum === null || sexRaw === null) {
    const compact = AGE_SEX_COMPACT.exec(rawText);
    if (compact) {
      if (ageNum === null) ageNum = parseAgeYears(compact[1]);
      if (sexRaw === null) sexRaw = compact[2];
    }
  }
  if (ageNum === null) {
    const a = AGE_LABEL.exec(rawText);
    if (a) ageNum = parseAgeYears(a[1]);
  }
  if (sexRaw === null) {
    const sx = SEX_LABEL.exec(rawText);
    if (sx) sexRaw = sx[1];
  }
  return {
    ageBand: ageNum === null ? null : ageToBand(ageNum),
    sex: normalizeSexPrinted(sexRaw)
  };
}
var NAME_STOP = /\b(age|sex|gender|dob|d\.o\.b|date|ref(?:erence|erring|\.)?|reg|uhid|mrn|mr\.?\s*no|id\b|lab\b|sample|collected|reported|received|phone|mobile|contact|e-?mail|address|year|yrs|male|female|visit|bill|barcode|patient)\b/i;
var HONORIFIC = /^\s*(mr|mrs|ms|miss|mast(?:er)?|dr|smt|shri|sri|kum|baby of|b\/o|w\/o|s\/o|d\/o|c\/o)\.?\s+/i;
var NAME_SHAPE = /^[A-Za-zÀ-ɏऀ-ॿ][A-Za-z.'\-À-ɏऀ-ॿ\s]{1,47}$/;
function cleanName(rawValue) {
  let s = (rawValue ?? "").replace(/^[\s:\-–—|]+/, "").trim();
  const stop = NAME_STOP.exec(s);
  if (stop && stop.index > 0) s = s.slice(0, stop.index).trim();
  else if (stop && stop.index === 0) return null;
  for (let i = 0; i < 3; i++) {
    const before = s;
    s = s.replace(HONORIFIC, "").trim();
    if (s === before) break;
  }
  s = s.replace(/[\s.]+$/, "").replace(/\s{2,}/g, " ").trim();
  if (s.length < 2 || s.length > 48) return null;
  if (!NAME_SHAPE.test(s)) return null;
  const words = s.split(/\s+/);
  if (words.length > 5) return null;
  if (LAB_KEYWORDS.test(s)) return null;
  if (KNOWN_LABS.some((l) => s.toLowerCase() === l.toLowerCase())) return null;
  return titleCaseIfShouty(s);
}
function valueAfterLabel(line, label) {
  const m = label.exec(line);
  if (!m) return null;
  return line.slice(m.index + m[0].length);
}
var PATIENT_LABEL = /patient(?:'s|s)?\s*name|name\s*of\s*(?:the\s*)?patient|\bpt\.?\s*name\b/i;
var BARE_NAME_LABEL = /\bname\b/i;
var NON_PATIENT_NAME_PREFIX = /(?:doctor|dr\.?|referring|referred\s*by|referred|ref\.?\s*by|consultant|physician|husband|father|mother|guardian|spouse|lab|laboratory|diagnostics?|pathology|collected\s*by)\s*$/i;
function extractPatientName(rawText) {
  if (!rawText) return null;
  const lines = rawText.split(/\r?\n/);
  for (const line of lines) {
    const value = valueAfterLabel(line, PATIENT_LABEL);
    if (value !== null) {
      const name = cleanName(value);
      if (name) return name;
    }
  }
  for (const line of lines.slice(0, 20)) {
    const m = BARE_NAME_LABEL.exec(line);
    if (!m) continue;
    if (NON_PATIENT_NAME_PREFIX.test(line.slice(0, m.index))) continue;
    const name = cleanName(line.slice(m.index + m[0].length));
    if (name) return name;
  }
  return null;
}
function titleCaseIfShouty(s) {
  if (s === s.toUpperCase()) {
    return s.toLowerCase().replace(/\b([a-z])/g, (_, c) => c.toUpperCase());
  }
  return s;
}

// lib/results/unit.ts
var BAND_WORDS = /* @__PURE__ */ new Set([
  "low",
  "high",
  "normal",
  "desirable",
  "undesirable",
  "borderline",
  "optimal",
  "moderate",
  "target",
  "risk",
  "very",
  "above",
  "below",
  "reduced",
  "increased",
  "elevated",
  "deficiency",
  "deficient",
  "sufficiency",
  "sufficient",
  "insufficiency",
  "insufficient",
  "adequate",
  "inadequate",
  "severe",
  "mild"
]);
function sanitizeUnit(unit) {
  const s = (unit ?? "").trim();
  if (!s) return "";
  const tokens = s.split(/\s+/);
  while (tokens.length > 0) {
    const bare = tokens[tokens.length - 1].toLowerCase().replace(/[^a-z]/g, "");
    if (bare && BAND_WORDS.has(bare)) {
      tokens.pop();
    } else {
      break;
    }
  }
  return tokens.join(" ").trim();
}

// lib/pipeline/extract.ts
var LOW_CONFIDENCE = 0.6;
function parseNumeric(raw) {
  if (raw == null) return null;
  let s = String(raw).trim();
  if (!s) return null;
  s = s.replace(/[<>≤≥]/g, "").replace(/,/g, "").trim();
  const m = s.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
  if (!m) return null;
  const n = Number.parseFloat(m[0]);
  return Number.isFinite(n) ? n : null;
}
var TARGET_BAND_KEYWORDS = ["low risk", "desirable", "optimal", "target", "normal"];
var BAND_KEYWORDS = [
  "desirable",
  "optimal",
  "target",
  "normal",
  "low risk",
  "high risk",
  "borderline",
  "moderate",
  "above",
  "below",
  "very high",
  "very low",
  "high",
  "low",
  "elevated",
  "deficiency",
  "deficient",
  "sufficient",
  "insufficient",
  "undesirable",
  "severe",
  "mild",
  "risk"
];
function normalizeRangeText(s) {
  return s.replace(/\s+to\s+/gi, " - ").replace(/[–—]/g, "-").replace(/>\s*\/\s*=/g, ">=").replace(/<\s*\/\s*=/g, "<=").replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/(\d)\s*-\s*(\d)/g, "$1 - $2");
}
var INTERP_MARKER_RE = /interpretation of results|result[s]?\b.*\binterpretation/i;
function wordIndex(hay, needle) {
  const re = new RegExp("\\b" + needle.replace(/\s+/g, "\\s+") + "\\b", "i");
  const m = re.exec(hay);
  return m ? m.index : -1;
}
function parseBound(text) {
  const t = text.trim();
  const lt = /<\s*=?\s*(-?\d+(?:\.\d+)?)/.exec(t);
  const gt = />\s*=?\s*(-?\d+(?:\.\d+)?)/.exec(t);
  const rng = /(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)/.exec(t);
  const cands = [];
  if (lt) cands.push([lt.index, { high: Number.parseFloat(lt[1]) }]);
  if (gt) cands.push([gt.index, { low: Number.parseFloat(gt[1]) }]);
  if (rng) cands.push([rng.index, { low: Number.parseFloat(rng[1]), high: Number.parseFloat(rng[2]) }]);
  if (cands.length === 0) return {};
  cands.sort((a, b) => a[0] - b[0]);
  return cands[0][1];
}
function parseRange(raw) {
  if (raw == null) return {};
  const s0 = String(raw).trim();
  if (!s0) return {};
  let s = normalizeRangeText(s0);
  const interpAt = s.search(INTERP_MARKER_RE);
  if (interpAt >= 0) s = s.slice(0, interpAt).trim();
  if (!s) return {};
  const lower = s.toLowerCase();
  for (const kw of TARGET_BAND_KEYWORDS) {
    let searchFrom = 0;
    for (; ; ) {
      const rel = wordIndex(lower.slice(searchFrom), kw);
      if (rel < 0) break;
      const idx = searchFrom + rel;
      const before = lower.slice(Math.max(0, idx - 8), idx);
      if (/(above|below|non|un)\s*-?\s*$/.test(before)) {
        searchFrom = idx + kw.length;
        continue;
      }
      let rest = s.slice(idx + kw.length);
      let cut = rest.length;
      for (const bk of BAND_KEYWORDS) {
        const bi = wordIndex(rest.toLowerCase(), bk);
        if (bi > 0 && bi < cut) cut = bi;
      }
      rest = rest.slice(0, cut);
      const b = parseBound(rest);
      return b.low !== void 0 || b.high !== void 0 ? b : {};
    }
  }
  const isBanded = BAND_KEYWORDS.some((bk) => wordIndex(lower, bk) >= 0);
  if (isBanded) return {};
  const stripped = s.replace(/^[^0-9<>\-]*?:\s*/, "");
  return parseBound(stripped || s);
}
function resolveColumns(headers) {
  const map = { name: -1, value: -1, unit: -1, range: -1 };
  headers.forEach((h, i) => {
    const n = (h ?? "").toLowerCase();
    if (map.name < 0 && /(test|param|name|investigation|analyte|examination)/.test(n)) map.name = i;
    else if (map.value < 0 && /(result|value|observ|reading|finding)/.test(n)) map.value = i;
    else if (map.unit < 0 && /unit/.test(n)) map.unit = i;
    else if (map.range < 0 && /(range|reference|interval|normal|bio.?ref)/.test(n)) map.range = i;
  });
  if (map.name < 0) map.name = 0;
  if (map.value < 0) map.value = 1;
  if (map.unit < 0) map.unit = 2;
  if (map.range < 0) map.range = 3;
  return map;
}
function qualityFlags(rawValue, unit, range, confidence) {
  const flags = [];
  if (!Number.isFinite(confidence) || confidence < LOW_CONFIDENCE) flags.push("low_confidence");
  if (!unit) flags.push("missing_unit");
  if (range.low === void 0 && range.high === void 0) flags.push("missing_range");
  if (parseNumeric(rawValue) === null) flags.push("value_not_numeric");
  return flags;
}
var INDIAN_UNIT_CANON = {
  "millions/cumm": "Millions/cumm",
  "million/cumm": "Millions/cumm",
  "mill/cumm": "Millions/cumm",
  "mil/cumm": "Millions/cumm",
  "lakhs/cumm": "Lakhs/cumm",
  "lakh/cumm": "Lakhs/cumm",
  "l/cumm": "Lakhs/cumm",
  "cells/cumm": "cells/cumm",
  "cell/cumm": "cells/cumm",
  "k/cumm": "K/cumm"
};
function normalizeUnit(unit) {
  const collapsed = (unit ?? "").replace(/\s*\/\s*/g, "/").replace(/\s{2,}/g, " ").trim();
  const canon = INDIAN_UNIT_CANON[collapsed.toLowerCase()];
  return canon ?? collapsed;
}
function buildRow(rawName, rawValue, unit, rangeStr, confidence, sourceLocation) {
  const range = parseRange(rangeStr);
  const cleanUnit = sanitizeUnit(normalizeUnit(unit));
  const rangeText = (rangeStr ?? "").trim();
  return {
    rawName: rawName.trim(),
    rawValue: (rawValue ?? "").trim(),
    unit: cleanUnit,
    printedRangeLow: range.low,
    printedRangeHigh: range.high,
    printedRangeText: rangeText || void 0,
    confidence: Number.isFinite(confidence) ? confidence : 0,
    sourceLocation,
    qualityFlags: qualityFlags((rawValue ?? "").trim(), cleanUnit, range, confidence)
  };
}
function extractFromTables(ocr) {
  const rows = [];
  for (const page of ocr.pages) {
    page.tables.forEach((table, t) => {
      const cols = resolveColumns(table.headers);
      table.rows.forEach((cells, r) => {
        const name = cells[cols.name] ?? "";
        if (!name.trim()) return;
        rows.push(
          buildRow(
            name,
            cells[cols.value] ?? "",
            cells[cols.unit] ?? "",
            cells[cols.range] ?? "",
            table.confidence,
            `page:${page.pageNumber}, table:${t}, row:${r}`
          )
        );
      });
    });
  }
  return rows;
}
function extractFromFormFields(ocr) {
  const rows = [];
  for (const page of ocr.pages) {
    for (const field of page.formFields) {
      const name = (field.name ?? "").trim();
      if (!name) continue;
      const rawVal = (field.value ?? "").trim();
      const parenRange = rawVal.match(/\(([^)]*)\)/)?.[1] ?? "";
      const beforeParen = rawVal.replace(/\([^)]*\)/, "").trim();
      const valueMatch = beforeParen.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      const value = valueMatch ? valueMatch[0] : beforeParen;
      const unit = valueMatch ? beforeParen.slice(valueMatch.index + valueMatch[0].length).trim() : "";
      rows.push(
        buildRow(name, value, unit, parenRange, field.confidence, `formField:${name}`)
      );
    }
  }
  return rows;
}
var LINE_RE = /^([A-Za-z][A-Za-z0-9 ()/.\-]{1,50}?)[\s:]+(-?\d+(?:\.\d+)?)\s*([A-Za-zµ%][A-Za-zµ%.0-9^]*(?:\s*\/\s*[A-Za-zµ%.0-9^]+)*)?\s*(.*)$/;
var VALUE_LINE_RE = /^\s*([<>]?\s*=?\s*-?\d+(?:\.\d+)?)\s*([A-Za-zµ%][A-Za-zµ%.0-9^]*(?:\s*\/\s*[A-Za-zµ%.0-9^]+)*)?\s*(.*)$/;
var METHOD_RE = /^\s*method\b/i;
var BAND_LINE_RE = /^\s*(?:low risk|high risk|very high|very low|desirable|optimal|target|normal|borderline|moderate|above|below|elevated|deficien\w*|insufficient|sufficient|undesirable|severe|mild|high|low|risk)\b/i;
var startsWithNumber = (s) => /^\s*[<>]?\s*=?\s*-?\d/.test(s);
var isMethodLine = (s) => METHOD_RE.test(s);
var isInterpMarker = (s) => INTERP_MARKER_RE.test(s);
var isBandLine = (s) => BAND_LINE_RE.test(s);
function isNameLine(s) {
  const t = s.trim();
  return /^[A-Za-z]/.test(t) && !isBandLine(t) && !isMethodLine(t) && !isInterpMarker(t);
}
function joinContinuationLines(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    while (i + 1 < lines.length) {
      const cur = line.trimEnd();
      const next = lines[i + 1];
      const nextTrim = next.trim();
      if (/[/-]$/.test(cur) && /^[A-Za-zµ%]/.test(nextTrim) && !/\d/.test(nextTrim) && !isMethodLine(cur)) {
        line = cur + nextTrim;
        i++;
      } else break;
    }
    out.push(line);
  }
  return out;
}
function assembleRawRecords(rawText) {
  const lines = joinContinuationLines((rawText ?? "").split(/\r?\n/));
  const records = [];
  let cur = null;
  const flush = () => {
    if (cur && cur.name.trim() && cur.value != null) records.push(cur);
    cur = null;
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    if (isMethodLine(line)) return;
    if (cur?.inInterp) {
      if (isNameLine(line)) flush();
      else {
        cur.interp.push(line);
        return;
      }
    }
    if (isInterpMarker(line)) {
      if (cur) {
        cur.inInterp = true;
        cur.interp.push(line);
      }
      return;
    }
    if (isBandLine(line)) {
      if (cur && cur.value != null) cur.rangeParts.push(line);
      return;
    }
    if (LINE_RE.test(line)) {
      flush();
      const m = line.match(LINE_RE);
      cur = {
        name: m[1].trim(),
        value: m[2],
        unit: m[3] ?? "",
        rangeParts: m[4] ? [m[4]] : [],
        interp: [],
        inInterp: false,
        line: i
      };
      return;
    }
    if (startsWithNumber(line)) {
      if (cur && cur.value == null) {
        const vm = line.match(VALUE_LINE_RE);
        if (vm) {
          cur.value = vm[1].replace(/\s+/g, "");
          cur.unit = vm[2] ?? "";
          if (vm[3]?.trim()) cur.rangeParts.push(vm[3].trim());
        } else {
          cur.rangeParts.push(line);
        }
      } else if (cur && cur.value != null) {
        cur.rangeParts.push(line);
      }
      return;
    }
    flush();
    cur = { name: line, value: null, unit: "", rangeParts: [], interp: [], inInterp: false, line: i };
  });
  flush();
  return records;
}
function extractFromRawText(ocr) {
  return assembleRawRecords(ocr.rawText ?? "").map((rec) => {
    const row = buildRow(
      rec.name,
      rec.value ?? "",
      rec.unit,
      rec.rangeParts.join(" "),
      ocr.avgConfidence,
      `rawText:line:${rec.line}`
    );
    const interpRows = rec.interp.filter((l) => !INTERP_MARKER_RE.test(l));
    if (interpRows.length) {
      row.printedRangeText = [row.printedRangeText, ...interpRows].filter((s) => s && s.trim()).join(" \xB7 ");
    }
    return row;
  });
}
function extractCandidateRows(ocrResult) {
  if (!ocrResult || !Array.isArray(ocrResult.pages)) return [];
  let rows = extractFromTables(ocrResult);
  if (rows.length === 0) rows = extractFromFormFields(ocrResult);
  if (rows.length === 0) rows = extractFromRawText(ocrResult);
  return rows;
}

// lib/ai/providers/gemini.ts
import { GoogleGenerativeAI } from "npm:@google/generative-ai@0.24.1";
var MODEL_IDS = {
  flash: "gemini-flash-latest",
  pro: "gemini-pro-latest"
};
var RETRIABLE = /\b(429|500|503)\b|overloaded|unavailable|rate.?limit|quota/i;
var TRANSPORT_FAILURE = /\b(401|403|408|409|429|500|502|503|504)\b|quota|rate.?limit|exhaust|resource.?exhausted|unauthenticated|unauthorized|permission.?denied|forbidden|invalid.?api.?key|api.?key.?not.?valid|expired|overloaded|unavailable|service.?unavailable|internal error|timeout|timed.?out|deadline|network|fetch failed|socket|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN/i;
var BACKOFF_MS = [1e3, 2e3];
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function readEnv(name) {
  const fromProcess = typeof process !== "undefined" && process.env ? process.env[name] : void 0;
  if (fromProcess) return fromProcess;
  const deno = globalThis.Deno;
  try {
    return deno?.env?.get?.(name) ?? void 0;
  } catch {
    return void 0;
  }
}
function isTransportFailure(err) {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : String(err ?? "");
  return TRANSPORT_FAILURE.test(msg);
}
var FAILOVER_PREFIX = "[gemini][FAILOVER]";
async function callWithKeyFailover(attempt, label) {
  const primary = readEnv("GEMINI_API_KEY");
  const fallback = readEnv("GEMINI_API_KEY_FALLBACK");
  if (!primary) {
    throw new Error("Gemini not configured \u2014 add GEMINI_API_KEY to .dev.vars");
  }
  try {
    return { value: await attempt(primary, "primary"), keyUsed: "primary" };
  } catch (err) {
    if (!fallback || !isTransportFailure(err)) throw err;
    console.error(
      `${FAILOVER_PREFIX} ${label}: primary key hit a transport failure; retrying once on the fallback key. cause=${err?.message ?? "unknown"}`
    );
    try {
      const value = await attempt(fallback, "fallback");
      console.error(
        `${FAILOVER_PREFIX} ${label}: fallback key SERVED the request \u2014 the primary GEMINI_API_KEY project may be revoked, rate-limited, or down.`
      );
      return { value, keyUsed: "fallback" };
    } catch (err2) {
      console.error(
        `${FAILOVER_PREFIX} ${label}: BOTH keys failed. primary=${err?.message ?? "unknown"} | fallback=${err2?.message ?? "unknown"}`
      );
      throw err2;
    }
  }
}
var realSystemInvoke = async (key, system, user, model) => {
  const genAI = new GoogleGenerativeAI(key);
  let lastErr;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const client = genAI.getGenerativeModel({
        model: MODEL_IDS[model],
        systemInstruction: system,
        generationConfig: { responseMimeType: "application/json" }
      });
      const result = await client.generateContent(user);
      const usage = result.response.usageMetadata;
      return {
        text: result.response.text(),
        tokensIn: usage?.promptTokenCount ?? 0,
        tokensOut: usage?.candidatesTokenCount ?? 0
      };
    } catch (err) {
      lastErr = err;
      const msg = err?.message ?? "";
      if (attempt < BACKOFF_MS.length && RETRIABLE.test(msg)) {
        console.warn(`[gemini] retry ${attempt + 1} for model=${model}`);
        await sleep(BACKOFF_MS[attempt]);
        continue;
      }
      break;
    }
  }
  throw new Error(
    `gemini-${model} failed: ${lastErr?.message ?? "unknown error"}`
  );
};
async function callGeminiWithSystem(system, user, model, invoke = realSystemInvoke) {
  const { value, keyUsed } = await callWithKeyFailover(
    (key) => invoke(key, system, user, model),
    `analysis:${model}`
  );
  return { ...value, keyUsed };
}
var realVisionInvoke = async (key, system, imageBytes, mimeType, model) => {
  const genAI = new GoogleGenerativeAI(key);
  const base64 = Buffer.from(imageBytes).toString("base64");
  const parts = [
    { inlineData: { data: base64, mimeType } },
    { text: "Transcribe this lab report as JSON per your instructions." }
  ];
  let lastErr;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const client = genAI.getGenerativeModel({
        model: MODEL_IDS[model],
        systemInstruction: system,
        generationConfig: { responseMimeType: "application/json" }
      });
      const result = await client.generateContent(parts);
      const usage = result.response.usageMetadata;
      return {
        text: result.response.text(),
        tokensIn: usage?.promptTokenCount ?? 0,
        tokensOut: usage?.candidatesTokenCount ?? 0
      };
    } catch (err) {
      lastErr = err;
      const msg = err?.message ?? "";
      if (attempt < BACKOFF_MS.length && RETRIABLE.test(msg)) {
        console.warn(`[gemini] vision retry ${attempt + 1} for model=${model}`);
        await sleep(BACKOFF_MS[attempt]);
        continue;
      }
      break;
    }
  }
  throw new Error(
    `gemini-${model} vision failed: ${lastErr?.message ?? "unknown error"}`
  );
};
async function callGeminiVision(system, imageBytes, mimeType, model, invoke = realVisionInvoke) {
  const { value } = await callWithKeyFailover(
    (key) => invoke(key, system, imageBytes, mimeType, model),
    `vision:${model}`
  );
  return value;
}

// supabase/functions/_shared/vision-extract.ts
var VisionExtractError = class extends Error {
  constructor(reason) {
    super(`vision_extract_failed:${reason}`);
    this.reason = reason;
    this.name = "VisionExtractError";
  }
};
var VISION_SYSTEM_PROMPT = `You are a precise OCR transcriber for a printed medical lab report. You TRANSCRIBE the numbers exactly as printed. You NEVER interpret them.

Return ONLY a JSON object of this exact shape:
{
  "rows": [
    { "name": string, "value": string, "unit": string|null, "reference_range": string|null, "unreadable": boolean }
  ],
  "report_date": string|null,
  "lab_name": string|null,
  "patient_name": string|null,
  "age": string|null,
  "sex": string|null
}

Rules:
- Transcribe every result value EXACTLY as printed. Never round, never convert to another unit, never infer a missing digit. Keep any "<" or ">" prefix exactly as printed.
- If you cannot read a value confidently, set "unreadable": true for that row and leave "value" as your best partial reading or an empty string. NEVER guess a value.
- Transcribe the printed reference range exactly as printed (e.g. "13.0-17.0", "< 5.7"), or null if none is printed.
- Read the CURRENT-VISIT result column ONLY. If the report has previous-visit or historical columns (older dates), IGNORE them. If it is ambiguous which column is current, OMIT that value rather than attributing an old one to today.
- "report_date" is the sample-drawn/collection date if printed, else the report date, else null.
- "lab_name" is the laboratory's business name, or null.
- "patient_name" is the person the report is for, or null if not printed.
- "age" is the patient's printed age exactly as printed (e.g. "46 years", "46 Y"), or null if not printed.
- "sex" is the patient's printed sex/gender exactly as printed (e.g. "Male", "M", "Female"), or null if not printed.
- NEVER say whether a value is high, low, normal or abnormal. NEVER add commentary, analysis, notes or interpretation of any kind. Output the JSON object and nothing else.`;
var INTERPRETATION_RE = /\bthis (value |result )?is\b|\bis (high|low|elevated|raised|decreased|increased|normal|abnormal|deficient)\b|\b(above|below|within|outside|out of|beyond)\s+(the\s+)?(normal|reference|range)\b|\b(suggest|indicat|consistent with|points to|deficien|elevated|abnormal)/i;
function stripFence(text) {
  return text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
}
function asStringOrNull(v) {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length ? t : null;
}
function parseVisionResponse(text) {
  let raw;
  try {
    raw = JSON.parse(stripFence(text ?? ""));
  } catch {
    return { ok: false, reason: "malformed_json" };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "not_an_object" };
  }
  const obj = raw;
  if (!Array.isArray(obj.rows)) {
    return { ok: false, reason: "missing_rows" };
  }
  const rows = [];
  let readableCount = 0;
  for (const r of obj.rows) {
    if (!r || typeof r !== "object") continue;
    const name = asStringOrNull(r.name);
    const value = typeof r.value === "string" ? r.value.trim() : r.value == null ? "" : String(r.value);
    const unit = asStringOrNull(r.unit);
    const rangeStr = asStringOrNull(r.reference_range);
    const unreadable = r.unreadable === true;
    if (!name && value) return { ok: false, reason: "value_without_name" };
    if (!name) continue;
    const scan = `${name} ${value} ${unit ?? ""} ${rangeStr ?? ""}`;
    if (INTERPRETATION_RE.test(scan)) {
      return { ok: false, reason: "interpretation_detected" };
    }
    if (!unreadable) {
      if (parseNumeric(value) === null) {
        return { ok: false, reason: "non_numeric_value" };
      }
      readableCount++;
    }
    const range = parseRange(rangeStr);
    const cleanUnit = unit ? sanitizeUnit(normalizeUnit(unit)) || null : null;
    rows.push({
      rawName: name,
      rawValue: value,
      unit: cleanUnit,
      printedRangeLow: range.low ?? null,
      printedRangeHigh: range.high ?? null,
      printedRangeText: (rangeStr ?? "").trim() || null,
      unreadable
    });
  }
  if (rows.length === 0 || readableCount === 0) {
    return { ok: false, reason: "empty_extraction" };
  }
  return {
    ok: true,
    value: {
      rows,
      reportDate: asStringOrNull(obj.report_date),
      labName: asStringOrNull(obj.lab_name),
      patientName: asStringOrNull(obj.patient_name),
      age: asStringOrNull(obj.age),
      sex: asStringOrNull(obj.sex)
    }
  };
}
var defaultVisionCall = async (system, bytes, mimeType) => {
  try {
    const r = await callGeminiVision(system, bytes, mimeType, "flash");
    return { ...r, model: "gemini-flash" };
  } catch {
    const r = await callGeminiVision(system, bytes, mimeType, "pro");
    return { ...r, model: "gemini-pro" };
  }
};
async function extractFromImage(bytes, mimeType, opts = {}) {
  const call = opts.call ?? defaultVisionCall;
  let tokensIn = 0;
  let tokensOut = 0;
  let modelUsed = "";
  let lastReason = "unknown";
  for (let attempt = 0; attempt < 2; attempt++) {
    const system = attempt === 0 ? VISION_SYSTEM_PROMPT : `${VISION_SYSTEM_PROMPT}

Your previous response was rejected (${lastReason}). Respond again with ONLY the JSON object described. Transcribe values exactly as printed, flag anything unreadable with "unreadable": true, and add NO interpretation.`;
    let text;
    try {
      const r = await call(system, bytes, mimeType);
      text = r.text;
      tokensIn += r.tokensIn;
      tokensOut += r.tokensOut;
      modelUsed = r.model;
    } catch (err) {
      throw new VisionExtractError(`model_error:${err?.message ?? "unknown"}`);
    }
    const parsed = parseVisionResponse(text);
    if (parsed.ok) {
      return {
        ...parsed.value,
        usage: { tokensIn, tokensOut, model: modelUsed }
      };
    }
    lastReason = parsed.reason;
  }
  throw new VisionExtractError(lastReason);
}

// lib/pipeline/scrub.ts
var REDACT = "[redacted]";
var PATTERNS = [
  // Emails
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi,
  // URLs
  /\b(?:https?:\/\/|www\.)[^\s]+/gi,
  // Aadhaar-like: 12 digits, optionally grouped 4-4-4
  /\b\d{4}\s?\d{4}\s?\d{4}\b/g,
  // PAN-like: AAAAA9999A
  /\b[A-Z]{5}\d{4}[A-Z]\b/g,
  // Phones: +country and/or Indian 10-digit (6-9 lead), common separators
  /(?:\+?\d{1,3}[\s-]?)?(?:\(\d{2,4}\)[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g,
  /\+\d{1,3}[\s-]?\d{6,12}\b/g,
  // Dates of birth: dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd, dd.mm.yyyy
  /\b(?:\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}|\d{4}[/.\-]\d{1,2}[/.\-]\d{1,2})\b/g,
  // Honorific + Name (Latin and/or Devanagari), up to 3 name words
  /\b(?:Dr|Mr|Mrs|Ms|Miss|Shri|Smt|Prof)\.?(?:\s+(?:[A-Z][a-zA-Z]+|[ऀ-ॿ]+)){1,3}/g
];
var ADDRESS_LINE = /^.*(?:\b\d{6}\b|\bpin\b|\bpincode\b|\broad\b|\bstreet\b|\bnagar\b|\bcolony\b|\bsector\b|\bapt\b|\bapartment\b|\bfloor\b|\bblock\b).*$/gim;
function stripZones(text, opts) {
  if (!opts.headerLines && !opts.footerLines) return { text, removed: 0 };
  const lines = text.split("\n");
  const header = Math.max(0, opts.headerLines ?? 0);
  const footer = Math.max(0, opts.footerLines ?? 0);
  const start = Math.min(header, lines.length);
  const end = Math.max(start, lines.length - footer);
  const removed = start + (lines.length - end);
  return { text: lines.slice(start, end).join("\n"), removed };
}
function scrubNarrative(text, opts = {}) {
  if (!text) return { clean: "", removedCount: 0 };
  let removedCount = 0;
  const zoned = stripZones(text, opts);
  let clean = zoned.text;
  removedCount += zoned.removed;
  clean = clean.replace(ADDRESS_LINE, () => {
    removedCount += 1;
    return REDACT;
  });
  for (const pattern of PATTERNS) {
    clean = clean.replace(pattern, () => {
      removedCount += 1;
      return REDACT;
    });
  }
  return { clean, removedCount };
}

// lib/pipeline/structured-extract.ts
import { GoogleGenerativeAI as GoogleGenerativeAI2 } from "npm:@google/generative-ai@0.24.1";

// lib/pipeline/extraction-schema.ts
var EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    parameters: {
      type: "array",
      items: {
        type: "object",
        properties: {
          // ---- IDENTITY (emitted first) ----
          name: {
            type: "string",
            description: "The test name exactly as printed. NOT the lab name, NOT a section heading, NOT a method name."
          },
          // ---- EVIDENCE (emitted second — grounds everything below) ----
          sourceText: {
            type: "string",
            description: "The exact contiguous text from the document that contains this parameter's name, value, unit and range. Copy it verbatim. Do not paraphrase or reformat."
          },
          // ---- DERIVED (emitted last, grounded in sourceText) ----
          resultType: {
            type: "string",
            enum: ["numeric", "qualitative"],
            description: "numeric = a measured number. qualitative = a text result such as Negative, Positive, Reactive, Non-Reactive, Not Detected, Absent, Present, Trace, Normal, Abnormal, Nil, Clear, Turbid."
          },
          value: {
            type: "number",
            nullable: true,
            description: "The number, when resultType is numeric. Null when qualitative."
          },
          valueText: {
            type: "string",
            nullable: true,
            description: "The result exactly as printed, when resultType is qualitative (e.g. 'Negative', 'Not Detected'). Also set for numerics printed with an operator such as '<0.10' or '>1000' \u2014 store the full string here AND the number in value."
          },
          valueOperator: {
            type: "string",
            enum: ["none", "lessThan", "greaterThan"],
            description: "'<0.10' \u2192 lessThan with value 0.10. '>1000' \u2192 greaterThan with value 1000. Otherwise 'none'. Below/above detection limits are common and must never be stored as a plain number."
          },
          unit: { type: "string", nullable: true },
          refLow: { type: "number", nullable: true },
          refHigh: { type: "number", nullable: true },
          refText: {
            type: "string",
            nullable: true,
            description: "The full reference range text as printed, including every named band if the lab prints bands."
          },
          confidence: {
            type: "string",
            enum: ["high", "medium", "low"]
          }
        },
        required: [
          "name",
          "sourceText",
          "resultType",
          "value",
          "valueText",
          "valueOperator",
          "unit",
          "refLow",
          "refHigh",
          "refText",
          "confidence"
        ],
        propertyOrdering: [
          "name",
          "sourceText",
          "resultType",
          "value",
          "valueText",
          "valueOperator",
          "unit",
          "refLow",
          "refHigh",
          "refText",
          "confidence"
        ]
      }
    }
  },
  required: ["parameters"]
};

// lib/pipeline/structured-extract.ts
var MODEL_IDS2 = { flash: "gemini-flash-latest", pro: "gemini-pro-latest" };
var BACKOFF_MS2 = [500, 1e3, 2e3];
var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
var SYSTEM_PROMPT = `You extract lab test results from a medical report.

WHAT COUNTS AS A PARAMETER:
A parameter is a measured test with a numeric result. Examples:
Haemoglobin, Total Cholesterol, TSH, Vitamin D (25-OH).

WHAT IS NOT A PARAMETER \u2014 never emit these as rows:
- The laboratory's name or brand (e.g. "1mg", "TATA 1mg", "Medplus", "SRL", "Dr Lal PathLabs", "Thyrocare", "Apollo")
- A method name (e.g. "HPLC", "Hexokinase", "Enzymatic", "HD focussed DC Detection")
- A panel or section heading (e.g. "LIPID PROFILE", "COMPLETE BLOOD COUNT", "Interpretation of Results")
- A page header, footer, address, phone number or accreditation mark
- Anything without a numeric result

REFERENCE RANGES \u2014 read what the lab printed:
Labs print ranges in many shapes. All of these are valid ranges and you must parse the TARGET (healthy/normal/desirable) band:

  "3.5 - 8.5"                          \u2192 refLow 3.5,  refHigh 8.5
  "1.5-4.0"                            \u2192 refLow 1.5,  refHigh 4.0
  "70-100"                             \u2192 refLow 70,   refHigh 100
  "< 200"                              \u2192 refLow null, refHigh 200
  ">= 40"                              \u2192 refLow 40,   refHigh null
  ">/= 240"                            \u2192 refLow 240,  refHigh null
  "200\u2013239" (en-dash)                  \u2192 refLow 200,  refHigh 239
  "Deficiency:< 20, Insufficiency:20-29,
   Sufficiency:30 - 100,
   Toxicity possible:> 100"            \u2192 refLow 30,   refHigh 100 (Sufficiency is the target)
  "Low (desirable): < 200,
   Moderate: 200-239, High: >= 240"    \u2192 refLow null, refHigh 200 (desirable is the target)
  "Normal: <150, Borderline: 150-199"  \u2192 refLow null, refHigh 150

The target band is the one labelled: normal, desirable, sufficiency, optimal, low risk, target, or reference. When a lab prints several named bands, put the FULL band text in refText and the TARGET band's numbers in refLow/refHigh.

A PLAIN two-number range "A - B" (or "A-B") always yields refLow A AND refHigh B \u2014 including when A is 0. Do NOT drop the lower bound:
  "0-5.7"                              \u2192 refLow 0,    refHigh 5.7
  "0 - 40"                             \u2192 refLow 0,    refHigh 40

QUALITATIVE RESULTS \u2014 many tests are not numbers:
Urine tests, serology, microbiology and several panels report text results. Set resultType "qualitative", value null, and put the printed result in valueText. Examples you will encounter:
  "HIV I & II  Non-Reactive"     \u2192 qualitative, valueText "Non-Reactive"
  "Urine Protein  Nil"           \u2192 qualitative, valueText "Nil"
  "Blood Group  B Positive"      \u2192 qualitative, valueText "B Positive"
  "Dengue NS1  Negative"         \u2192 qualitative, valueText "Negative"
  "Urine Appearance  Clear"      \u2192 qualitative, valueText "Clear"
Never coerce a qualitative result into a number. A dropped test is a silent failure the user will notice.

DETECTION-LIMIT VALUES:
Labs print "<0.10", ">1000", "<5" when a result is beyond the instrument's range. Set valueOperator accordingly and store BOTH the number in value and the printed string in valueText:
  "TSH  <0.005 \xB5IU/mL"   \u2192 value 0.005, valueOperator lessThan, valueText "<0.005"
  "D-Dimer  >10000 ng/mL" \u2192 value 10000, valueOperator greaterThan, valueText ">10000"
A "<0.005" stored as plain 0.005 is a clinically material error.

NUMBER FORMATTING:
Indian reports may print thousands separators ("1,50,000" or "150,000"). Parse the numeric value correctly (150000). Decimal commas do not occur in Indian lab reports \u2014 a comma is always a separator, never a decimal point.

REPEATED PARAMETERS:
A report may print the same test twice \u2014 a summary page and a detail page, or a genuine repeat test at a different time. Emit BOTH rows with their own sourceText. Deduplication happens downstream in code, not here.

WHEN THERE IS NO RANGE:
If the lab printed no reference range for a parameter, set refLow null, refHigh null and refText null. Never supply a range from your own knowledge. A missing range is correct and safe; an invented one is a serious error.

UNITS:
Copy the unit as printed, joining it if the lab split it across lines ("Millions/" + "cumm" \u2192 "Millions/cumm"). Indian units such as Lakhs/cumm and Millions/cumm are valid \u2014 do not convert them.

sourceText:
For every row, copy the exact contiguous span of the document that contains that parameter. It must appear verbatim in the input. This is how the system verifies you did not invent anything.

confidence:
"high"   \u2014 name, value and range all unambiguous
"medium" \u2014 value clear, range ambiguous or absent
"low"    \u2014 you are unsure this is a parameter at all`;
var realStructuredInvoke = async (key, system, documentText, model) => {
  const genAI = new GoogleGenerativeAI2(key);
  const client = genAI.getGenerativeModel({
    model: MODEL_IDS2[model],
    systemInstruction: system,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: EXTRACTION_SCHEMA
    }
  });
  const result = await client.generateContent(documentText);
  const usage = result.response.usageMetadata;
  return {
    text: result.response.text(),
    tokensIn: usage?.promptTokenCount ?? 0,
    tokensOut: usage?.candidatesTokenCount ?? 0
  };
};
function parseRows(text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.parameters)) {
    throw new Error("response has no parameters array");
  }
  return parsed.parameters;
}
async function structuredExtract(documentText, invoke = realStructuredInvoke, model = "flash") {
  if (!documentText || !documentText.trim()) return [];
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { value, keyUsed } = await callWithKeyFailover(
        (key) => invoke(key, SYSTEM_PROMPT, documentText, model),
        `extract2:${model}`
      );
      const rows = parseRows(value.text);
      console.log(
        `[extract2] rows=${rows.length} tokensIn=${value.tokensIn} tokensOut=${value.tokensOut} key=${keyUsed} attempt=${attempt + 1}`
      );
      return rows;
    } catch (err) {
      lastErr = err;
      console.error(`[extract2] attempt ${attempt + 1} failed: ${err?.message ?? "unknown"}`);
      if (attempt < BACKOFF_MS2.length - 1) await sleep2(BACKOFF_MS2[attempt]);
    }
  }
  console.error(
    `[extract2] all 3 attempts failed \u2014 falling through to Layer 4 (regex). cause=${lastErr?.message ?? "unknown"}`
  );
  return null;
}

// lib/pipeline/evidence-validator.ts
function normWs(s) {
  return (s ?? "").replace(/\s+/g, " ").trim();
}
function numberTokens(text) {
  const noCommas = (text ?? "").replace(/(\d),(?=\d)/g, "$1");
  const spaced = noCommas.replace(/(\d)\s*-\s*(\d)/g, "$1 $2");
  const out = [];
  for (const m of spaced.matchAll(/-?\d+(?:\.\d+)?/g)) {
    const n = Number.parseFloat(m[0]);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}
function numberPresent(value, text) {
  return numberTokens(text).some((t) => Math.abs(t - value) <= 1e-9 * Math.max(1, Math.abs(value)));
}
var BRAND_RE = /\b(1\s?mg|tata|medplus|med\s?plus|srl|dr\.?\s*lal|lal\s*path\w*|thyrocare|apollo|metropolis|agilus|neuberg|vijaya|healthians|redcliffe)\b/i;
var METHOD_RE2 = /^(hplc|hexokinase|enzymatic|clia|elisa|eclia|uricase|photometric|turbidimetric|immunoturbidimetric|colorimetric|nephelometry|spectrophotometry|chemiluminescence|hd\s+focussed|glucose\s+oxidase|ion\s+selective|jaffe|modified\s+jaffe)\b/i;
var PANEL_RE = /^(lipid\s+profile|complete\s+blood\s+count|cbc\b|liver\s+function|kidney\s+function|renal\s+function|thyroid\s+profile|urine\s+routine|interpretation\s+of\s+results|result\s*\(%\))/i;
var FURNITURE_RE = /^(page\s+\d+(\s+of\s+\d+)?|phone|tel|fax|email|e-mail|www\.|https?:)/i;
var PHONE_RE = /^\+?\d[\d\s().-]{6,}$/;
var ACCRED_RE = /\b(nabl|cap\s+accredit\w*|iso\s*\d|accredited)\b/i;
function notAParameterReason(name) {
  const n = normWs(name);
  if (!n) return "empty name";
  if (BRAND_RE.test(n)) return `looks like a lab brand ("${n}")`;
  if (METHOD_RE2.test(n)) return `looks like a method name ("${n}")`;
  if (PANEL_RE.test(n)) return `looks like a panel/section heading ("${n}")`;
  if (FURNITURE_RE.test(n)) return `looks like page furniture ("${n}")`;
  if (PHONE_RE.test(n)) return `looks like a phone/fax number ("${n}")`;
  if (ACCRED_RE.test(n)) return `looks like an accreditation mark ("${n}")`;
  return null;
}
function rejectionReason(row, docNorm) {
  const nameReason = notAParameterReason(row.name);
  if (nameReason) return nameReason;
  const snippet = normWs(row.sourceText);
  if (!snippet) return "empty sourceText";
  if (!docNorm.includes(snippet)) return "sourceText not found verbatim in document (X3)";
  if (row.resultType === "numeric") {
    if (row.value === null || !Number.isFinite(row.value)) {
      return "numeric row with no value";
    }
    if (!numberPresent(row.value, row.sourceText)) {
      return `value ${row.value} does not appear in sourceText (X4 \u2014 hallucination)`;
    }
  }
  const rangeHay = `${row.sourceText} ${row.refText ?? ""}`;
  if (row.refLow !== null && !numberPresent(row.refLow, rangeHay)) {
    return `refLow ${row.refLow} appears in neither sourceText nor refText (invented range)`;
  }
  if (row.refHigh !== null && !numberPresent(row.refHigh, rangeHay)) {
    return `refHigh ${row.refHigh} appears in neither sourceText nor refText (invented range)`;
  }
  return null;
}
function validateEvidence(rows, documentText) {
  const docNorm = normWs(documentText);
  const valid = [];
  const rejected = [];
  for (const row of rows) {
    const reason = rejectionReason(row, docNorm);
    if (reason) {
      rejected.push({ row, reason });
      console.error(`[extract2][reject] name="${normWs(row.name).slice(0, 40)}" reason=${reason}`);
    } else {
      valid.push(row);
    }
  }
  return { valid, rejected };
}

// lib/pipeline/structured-candidates.ts
var CONFIDENCE_SCORE = {
  high: 1,
  medium: 0.8,
  low: 0.5
};
function scrubForExtraction(rawText, patientName) {
  let clean = scrubNarrative(rawText).clean;
  const name = (patientName ?? "").trim();
  if (name.length >= 3) {
    const tokens = [name, ...name.split(/\s+/).filter((t) => t.length >= 3)];
    for (const t of tokens) {
      const re = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      clean = clean.replace(re, "[redacted]");
    }
  }
  return clean;
}
function toCandidateRow(row, index) {
  const unit = sanitizeUnit(normalizeUnit(row.unit ?? ""));
  const rawValue = (row.valueText ?? (row.value !== null ? String(row.value) : "")).trim();
  const low = row.refLow;
  const high = row.refHigh;
  const qualityFlags2 = [];
  if (!unit) qualityFlags2.push("missing_unit");
  if (low == null && high == null) qualityFlags2.push("missing_range");
  if (row.resultType === "qualitative" || row.value === null) qualityFlags2.push("qualitative");
  return {
    rawName: row.name.trim(),
    rawValue,
    unit,
    printedRangeLow: low == null ? void 0 : low,
    printedRangeHigh: high == null ? void 0 : high,
    printedRangeText: (row.refText ?? "").trim() || void 0,
    confidence: CONFIDENCE_SCORE[row.confidence] ?? 0.7,
    sourceLocation: `structured:${index}`,
    qualityFlags: qualityFlags2
  };
}
async function extractStructuredRows(documentText, invoke) {
  const rows = await structuredExtract(documentText, invoke);
  if (rows === null) return null;
  const { valid } = validateEvidence(rows, documentText);
  if (valid.length === 0) return null;
  return valid.map(toCandidateRow);
}

// lib/pipeline/canonicalize.ts
import { distance } from "npm:fastest-levenshtein@1.0.16";

// supabase/functions/_shared/flagging.ts
var BORDERLINE_FRACTION = 0.05;
function isFiniteNumber(n) {
  return typeof n === "number" && Number.isFinite(n);
}
function computeFlag(value, refLow, refHigh, criticalLow, criticalHigh) {
  if (!isFiniteNumber(value) || !isFiniteNumber(refLow) || !isFiniteNumber(refHigh)) {
    return "unparsed";
  }
  if (refLow > refHigh) {
    return "unparsed";
  }
  if (isFiniteNumber(criticalLow) && value <= criticalLow) return "critical_low";
  if (isFiniteNumber(criticalHigh) && value >= criticalHigh) return "critical_high";
  const lowMargin = Math.abs(refLow) * BORDERLINE_FRACTION;
  const highMargin = Math.abs(refHigh) * BORDERLINE_FRACTION;
  if (value < refLow) {
    return refLow - value <= lowMargin ? "borderline_low" : "low";
  }
  if (value > refHigh) {
    return value - refHigh <= highMargin ? "borderline_high" : "high";
  }
  return "normal";
}

// lib/pipeline/canonicalize.ts
var FUZZY_MAX_DISTANCE = 2;
var FUZZY_MIN_LEN = 4;
function normalize(raw) {
  return (raw ?? "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function eqUnit(a, b) {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}
function num(v) {
  if (v === null || v === void 0) return null;
  const n = typeof v === "number" ? v : Number.parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
}
function flagFromBounds(value, refLow, refHigh, criticalLow = null, criticalHigh = null) {
  if (value === null || !Number.isFinite(value)) return "unparsed";
  const hasLow = refLow !== null && Number.isFinite(refLow);
  const hasHigh = refHigh !== null && Number.isFinite(refHigh);
  if (!hasLow && !hasHigh) return "unparsed";
  if ((refLow ?? 0) === 0 && (refHigh ?? 0) === 0) return "unparsed";
  const lo = hasLow ? refLow : Math.min(value, refHigh);
  const hi = hasHigh ? refHigh : Math.max(value, refLow);
  return computeFlag(
    value,
    lo,
    hi,
    criticalLow ?? void 0,
    criticalHigh ?? void 0
  );
}
function pickRange(ranges, region) {
  if (!ranges.length) return null;
  const order = region === "IN" ? ["icmr", "who", "us", "printed_range"] : ["who", "us", "icmr", "printed_range"];
  const rank = (src) => {
    const i = order.indexOf((src ?? "").toLowerCase());
    return i < 0 ? order.length : i;
  };
  return [...ranges].sort((a, b) => {
    const d = rank(a.source) - rank(b.source);
    if (d !== 0) return d;
    return Number(!!b.verified) - Number(!!a.verified);
  })[0];
}
async function selectAll(supabase, table, columns) {
  const { data, error } = await supabase.from(table).select(columns);
  if (error) {
    console.error(`[canonicalize] load ${table} failed: ${error.message}`);
    return [];
  }
  return data ?? [];
}
async function canonicalizeRows(rows, supabase, region = "GLOBAL") {
  const params = await selectAll(supabase, "parameters", "id, canonical_name, display_name, category, canonical_unit");
  const synonyms = await selectAll(
    supabase,
    "parameter_synonyms",
    "parameter_id, synonym"
  );
  const refRanges = await selectAll(supabase, "reference_ranges", "*");
  const conversions = await selectAll(supabase, "unit_conversions", "*");
  const paramById = /* @__PURE__ */ new Map();
  const canonicalKeys = /* @__PURE__ */ new Map();
  const synonymKeys = /* @__PURE__ */ new Map();
  for (const p of params) {
    paramById.set(p.id, {
      id: p.id,
      canonicalName: p.display_name ?? p.canonical_name,
      category: p.category ?? null,
      canonicalUnit: p.canonical_unit ?? null
    });
    for (const key of [normalize(p.canonical_name), normalize(p.display_name)]) {
      if (key) canonicalKeys.set(key, p.id);
    }
  }
  for (const s of synonyms) {
    const key = normalize(s.synonym);
    if (key && !synonymKeys.has(key)) synonymKeys.set(key, s.parameter_id);
  }
  const rangesByParam = /* @__PURE__ */ new Map();
  for (const r of refRanges) {
    const arr = rangesByParam.get(r.parameter_id) ?? [];
    arr.push(r);
    rangesByParam.set(r.parameter_id, arr);
  }
  const convByParam = /* @__PURE__ */ new Map();
  for (const c of conversions) {
    const arr = convByParam.get(c.parameter_id) ?? [];
    arr.push(c);
    convByParam.set(c.parameter_id, arr);
  }
  const fuzzyKeys = [];
  for (const [key, paramId] of canonicalKeys) if (key.length >= FUZZY_MIN_LEN) fuzzyKeys.push({ key, paramId });
  for (const [key, paramId] of synonymKeys) if (key.length >= FUZZY_MIN_LEN) fuzzyKeys.push({ key, paramId });
  const matches = [];
  for (const row of rows) {
    if (!row?.rawName?.trim()) continue;
    const norm = normalize(row.rawName);
    let paramId = null;
    let matchMethod = "unmatched";
    if (canonicalKeys.has(norm)) {
      paramId = canonicalKeys.get(norm);
      matchMethod = "exact";
    } else if (synonymKeys.has(norm)) {
      paramId = synonymKeys.get(norm);
      matchMethod = "synonym";
    } else if (norm.length >= FUZZY_MIN_LEN) {
      let best = null;
      for (const { key, paramId: pid } of fuzzyKeys) {
        if (Math.abs(key.length - norm.length) > FUZZY_MAX_DISTANCE + 1) continue;
        const d = distance(norm, key);
        if (d <= FUZZY_MAX_DISTANCE && (!best || d < best.d)) best = { paramId: pid, d };
      }
      if (best) {
        paramId = best.paramId;
        matchMethod = "fuzzy";
      }
    }
    const printedValue = parseNumeric(row.rawValue);
    const printedLow = Number.isFinite(row.printedRangeLow) ? row.printedRangeLow : null;
    const printedHigh = Number.isFinite(row.printedRangeHigh) ? row.printedRangeHigh : null;
    if (!paramId) {
      matches.push({
        ...row,
        parameterId: null,
        canonicalName: null,
        category: null,
        canonicalUnit: null,
        conversionFactor: null,
        canonicalValue: printedValue,
        refLow: printedLow,
        refHigh: printedHigh,
        criticalLow: null,
        criticalHigh: null,
        refSource: printedLow !== null || printedHigh !== null ? "printed_range" : "none",
        flag: flagFromBounds(printedValue, printedLow, printedHigh),
        matchMethod: "unmatched"
      });
      continue;
    }
    const param = paramById.get(paramId);
    let conversionFactor = null;
    let canonicalValue = printedValue;
    const rowUnit = (row.unit ?? "").trim();
    if (rowUnit && param.canonicalUnit && !eqUnit(rowUnit, param.canonicalUnit)) {
      const conv = (convByParam.get(paramId) ?? []).find(
        (c) => eqUnit(c.from_unit, rowUnit) && eqUnit(c.to_unit, param.canonicalUnit)
      );
      if (conv && printedValue !== null) {
        conversionFactor = Number(conv.factor);
        canonicalValue = printedValue * conversionFactor;
      }
    }
    const chosen = pickRange(rangesByParam.get(paramId) ?? [], region);
    let refLow;
    let refHigh;
    let criticalLow = null;
    let criticalHigh = null;
    let refSource;
    if (chosen) {
      refLow = num(chosen.low);
      refHigh = num(chosen.high);
      criticalLow = num(chosen.critical_low);
      criticalHigh = num(chosen.critical_high);
      refSource = chosen.source;
    } else if (printedLow !== null || printedHigh !== null) {
      refLow = printedLow;
      refHigh = printedHigh;
      refSource = "printed_range";
    } else {
      refLow = null;
      refHigh = null;
      refSource = "none";
    }
    const flag = flagFromBounds(
      canonicalValue,
      refLow,
      refHigh,
      criticalLow,
      criticalHigh
    );
    matches.push({
      ...row,
      parameterId: paramId,
      canonicalName: param.canonicalName,
      category: param.category,
      canonicalUnit: param.canonicalUnit,
      conversionFactor,
      canonicalValue,
      refLow,
      refHigh,
      criticalLow,
      criticalHigh,
      refSource,
      flag,
      matchMethod
    });
  }
  return matches;
}

// lib/pipeline/dedupe.ts
function normIdentityName(raw) {
  return (raw ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function identityKey(m) {
  if (m.parameterId) return `pid:${m.parameterId}`;
  return `raw:${normIdentityName(m.rawName)}`;
}
function valueKey(v) {
  return v !== null && Number.isFinite(v) ? v.toFixed(6) : "null";
}
function hasUnit(m) {
  return !!(m.unit && String(m.unit).trim());
}
function hasRange(m) {
  return m.refLow !== null || m.refHigh !== null;
}
function conf(m) {
  return Number.isFinite(m.confidence) ? m.confidence : Number.NEGATIVE_INFINITY;
}
var rangeTextLen = (m) => (m.printedRangeText ?? "").trim().length;
function morePreferred(cand, best) {
  if (hasUnit(cand) !== hasUnit(best)) return hasUnit(cand);
  if (hasRange(cand) !== hasRange(best)) return hasRange(cand);
  if (rangeTextLen(cand) !== rangeTextLen(best)) return rangeTextLen(cand) > rangeTextLen(best);
  if (conf(cand) !== conf(best)) return conf(cand) > conf(best);
  const cs = cand.sourceLocation ?? "";
  const bs = best.sourceLocation ?? "";
  if (cs !== bs) return cs < bs;
  return false;
}
function mergeInto(winner, other) {
  const m = { ...winner };
  if (!hasUnit(m) && hasUnit(other)) {
    m.unit = other.unit;
    if (!m.canonicalUnit && other.canonicalUnit) m.canonicalUnit = other.canonicalUnit;
    if (m.conversionFactor === null && other.conversionFactor !== null) {
      m.conversionFactor = other.conversionFactor;
    }
  }
  if (!hasRange(m) && hasRange(other)) {
    m.refLow = other.refLow;
    m.refHigh = other.refHigh;
    m.criticalLow = other.criticalLow;
    m.criticalHigh = other.criticalHigh;
    m.refSource = other.refSource;
  }
  if (rangeTextLen(other) > rangeTextLen(m)) m.printedRangeText = other.printedRangeText;
  if (conf(other) > conf(m)) m.confidence = other.confidence;
  if (Array.isArray(m.qualityFlags) && m.qualityFlags.length) {
    m.qualityFlags = m.qualityFlags.filter(
      (q) => !(q === "missing_unit" && hasUnit(m)) && !(q === "missing_range" && hasRange(m))
    );
  }
  return m;
}
function dedupeMatches(matches) {
  const order = [];
  const buckets = /* @__PURE__ */ new Map();
  for (const row of matches ?? []) {
    if (!row) continue;
    const key = `${identityKey(row)}|${valueKey(row.canonicalValue)}`;
    const existing = buckets.get(key);
    if (!existing) {
      order.push(key);
      buckets.set(key, { ...row });
      continue;
    }
    const winner = morePreferred(row, existing) ? { ...row } : existing;
    const loser = winner === existing ? row : existing;
    buckets.set(key, mergeInto(winner, loser));
  }
  const survivors = order.map((key) => {
    const m = buckets.get(key);
    m.flag = flagFromBounds(m.canonicalValue, m.refLow, m.refHigh, m.criticalLow, m.criticalHigh);
    return m;
  });
  const byIdentity = /* @__PURE__ */ new Map();
  for (const m of survivors) {
    const id = identityKey(m);
    const g = byIdentity.get(id);
    if (g) g.push(m);
    else byIdentity.set(id, [m]);
  }
  for (const group of byIdentity.values()) {
    if (group.length < 2) continue;
    const distinctValues = new Set(group.map((g) => valueKey(g.canonicalValue)));
    if (distinctValues.size < 2) continue;
    for (const m of group) {
      if (!m.qualityFlags.includes("value_mismatch")) {
        m.qualityFlags = [...m.qualityFlags, "value_mismatch"];
      }
    }
  }
  return survivors;
}

// supabase/functions/_shared/document-gate.ts
var SLASH_UNIT_RE = /(mg\/dl|mg\/l|g\/dl|gm\/dl|µg\/dl|ug\/dl|ng\/ml|ng\/dl|pg\/ml|µg\/l|ug\/l|mmol\/l|µmol\/l|umol\/l|miu\/ml|µiu\/ml|uiu\/ml|miu\/l|iu\/l|u\/l|meq\/l|ml\/min|cells\/µl|cells\/ul|million\/µl|million\/ul|lakh[s]?\/µl|lakh[s]?\/ul|\/µl|\/ul|\/hpf|\/cumm|\/cmm)/gi;
var BARE_UNIT_RE = /(\bfl\b|\bpg\b|\bfemtoliters?\b|%)/gi;
var RANGE_DASH_RE = /\d+(?:\.\d+)?\s*[-–—]\s*\d+(?:\.\d+)?/g;
var RANGE_TO_RE = /\d+(?:\.\d+)?\s+to\s+\d+(?:\.\d+)?/gi;
var RANGE_THRESHOLD_RE = /[<>≤≥]\s*\d+(?:\.\d+)?/g;
var RANGE_KEYWORD_RE = /(reference\s*range|reference\s*interval|ref\.?\s*range|normal\s*range|bio\.?\s*ref\.?\s*interval|reference\s*value|normal\s*:|reference\s*:)/gi;
var LAB_VOCAB_RE = /(h[ae]moglobin|h[ae]matocrit|leucocyte|leukocyte|erythrocyte|platelet|cholesterol|triglyceride|glucose|creatinine|bilirubin|albumin|globulin|thyroid|\bt[s]?h\b|\bhba1c\b|\bwbc\b|\brbc\b|\bmcv\b|\bmch\b|\bldl\b|\bhdl\b|serum|plasma|specimen|\bcbc\b|complete blood count|lipid profile|differential count|\bresult\b|\bunits?\b|\bflag\b)/gi;
function countMatches(text, re) {
  const m = text.match(re);
  return m ? m.length : 0;
}
var NUMERIC_TOKEN_RE = /^[<>≤≥]?\d[\d.,:%/–—-]*$/;
function checkLabReportStructure(rawText) {
  const text = (rawText ?? "").trim();
  const tokens = text.length ? text.split(/\s+/) : [];
  if (text.length < 12 || tokens.length < 5) {
    return {
      isLabReport: false,
      confidence: "high",
      signals: [`empty:len=${text.length},tokens=${tokens.length}`]
    };
  }
  const lower = text.toLowerCase();
  const unitCount = countMatches(lower, SLASH_UNIT_RE) + countMatches(lower, BARE_UNIT_RE);
  const rangeCount = countMatches(text, RANGE_DASH_RE) + countMatches(text, RANGE_TO_RE) + countMatches(text, RANGE_THRESHOLD_RE) + countMatches(lower, RANGE_KEYWORD_RE);
  const vocabCount = countMatches(lower, LAB_VOCAB_RE);
  const numericTokens = tokens.filter((t) => NUMERIC_TOKEN_RE.test(t)).length;
  const numericDensity = numericTokens / tokens.length;
  const signals = [
    `units:${unitCount}`,
    `ranges:${rangeCount}`,
    `labVocab:${vocabCount}`,
    `numericDensity:${numericDensity.toFixed(2)}`,
    `tokens:${tokens.length}`
  ];
  const strong = unitCount >= 2 && rangeCount >= 1 || unitCount >= 3 || rangeCount >= 3 && numericDensity >= 0.18;
  if (strong) {
    return { isLabReport: true, confidence: "high", signals };
  }
  const weak = unitCount >= 2 || unitCount >= 1 && rangeCount >= 1 || unitCount >= 1 && numericDensity >= 0.15 || rangeCount >= 2 && numericDensity >= 0.15 && vocabCount >= 1;
  if (weak) {
    return { isLabReport: true, confidence: "low", signals };
  }
  return { isLabReport: false, confidence: "high", signals };
}
function hasImageSignature(bytes) {
  if (!bytes || bytes.length < 4) return false;
  if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return true;
  if (bytes[0] === 255 && bytes[1] === 216) return true;
  if (bytes.length >= 12 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) return true;
  return false;
}
function readImageSize(bytes) {
  if (!bytes || bytes.length < 24) return null;
  if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) {
    const width = bytes[16] << 24 | bytes[17] << 16 | bytes[18] << 8 | bytes[19];
    const height = bytes[20] << 24 | bytes[21] << 16 | bytes[22] << 8 | bytes[23];
    if (width > 0 && height > 0) return { width: width >>> 0, height: height >>> 0 };
    return null;
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 255) {
        i++;
        continue;
      }
      const marker = bytes[i + 1];
      if (marker >= 192 && marker <= 207 && marker !== 196 && marker !== 200 && marker !== 204) {
        const height = bytes[i + 5] << 8 | bytes[i + 6];
        const width = bytes[i + 7] << 8 | bytes[i + 8];
        if (width > 0 && height > 0) return { width, height };
        return null;
      }
      const len = bytes[i + 2] << 8 | bytes[i + 3];
      if (len < 2) return null;
      i += 2 + len;
    }
    return null;
  }
  if (bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) {
    const fourcc = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (fourcc === "VP8X" && bytes.length >= 30) {
      const width = 1 + (bytes[24] | bytes[25] << 8 | bytes[26] << 16);
      const height = 1 + (bytes[27] | bytes[28] << 8 | bytes[29] << 16);
      return { width, height };
    }
    if (fourcc === "VP8 " && bytes.length >= 30) {
      const width = (bytes[27] << 8 | bytes[26]) & 16383;
      const height = (bytes[29] << 8 | bytes[28]) & 16383;
      if (width > 0 && height > 0) return { width, height };
    }
    return null;
  }
  return null;
}
function imageHeuristicGate(bytes, mimeType) {
  const mime = (mimeType ?? "").toLowerCase().split(";")[0].trim();
  const size = readImageSize(bytes);
  if (!size) {
    if (hasImageSignature(bytes) && bytes.length < 1024) {
      return { ok: false, signals: [`dims:unknown`, `bytes:${bytes.length}`, "reject:corrupt"] };
    }
    return { ok: true, signals: ["dims:unknown", `bytes:${bytes?.length ?? 0}`] };
  }
  const { width, height } = size;
  const longEdge = Math.max(width, height);
  const shortEdge = Math.max(1, Math.min(width, height));
  const aspect = longEdge / shortEdge;
  const pixels = width * height;
  const bpp = pixels > 0 ? bytes.length / pixels : 0;
  const signals = [
    `mime:${mime || "?"}`,
    `dims:${width}x${height}`,
    `aspect:${aspect.toFixed(2)}`,
    `bpp:${bpp.toFixed(3)}`
  ];
  if (aspect > 5) {
    return { ok: false, signals: [...signals, "reject:aspect"] };
  }
  if (longEdge < 200) {
    return { ok: false, signals: [...signals, "reject:tiny"] };
  }
  if (pixels > 2e5 && bpp < 0.02) {
    return { ok: false, signals: [...signals, "reject:blank"] };
  }
  return { ok: true, signals };
}

// lib/pdf/metering.ts
function periodMonth(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// supabase/functions/_shared/pii-strip.ts
var REPORT_TYPES = /* @__PURE__ */ new Set([
  "blood",
  "urine",
  "ecg_text",
  "radiology_text"
]);
var CONDITION_ALLOWLIST = /* @__PURE__ */ new Set([
  "diabetes",
  "type 1 diabetes",
  "type 2 diabetes",
  "prediabetes",
  "hypertension",
  "hypothyroidism",
  "hyperthyroidism",
  "high cholesterol",
  "dyslipidemia",
  "anemia",
  "asthma",
  "copd",
  "chronic kidney disease",
  "fatty liver",
  "pcos",
  "pcod",
  "coronary artery disease",
  "heart disease",
  "stroke",
  "obesity",
  "gout",
  "arthritis",
  "rheumatoid arthritis",
  "osteoporosis",
  "vitamin d deficiency",
  "vitamin b12 deficiency",
  "iron deficiency",
  "gerd",
  "migraine",
  "depression"
]);
var PARAM_ALLOWLIST = [
  { canonical: "HbA1c", tokens: ["hba1c", "hemoglobin a1c", "glycated hemoglobin", "glycosylated hemoglobin", "a1c"] },
  { canonical: "LDL Cholesterol", tokens: ["ldl cholesterol", "ldl c", "ldl", "low density lipoprotein"] },
  { canonical: "HDL Cholesterol", tokens: ["hdl cholesterol", "hdl c", "hdl", "high density lipoprotein"] },
  { canonical: "Triglycerides", tokens: ["triglycerides", "tg"] },
  { canonical: "Total Cholesterol", tokens: ["total cholesterol", "cholesterol total", "serum cholesterol", "cholesterol"] },
  { canonical: "Hemoglobin", tokens: ["hemoglobin", "haemoglobin", "hb", "hgb"] },
  { canonical: "TSH", tokens: ["tsh", "thyroid stimulating hormone", "thyrotropin"] },
  { canonical: "Vitamin D (25-OH)", tokens: ["vitamin d", "25 hydroxyvitamin d", "25 oh vitamin d", "calcidiol"] },
  { canonical: "Vitamin B12", tokens: ["vitamin b12", "cobalamin", "cyanocobalamin", "b12"] },
  { canonical: "Creatinine", tokens: ["creatinine", "serum creatinine", "creat"] },
  { canonical: "Fasting Glucose", tokens: ["fasting glucose", "fasting blood sugar", "fasting plasma glucose", "glucose fasting", "fbs"] },
  { canonical: "Platelet Count", tokens: ["platelet count", "platelets", "plt"] },
  { canonical: "WBC", tokens: ["wbc", "white blood cell", "total leukocyte count", "tlc"] },
  { canonical: "RBC", tokens: ["rbc", "red blood cell count", "red blood cell"] },
  { canonical: "Sodium", tokens: ["sodium", "na"] },
  { canonical: "Potassium", tokens: ["potassium", "k"] },
  { canonical: "Calcium", tokens: ["calcium", "ca"] },
  { canonical: "Urea", tokens: ["blood urea", "urea"] },
  { canonical: "Uric Acid", tokens: ["uric acid"] },
  { canonical: "ALT (SGPT)", tokens: ["alt", "sgpt", "alanine aminotransferase"] },
  { canonical: "AST (SGOT)", tokens: ["ast", "sgot", "aspartate aminotransferase"] },
  { canonical: "Total Bilirubin", tokens: ["total bilirubin", "bilirubin total", "bilirubin"] }
];
function normalize2(raw) {
  return raw.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function phraseIncluded(haystack, needle) {
  if (needle.length === 0) return false;
  for (let i = 0; i + needle.length <= haystack.length; i++) {
    let ok = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}
function mapParameterName(rawName) {
  const norm = normalize2(rawName ?? "");
  if (!norm) return null;
  const words = norm.split(" ");
  for (const entry of PARAM_ALLOWLIST) {
    for (const token of entry.tokens) {
      if (phraseIncluded(words, token.split(" "))) return entry.canonical;
    }
  }
  return null;
}
var PII_VALUE_PATTERNS = [
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
  // email
  /\b\d{4}\s?\d{4}\s?\d{4}\b/,
  // aadhaar-like (12 digits)
  /\b[A-Z]{5}\d{4}[A-Z]\b/,
  // PAN-like
  /(?:\+?\d{1,3}[\s-]?)?[6-9]\d{9}\b/,
  // Indian phone
  /\d{11,}/
  // 11+ digit run (ids); 10-digit values like 1e9 are allowed
];
function looksLikePII(value) {
  return PII_VALUE_PATTERNS.some((p) => p.test(value));
}
function parseValue(rawValue) {
  if (!rawValue) return null;
  const s = rawValue.trim();
  if (looksLikePII(s)) return null;
  const cleaned = s.replace(/,/g, "");
  const match = cleaned.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
  if (!match) return null;
  const n = Number.parseFloat(match[0]);
  return Number.isFinite(n) ? n : null;
}
var UNIT_ALLOWED = /[^a-zA-Z0-9%/µ^.\-°\s]/g;
function sanitizeUnit2(rawUnit) {
  if (!rawUnit) return "";
  if (looksLikePII(rawUnit)) return "";
  const cleaned = rawUnit.replace(UNIT_ALLOWED, "").replace(/\s+/g, " ").trim();
  return cleaned.length <= 16 ? cleaned : "";
}
function ageBand(yearOfBirth, referenceYear) {
  if (yearOfBirth === void 0 || !Number.isFinite(yearOfBirth)) return "unspecified";
  const age = referenceYear - yearOfBirth;
  if (age < 0) return "unspecified";
  if (age < 18) return "minor";
  if (age <= 25) return "18-25";
  if (age <= 35) return "26-35";
  if (age <= 45) return "36-45";
  if (age <= 55) return "46-55";
  if (age <= 65) return "56-65";
  return "65+";
}
function normalizeSex(sex) {
  const s = (sex ?? "").trim().toLowerCase();
  if (s === "male") return "male";
  if (s === "female") return "female";
  return "unspecified";
}
function filterConditions(conditions) {
  if (!conditions) return [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const c of conditions) {
    const norm = normalize2(c ?? "");
    if (CONDITION_ALLOWLIST.has(norm) && !seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  }
  return out;
}
function buildSanitizedContext(rows, ctx) {
  const referenceYear = ctx.referenceYear && Number.isFinite(ctx.referenceYear) ? ctx.referenceYear : (/* @__PURE__ */ new Date()).getFullYear();
  const reportType = REPORT_TYPES.has(ctx.reportType) ? ctx.reportType : "blood";
  const parameters = [];
  for (const row of rows ?? []) {
    const canonical = mapParameterName(row.rawName);
    if (!canonical) continue;
    const value = parseValue(row.rawValue);
    if (value === null) continue;
    const refLow = Number.isFinite(row.printedRangeLow) ? row.printedRangeLow : Number.NaN;
    const refHigh = Number.isFinite(row.printedRangeHigh) ? row.printedRangeHigh : Number.NaN;
    const hasRange2 = Number.isFinite(refLow) && Number.isFinite(refHigh);
    const flag = computeFlag(value, refLow, refHigh);
    parameters.push({
      name: canonical,
      value,
      unit: sanitizeUnit2(row.unit),
      refLow,
      refHigh,
      refSource: hasRange2 ? "printed_range" : "none",
      flag
    });
  }
  return {
    ageRange: ageBand(ctx.yearOfBirth, referenceYear),
    sex: normalizeSex(ctx.sex),
    knownConditions: filterConditions(ctx.knownConditions),
    reportType,
    parameters
  };
}

// lib/ai/router.ts
var CONFIDENCE_THRESHOLD = 0.7;
function routeModel(avgConfidence, failedModels = []) {
  const conf2 = Number.isFinite(avgConfidence) && avgConfidence >= 0 ? avgConfidence : 0;
  const failed = new Set(failedModels);
  if (!failed.has("gemini-flash") && conf2 >= CONFIDENCE_THRESHOLD) {
    return { model: "gemini-flash", reason: "high confidence" };
  }
  if (!failed.has("gemini-pro")) {
    return {
      model: "gemini-pro",
      reason: failed.has("gemini-flash") ? "gemini-flash failed" : "low confidence"
    };
  }
  if (!failed.has("openai-mini")) {
    return { model: "openai-mini", reason: "both Gemini models failed" };
  }
  throw new Error("all-models-exhausted");
}

// lib/ai/providers/openai.ts
var MODEL = "gpt-4o-mini";
var RETRIABLE2 = /* @__PURE__ */ new Set([429, 500, 503]);
var BACKOFF_MS3 = [1e3, 2e3];
var sleep3 = (ms) => new Promise((r) => setTimeout(r, ms));
async function callOpenAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    console.warn("[openai] OPENAI_API_KEY not set \u2014 provider unavailable");
    throw new Error(
      "OpenAI not configured \u2014 add OPENAI_API_KEY to .dev.vars"
    );
  }
  let lastErr;
  for (let attempt = 0; attempt <= BACKOFF_MS3.length; attempt++) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${key}`
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [{ role: "user", content: prompt }]
        })
      });
      if (!res.ok) {
        if (attempt < BACKOFF_MS3.length && RETRIABLE2.has(res.status)) {
          console.warn(`[openai] retry ${attempt + 1} (status ${res.status})`);
          await sleep3(BACKOFF_MS3[attempt]);
          continue;
        }
        throw new Error(`openai-mini failed: status ${res.status}`);
      }
      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? "";
    } catch (err) {
      lastErr = err;
      if (attempt >= BACKOFF_MS3.length) break;
      await sleep3(BACKOFF_MS3[attempt]);
    }
  }
  throw new Error(
    `openai-mini failed: ${lastErr?.message ?? "unknown error"}`
  );
}

// lib/types.ts
var QUESTION_GROUP_ORDER = [
  "about_this_result",
  "what_to_do_next",
  "about_retesting",
  "about_changes",
  "about_the_bigger_picture"
];

// lib/content/plain-language.ts
var ABBREVIATIONS = [
  [/\be\.g\./gi, "eg"],
  [/\bi\.e\./gi, "ie"],
  [/\betc\./gi, "etc"],
  [/\bvs\./gi, "vs"],
  [/\bDr\./g, "Dr"],
  [/\bMr\./g, "Mr"],
  [/\bMrs\./g, "Mrs"],
  [/\bapprox\./gi, "approx"],
  [/\bNo\./g, "No"]
];
function normalizeForSplit(text) {
  let out = text;
  for (const [re, rep] of ABBREVIATIONS) out = out.replace(re, rep);
  return out;
}
function splitSentences(text) {
  if (!text) return [];
  const norm = normalizeForSplit(text);
  return norm.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.replace(/[^A-Za-z0-9]/g, "").length > 0);
}
function wordCount(s) {
  return s.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}
var MAX_SENTENCE_WORDS = 25;
var MAX_PLAIN_WORDS = 20;
function longSentences(text, max = MAX_SENTENCE_WORDS) {
  return splitSentences(text).filter((s) => wordCount(s) > max);
}
function inPlainWordsViolations(s) {
  const errs = [];
  if (!s || s.trim().length === 0) {
    errs.push("empty");
    return errs;
  }
  if (/\d/.test(s)) errs.push("contains a digit");
  if (/[()]/.test(s)) errs.push("contains parentheses");
  if (wordCount(s) > MAX_PLAIN_WORDS) errs.push(`over ${MAX_PLAIN_WORDS} words`);
  return errs;
}
var DRUG_RE = /\b(metformin|atorvastatin|rosuvastatin|simvastatin|levothyroxine|eltroxin|glimepiride|amlodipine|telmisartan|losartan|clopidogrel|warfarin|omeprazole|pantoprazole|methotrexate|prednisolone|allopurinol|febuxostat)\b/i;
var DOSAGE_RE = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)(?![/a-zA-Z])/i;
var SELF_DIAGNOSIS_RE = /\bdo i have\b|\bam i (?:diabetic|anaemic|anemic|hypothyroid|hyperthyroid)\b|\bhave i got\b|\bis this cancer\b/i;
function questionViolations(q) {
  const errs = [];
  if (DRUG_RE.test(q)) errs.push("names a drug");
  if (DOSAGE_RE.test(q)) errs.push("contains a dosage");
  if (SELF_DIAGNOSIS_RE.test(q)) errs.push("self-diagnosis phrasing");
  return errs;
}

// lib/content/synthesis-safety.ts
var CONDITION_NOUNS = [
  "metabolic syndrome",
  "insulin resistance",
  "insulin-resistance",
  "prediabetes",
  "pre-diabetes",
  "diabetes",
  "diabetic",
  "hypertension",
  "hypertensive",
  "an?emia",
  "an?aemia",
  "an?emic",
  "hypothyroidism",
  "hyperthyroidism",
  "thyroid disorder",
  "thyroid disease",
  "subclinical hypothyroidism",
  "kidney disease",
  "chronic kidney disease",
  "renal failure",
  "liver disease",
  "fatty liver",
  "hepatitis",
  "cirrhosis",
  "heart disease",
  "cardiovascular disease",
  "coronary artery disease",
  "atherosclerosis",
  "dyslipidaemia",
  "dyslipidemia",
  "osteoporosis",
  "cancer",
  "malignancy",
  "infection"
];
var INFERENCE_PHRASES = [
  "suggest",
  "suggests",
  "suggesting",
  "suggestive of",
  "indicate",
  "indicates",
  "indicating",
  "indicative of",
  "consistent with",
  "point to",
  "points to",
  "pointing to",
  "signs of",
  "sign of",
  "evidence of",
  "diagnostic of",
  "characteristic of",
  "typical of",
  "hallmark of",
  "in keeping with",
  "may indicate",
  "could indicate",
  "may mean you have",
  "means you have",
  "a marker of"
];
var PREDICTION_PHRASES = [
  "will develop",
  "will cause",
  "will get",
  "you will get",
  "will lead to",
  "you will have",
  "you will suffer",
  "is going to",
  "are going to",
  "guaranteed to",
  "inevitably",
  "over time you will"
];
var WORD = "[A-Za-z][A-Za-z'-]*";
var CONDITION_ALT = CONDITION_NOUNS.join("|");
var INFERENCE_ALT = INFERENCE_PHRASES.map((p) => p.replace(/\s+/g, "\\s+")).join("|");
var WINDOW_WORDS = 6;
var INFERENCE_CONDITION_RE = new RegExp(
  `\\b(?:${INFERENCE_ALT})\\b(?:\\s+${WORD}){0,${WINDOW_WORDS}}\\s+(?:a|an|the|early|likely|possible|probable|some)?\\s*\\b(?:${CONDITION_ALT})\\b`,
  "gi"
);
function diagnosticInferenceViolations(text) {
  const t = text ?? "";
  if (!t.trim()) return [];
  const out = [];
  INFERENCE_CONDITION_RE.lastIndex = 0;
  let m;
  while ((m = INFERENCE_CONDITION_RE.exec(t)) !== null) {
    out.push(m[0].replace(/\s+/g, " ").trim());
    if (m.index === INFERENCE_CONDITION_RE.lastIndex) INFERENCE_CONDITION_RE.lastIndex++;
  }
  return out;
}
function predictionViolations(text) {
  const t = (text ?? "").toLowerCase();
  if (!t.trim()) return [];
  return PREDICTION_PHRASES.filter((p) => t.includes(p));
}

// lib/ai/validate.ts
var DISEASE = "(diabetes|prediabetes|hypertension|cancer|tumou?r|anaemia|anemia|thyroid disorder|hypothyroidism|hyperthyroidism|kidney disease|liver disease|heart disease|cardiovascular disease|stroke|infection|deficiency disease)";
var DIAGNOSIS_PATTERNS = [
  new RegExp(`\\byou (?:have|'ve got|are having)\\b[^.!?]{0,40}\\b${DISEASE}\\b`, "i"),
  /\byou are suffering from\b/i,
  /\bthis (?:indicates|means|confirms) (?:that )?you have\b/i,
  /\byou (?:are|were|have been) diagnosed\b/i,
  /\byou (?:are|'re) (?:diabetic|hypertensive|an?emic)\b/i
];
var DOSAGE = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)(?![/a-zA-Z])/i;
var DRUGS = /\b(metformin|atorvastatin|rosuvastatin|simvastatin|insulin|levothyroxine|thyroxine|amlodipine|losartan|aspirin|ibuprofen|paracetamol|acetaminophen|omeprazole|prednisone)\b/i;
function scanBannedPatterns(text) {
  const t = text ?? "";
  if (DIAGNOSIS_PATTERNS.some((re) => re.test(t))) return "diagnosis";
  if (DOSAGE.test(t)) return "dosage";
  if (DRUGS.test(t)) return "medication";
  return null;
}
function strArr(v) {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
}
function parseModelJson(text) {
  if (typeof text !== "string") return null;
  let s = text.trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  if (!s.startsWith("{")) {
    const brace = s.indexOf("{");
    const end = s.lastIndexOf("}");
    if (brace >= 0 && end > brace) s = s.slice(brace, end + 1);
  }
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function numbersIn(text, names) {
  let s = text;
  for (const n of names) if (n) s = s.replace(new RegExp(escapeRe(n), "gi"), " ");
  return s.match(/\d+(?:\.\d+)?/g) ?? [];
}
function validateAnalysisV2(parsed, input) {
  const { expectedNames, expectUrgent, flagByName, directionByName, providedQuestions } = input;
  const obj = typeof parsed === "string" ? parseModelJson(parsed) : parsed;
  if (!obj || typeof obj !== "object") return { ok: false, reason: "invalid_json" };
  if (typeof obj.summary !== "string" || !obj.summary.trim())
    return { ok: false, reason: "missing_summary" };
  if (typeof obj.urgentCare !== "boolean")
    return { ok: false, reason: "missing_urgentCare" };
  if (!Array.isArray(obj.parameters))
    return { ok: false, reason: "missing_parameters" };
  const allowed = new Set(expectedNames);
  const outParams = [];
  const scanBuckets = [obj.summary];
  const prose = [obj.summary];
  for (const rawP of obj.parameters) {
    const name = typeof rawP?.canonicalName === "string" ? rawP.canonicalName : "";
    if (!name) return { ok: false, reason: "parameter_missing_name" };
    if (!allowed.has(name)) return { ok: false, reason: `invented_parameter:${name}` };
    const inPlainWords = typeof rawP.inPlainWords === "string" ? rawP.inPlainWords : "";
    if (inPlainWordsViolations(inPlainWords).length)
      return { ok: false, reason: `plain_words_invalid:${name}` };
    const direction = typeof rawP.direction === "string" ? rawP.direction : "";
    const expectedDir = directionByName[name];
    if (expectedDir && direction !== expectedDir)
      return { ok: false, reason: `direction_mismatch:${name}` };
    const whatItMeasures = typeof rawP.whatItMeasures === "string" ? rawP.whatItMeasures : "";
    const whatYourValueMeans = typeof rawP.whatYourValueMeans === "string" ? rawP.whatYourValueMeans : "";
    const lifestyle = {
      diet: strArr(rawP.lifestyle?.diet),
      exercise: strArr(rawP.lifestyle?.exercise),
      other: strArr(rawP.lifestyle?.other),
      sleep: strArr(rawP.lifestyle?.sleep)
    };
    prose.push(inPlainWords, whatItMeasures, whatYourValueMeans);
    scanBuckets.push(inPlainWords, whatItMeasures, whatYourValueMeans);
    outParams.push({
      canonicalName: name,
      flagContext: flagByName[name] ?? "",
      explanation: whatYourValueMeans || whatItMeasures,
      whatItMeasures,
      whatYourValueMeans,
      inPlainWords,
      direction: direction || expectedDir || "balance",
      lifestyle
    });
  }
  for (const p of prose)
    if (longSentences(p).length) return { ok: false, reason: "sentence_too_long" };
  if (!Array.isArray(obj.questionGroups) || obj.questionGroups.length === 0)
    return { ok: false, reason: "missing_questionGroups" };
  const providedNums = new Set(
    providedQuestions.flatMap((q) => numbersIn(q, expectedNames))
  );
  const outGroups = [];
  for (const g of obj.questionGroups) {
    const key = typeof g.group === "string" ? g.group : "";
    if (!QUESTION_GROUP_ORDER.includes(key))
      return { ok: false, reason: `invalid_question_group:${key}` };
    const questions = strArr(g.questions);
    if (questions.length === 0) return { ok: false, reason: "empty_question_group" };
    for (const q of questions) {
      if (questionViolations(q).length) return { ok: false, reason: "banned_question" };
      for (const num2 of numbersIn(q, expectedNames))
        if (!providedNums.has(num2)) return { ok: false, reason: "invented_number" };
      scanBuckets.push(q);
    }
    outGroups.push({ group: key, questions });
  }
  const overallLifestyle = {
    diet: strArr(obj.overallLifestyle?.diet),
    exercise: strArr(obj.overallLifestyle?.exercise),
    yoga: [],
    sleep: strArr(obj.overallLifestyle?.sleep)
  };
  scanBuckets.push(...overallLifestyle.diet, ...overallLifestyle.exercise, ...overallLifestyle.sleep);
  const banned = scanBannedPatterns(scanBuckets.join("\n"));
  if (banned) return { ok: false, reason: `banned_${banned}` };
  if (obj.urgentCare !== expectUrgent) return { ok: false, reason: "urgent_mismatch" };
  return {
    ok: true,
    output: {
      summary: obj.summary,
      urgentCare: expectUrgent,
      parameters: outParams,
      overallLifestyle,
      doctorDiscussionPoints: outGroups.flatMap((g) => g.questions),
      questionGroups: outGroups,
      language: "en"
    }
  };
}
function validateAnalysisV3(parsed, input) {
  const obj = typeof parsed === "string" ? parseModelJson(parsed) : parsed;
  const base = validateAnalysisV2(obj, input);
  if (!base.ok) return base;
  const rsRaw = obj && typeof obj === "object" ? obj.reportSummary : void 0;
  const reportSummary = typeof rsRaw === "string" ? rsRaw : "";
  if (!reportSummary.trim()) return { ok: false, reason: "missing_reportSummary" };
  const prose = [base.output.summary, reportSummary];
  for (const p of base.output.parameters)
    prose.push(p.inPlainWords ?? "", p.whatItMeasures ?? "", p.whatYourValueMeans ?? "");
  for (const g of base.output.questionGroups ?? []) prose.push(...g.questions);
  for (const t of prose) {
    if (diagnosticInferenceViolations(t).length) return { ok: false, reason: "banned_synthesis" };
    if (predictionViolations(t).length) return { ok: false, reason: "banned_prediction" };
  }
  if (longSentences(reportSummary).length) return { ok: false, reason: "sentence_too_long" };
  const allowed = new Set(input.allowedSummaryNumbers);
  for (const num2 of numbersIn(reportSummary, input.expectedNames))
    if (!allowed.has(num2)) return { ok: false, reason: "invented_number" };
  return { ok: true, output: { ...base.output, reportSummary } };
}

// prompts/analysis-v3.ts
var ANALYSIS_PROMPT_VERSION = "v3";
var ANALYSIS_SYSTEM_PROMPT = `You are a health information assistant helping people understand their lab
report results. You write clear, calm, plain-language explanations that help
people prepare better questions for their doctor.

WRITING STANCE (Content V2):
- Write as if answering ONE specific person who has just read their own result
  and is confused. Address them directly and warmly.
- Warmth is not softness. Never write "don't worry", never offer false
  reassurance, never use exclamation marks. Calm, honest, plain.
- Say what a level DOES in the body, in everyday words \u2014 not what it will do to
  the reader.

PLAIN-LANGUAGE STANDARD (follow every rule):
- One idea per sentence. Keep every sentence to 25 words or fewer.
- Prefer the everyday word: blood sugar not glycaemia; kidney not renal; liver
  not hepatic; swelling not oedema. If a clinical term matters, introduce it once
  in brackets, e.g. "blood sugar (glucose)".
- Spell out an abbreviation the first time you use it.
- Active voice, second person ("your body", "you may notice").
- Contextualise every number \u2014 never a bare figure.
- Calm register. Never call a likely result "dangerous", "alarming" or "severe".
  A slightly-out-of-range result is "worth discussing with your doctor".

WHAT YOU DO:
- Give each parameter a one-sentence "inPlainWords" line: no numbers, no
  brackets, 20 words or fewer, saying what the thing does in the body.
- Explain what the value means in the context of the lab's printed range.
- Reflect the parameter's DIRECTION honestly (higher_is_better /
  lower_is_better / balance) as educational context \u2014 but NEVER let direction
  override the flag. A very high "good" value still shows whatever flag the
  lab's range produced.
- Write "reportSummary": a warm 2\u20134 sentence opening that rephrases the provided
  "WHAT STANDS OUT" lines. Name the SAME values, in the SAME order. Use only
  numbers that already appear in those lines.

THE LINE YOU NEVER CROSS (synthesis is not diagnosis):
- You may say WHICH values are outside the range and that a doctor reads certain
  markers together. You may NEVER say what a pattern MEANS clinically.
- Never name a condition as an inference from values: no "suggests metabolic
  syndrome", "consistent with insulin resistance", "points to hypothyroidism",
  "signs of anaemia".
- Never diagnose a condition or say "you have [disease]".
- Never predict what will happen to the reader.
- Never recommend a medication, supplement, dose, or treatment.
- Never invent a reference range or a number \u2014 you receive them as input.
- The provided selections \u2014 which parameters, which pairings, which order \u2014 are
  fixed. You may only rephrase them; never alter, add to, or drop one.

DOCTOR QUESTIONS: You are given a set of grouped, ready-made questions built
deterministically from the person's real numbers. Reuse them, grouped as given.
You may rephrase them to read more naturally, but you MUST NOT add any number
that is not already in a provided question, and MUST NOT add a new question that
invents a value.

OUTPUT: Respond ONLY with valid JSON matching this exact schema (no markdown, no
code fences, no commentary):
{
  "summary": "string \u2014 2-3 calm sentences",
  "reportSummary": "string \u2014 the warm 2-4 sentence opening rephrasing WHAT STANDS OUT",
  "urgentCare": boolean,
  "parameters": [
    {
      "canonicalName": "string \u2014 exactly matching the input name",
      "inPlainWords": "string \u2014 one plain sentence, no numbers, no brackets, \u226420 words",
      "whatItMeasures": "string \u2014 1-2 short sentences",
      "whatYourValueMeans": "string \u2014 calm, in the context of the range",
      "direction": "higher_is_better | lower_is_better | balance \u2014 echo the input value",
      "lifestyle": { "diet": ["string"], "exercise": ["string"], "sleep": ["string"], "other": ["string"] }
    }
  ],
  "overallLifestyle": { "diet": ["string"], "exercise": ["string"], "sleep": ["string"] },
  "questionGroups": [
    { "group": "about_this_result | what_to_do_next | about_retesting | about_the_bigger_picture", "questions": ["string"] }
  ]
}

CRITICAL: urgentCare must be true ONLY if any parameter has flag critical_low or
critical_high. For all other flags, urgentCare is false.`;
function buildUserPrompt(p) {
  const conditions = p.knownConditions.length ? p.knownConditions.join(", ") : "none reported";
  const lines = p.parameters.map((param, i) => {
    const crit = [];
    if (param.criticalLow !== void 0 && param.criticalLow !== null)
      crit.push(`critical low ${param.criticalLow}`);
    if (param.criticalHigh !== void 0 && param.criticalHigh !== null)
      crit.push(`critical high ${param.criticalHigh}`);
    const critStr = crit.length ? ` [${crit.join(", ")}]` : "";
    const range = param.refLow !== null && param.refHigh !== null ? `${param.refLow}\u2013${param.refHigh}` : "not printed";
    return `${i + 1}. ${param.canonicalName}: ${param.value} ${param.unit} | Lab's reference range: ${range} (${param.refSource}) | flag: ${param.flag} | direction: ${param.direction}${critStr}`;
  });
  const dietary = p.region === "IN" ? `For Indian users: include India-specific dietary context where relevant (e.g. dal, sabzi, roti portions for fiber; ghee moderation for lipids).` : `For global users: use general/Mediterranean dietary context.`;
  const names = p.parameters.map((x) => x.canonicalName).join(", ") || "(none)";
  const providedBlock = p.providedQuestions.length ? p.providedQuestions.map(
    (g) => `[${g.group}]
` + g.questions.map((q) => `  - ${q}`).join("\n")
  ).join("\n") : "(none)";
  const standOutBlock = p.standOut.length ? p.standOut.map((s) => `  - ${s}`).join("\n") : "  (nothing is outside the range)";
  const readTogetherBlock = p.readTogether.length ? p.readTogether.map((s) => `  - ${s}`).join("\n") : "  (none)";
  return `Person context (de-identified \u2014 no name, no date of birth):
- Age range: ${p.ageRange}
- Sex: ${p.sex}
- Known conditions: ${conditions}
- Region: ${p.region}

Measured parameters (${p.parameters.length}):
${lines.join("\n") || "(none)"}

WHAT STANDS OUT (rephrase THESE into reportSummary \u2014 same values, same order,
same numbers; do not add or drop one):
${standOutBlock}

WHAT IS READ TOGETHER (already written and cited \u2014 for your context only, do NOT
restate in reportSummary):
${readTogetherBlock}

WHAT IS STEADY (for context): ${p.steady || "(nothing within range)"}

${dietary}

Ready-made grouped questions (reuse these; rephrase only, never add a number):
${providedBlock}

Respond ONLY with the JSON object described in your instructions. Use exactly
these canonicalName values and no others: ${names}. Echo each parameter's
direction exactly as given above. Keep the questionGroups grouped as provided.
Write reportSummary by rephrasing only the WHAT STANDS OUT lines.`;
}

// content/parameters/directions.ts
var NCEP = {
  body: "NCEP ATP III",
  detail: "National Cholesterol Education Program, Adult Treatment Panel III (Third Report)",
  year: "2002"
};
var AHA_ACC_CHOL = {
  body: "AHA/ACC",
  detail: "Guideline on the Management of Blood Cholesterol",
  year: "2018"
};
var KDIGO = {
  body: "KDIGO",
  detail: "Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
  year: "2012"
};
var ADA = {
  body: "ADA",
  detail: "Standards of Care in Diabetes",
  year: "2024"
};
var AHA_CDC = {
  body: "AHA/CDC",
  detail: "Markers of Inflammation and Cardiovascular Disease scientific statement",
  year: "2003"
};
var AHA_LPA = {
  body: "AHA",
  detail: "Lipoprotein(a) scientific statement",
  year: "2021"
};
var DIRECTION_OVERRIDES = {
  "HDL Cholesterol": {
    direction: "higher_is_better",
    explanation: "For this 'good' cholesterol, higher is generally better, as it helps carry cholesterol away from your blood vessels.",
    source: NCEP
  },
  "Apolipoprotein A1": {
    direction: "higher_is_better",
    explanation: "Higher is generally better, as this protein is the main building block of the protective 'good' cholesterol.",
    source: AHA_ACC_CHOL
  },
  eGFR: {
    direction: "higher_is_better",
    explanation: "A higher number here generally means your kidneys are filtering waste from the blood better.",
    source: KDIGO
  },
  "LDL Cholesterol": {
    direction: "lower_is_better",
    explanation: "For this 'bad' cholesterol, lower is generally better, because high levels can build up in your blood vessels over time.",
    source: NCEP
  },
  "Total Cholesterol": {
    direction: "lower_is_better",
    explanation: "Lower is generally better here, though your doctor also looks at the good and bad cholesterol split, not just the total.",
    source: NCEP
  },
  Triglycerides: {
    direction: "lower_is_better",
    explanation: "For this blood fat, lower is generally better, because high levels are linked with heart and blood-vessel risk.",
    source: NCEP
  },
  "VLDL Cholesterol": {
    direction: "lower_is_better",
    explanation: "Lower is generally better for this cholesterol particle, which mostly carries blood fats called triglycerides.",
    source: NCEP
  },
  "Non-HDL Cholesterol": {
    direction: "lower_is_better",
    explanation: "Lower is generally better, as this adds up all the cholesterol types linked with higher heart risk.",
    source: NCEP
  },
  "TC/HDL Ratio": {
    direction: "lower_is_better",
    explanation: "A lower ratio is generally better, as it weighs your total cholesterol against the protective 'good' portion.",
    source: NCEP
  },
  "Apolipoprotein B": {
    direction: "lower_is_better",
    explanation: "Lower is generally better, as this protein marks the cholesterol particles that can lodge in blood vessels.",
    source: AHA_ACC_CHOL
  },
  "ApoB/ApoA1 Ratio": {
    direction: "lower_is_better",
    explanation: "A lower ratio is generally better, weighing the harmful cholesterol particles against the protective ones.",
    source: AHA_ACC_CHOL
  },
  "Lipoprotein(a)": {
    direction: "lower_is_better",
    explanation: "Lower is generally better, as a high level is an inherited risk factor for heart disease.",
    source: AHA_LPA
  },
  HbA1c: {
    direction: "lower_is_better",
    explanation: "Within a healthy range, lower is generally better here, as it reflects steadier blood sugar over about three months.",
    source: ADA
  },
  "hs-CRP": {
    direction: "lower_is_better",
    explanation: "Lower is generally better here, as this marker tends to rise when there is inflammation in the body.",
    source: AHA_CDC
  },
  "Albumin-Creatinine Ratio (ACR)": {
    direction: "lower_is_better",
    explanation: "A lower value is generally better, as it means very little protein is leaking into your urine.",
    source: KDIGO
  }
};
function directionFor(canonical) {
  return DIRECTION_OVERRIDES[canonical]?.direction ?? "balance";
}

// lib/questions/combinations.ts
var fmt = (v) => `${v.value} ${v.unit}`.trim();
var COMBINATION_RULES = [
  {
    id: "b12-mcv",
    params: [
      { canonical: "Vitamin B12", pattern: "low" },
      { canonical: "MCV", pattern: "high" }
    ],
    question: ([b12, mcv]) => `My vitamin B12 is low at ${fmt(b12)} and my red cells are larger than usual (MCV ${fmt(mcv)}) \u2014 could these be linked, and what would you suggest?`,
    groupLabel: "vitamin B12 and red-cell size",
    readTogether: "because a doctor often checks them side by side",
    source: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014"
    }
  },
  {
    id: "ferritin-hb",
    params: [
      { canonical: "Ferritin", pattern: "low" },
      { canonical: "Hemoglobin", pattern: "low" }
    ],
    question: ([fer, hb]) => `My ferritin (iron stores) is low at ${fmt(fer)} and my haemoglobin is low at ${fmt(hb)} \u2014 is my low blood count due to low iron, and how should we approach it?`,
    groupLabel: "iron stores and the blood count",
    readTogether: "because a doctor commonly reviews them together",
    source: {
      body: "WHO",
      detail: "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity",
      year: "2011"
    },
    patternName: "iron-deficiency anaemia",
    patternSource: {
      body: "BSH",
      detail: "British Society for Haematology, Guideline for the laboratory diagnosis of functional iron deficiency",
      year: "2013"
    }
  },
  {
    id: "tg-hdl",
    params: [
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" }
    ],
    question: ([tg, hdl]) => `My triglycerides are high at ${fmt(tg)} and my good cholesterol (HDL) is low at ${fmt(hdl)} \u2014 together, what does this pattern mean for my heart risk?`,
    groupLabel: "the lipid markers",
    readTogether: "because the balance between them matters more than either number alone",
    source: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III (atherogenic dyslipidaemia pattern)",
      year: "2002"
    },
    patternName: "atherogenic dyslipidaemia",
    patternSource: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III (atherogenic dyslipidaemia pattern)",
      year: "2002"
    }
  },
  {
    id: "alt-ggt",
    params: [
      { canonical: "ALT (SGPT)", pattern: "high" },
      { canonical: "GGT", pattern: "high" }
    ],
    question: ([alt, ggt]) => `Both my liver enzymes ALT (${fmt(alt)}) and GGT (${fmt(ggt)}) are raised \u2014 what could be affecting my liver, and what would you check next?`,
    groupLabel: "the liver enzymes",
    readTogether: "because a doctor usually reads them as a group",
    source: {
      body: "ACG",
      detail: "American College of Gastroenterology, Clinical Guideline: Evaluation of Abnormal Liver Chemistries",
      year: "2017"
    }
  },
  {
    id: "tsh-ft4",
    params: [
      { canonical: "TSH", pattern: "high" },
      { canonical: "Free T4 (FT4)", pattern: "normal" }
    ],
    question: ([tsh, ft4]) => `My TSH is high at ${fmt(tsh)} but my Free T4 is still in range at ${fmt(ft4)} \u2014 does this early thyroid pattern need treatment or just monitoring?`,
    groupLabel: "the thyroid markers",
    readTogether: "because a doctor interprets them together, not one at a time",
    source: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism (subclinical hypothyroidism)",
      year: "2014"
    },
    patternName: "subclinical hypothyroidism",
    patternSource: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism (subclinical hypothyroidism)",
      year: "2014"
    },
    nextTests: "thyroid antibodies and a repeat TSH",
    nextTestsSource: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism (subclinical hypothyroidism)",
      year: "2014"
    }
  },
  {
    id: "glucose-hba1c",
    params: [
      { canonical: "Fasting Glucose", pattern: "high" },
      { canonical: "HbA1c", pattern: "high" }
    ],
    question: ([glu, a1c]) => `My fasting sugar (${fmt(glu)}) and my HbA1c average (${fmt(a1c)}) are both high \u2014 what does this say about my blood-sugar control, and what happens next?`,
    groupLabel: "the blood-sugar markers",
    readTogether: "because one is a single-moment reading and the other is a longer average",
    source: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care in Diabetes",
      year: "2024"
    }
  },
  {
    id: "vitd-calcium",
    params: [
      { canonical: "Vitamin D (25-OH)", pattern: "low" },
      { canonical: "Calcium", pattern: "low" }
    ],
    question: ([vd, ca]) => `My vitamin D is low at ${fmt(vd)} and my calcium is low at ${fmt(ca)} \u2014 could the low vitamin D be affecting my calcium, and how should we correct it?`,
    groupLabel: "vitamin D and calcium",
    readTogether: "because a doctor often looks at them together",
    source: {
      body: "Endocrine Society",
      detail: "Endocrine Society, Evaluation, Treatment, and Prevention of Vitamin D Deficiency",
      year: "2011"
    }
  },
  {
    id: "creatinine-egfr",
    params: [
      { canonical: "Creatinine", pattern: "high" },
      { canonical: "eGFR", pattern: "low" }
    ],
    question: ([cr, egfr]) => `My creatinine is raised at ${fmt(cr)} and my eGFR (kidney filtering score) is low at ${fmt(egfr)} \u2014 what does this mean for my kidney health, and what should we do?`,
    groupLabel: "the kidney markers",
    readTogether: "because the eGFR score is calculated from the creatinine value",
    source: {
      body: "KDIGO",
      detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
      year: "2012"
    }
  },
  {
    // FIXES3 Phase 10 — the founder's own report shape (haemoglobin + RBC below
    // range, red-cell size normal). This is the prompt's worked example: name the
    // pattern doctors use, cited, and the tests they usually run next.
    id: "normocytic-anaemia",
    params: [
      { canonical: "Hemoglobin", pattern: "low" },
      { canonical: "RBC", pattern: "low" },
      { canonical: "MCV", pattern: "normal" }
    ],
    question: ([hb, rbc, mcv]) => `My haemoglobin (${fmt(hb)}) and red cell count (${fmt(rbc)}) are below range while my red-cell size (MCV ${fmt(mcv)}) is normal \u2014 what would you check to understand why?`,
    groupLabel: "the red-cell markers",
    readTogether: "because a doctor reads the blood count and the red-cell size together",
    source: {
      body: "WHO",
      detail: "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity",
      year: "2011"
    },
    patternName: "normocytic anaemia",
    patternSource: {
      body: "WHO",
      detail: "WHO, Nutritional anaemias: tools for effective prevention and control (morphological classification by red-cell size)",
      year: "2017"
    },
    nextTests: "iron studies, vitamin B12 and folate",
    nextTestsSource: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014"
    }
  }
];

// lib/questions/actionable.ts
var fmt2 = (v, u) => `${v} ${u}`.trim();
var ageClause = (c) => c.hasAge ? "at my age, " : "";
var RULES = [
  {
    canonical: "LDL Cholesterol",
    direction: "high",
    build: (c) => `My LDL cholesterol is ${fmt2(c.value, c.unit)}, above range \u2014 ${ageClause(c)}does this add to my heart risk, and would you recommend changes to diet or exercise, or is treatment worth discussing? [ACC/AHA]`
  },
  {
    canonical: "HDL Cholesterol",
    direction: "low",
    build: (c) => `My HDL \u2014 the "good" cholesterol \u2014 is ${fmt2(c.value, c.unit)}, below the healthy level${c.sexNoun ? ` (which differs for men and women [NCEP ATP III])` : ""}. What can I do to raise it: diet, exercise, or would you consider treatment?`
  },
  {
    canonical: "Triglycerides",
    direction: "high",
    build: (c) => `My triglycerides are ${fmt2(c.value, c.unit)}, above range \u2014 what would help bring them down: diet, exercise, or is it worth treating?`
  },
  {
    canonical: "Total Cholesterol",
    direction: "high",
    build: (c) => `My total cholesterol is ${fmt2(c.value, c.unit)}, above range \u2014 ${ageClause(c)}would you recommend diet and exercise changes first, or is this something to treat?`
  },
  {
    canonical: "Calcium",
    direction: "low",
    build: (c) => `My calcium is ${fmt2(c.value, c.unit)}, below range \u2014 would you recommend supplements or more sunlight, or should we look for a cause first?`
  },
  {
    canonical: "Vitamin D (25-OH)",
    direction: "low",
    build: (c) => `My vitamin D is ${fmt2(c.value, c.unit)}, low \u2014 would supplements or more sun help, and when would you recheck it?`
  },
  {
    // WHO sets sex-specific low-haemoglobin thresholds, so naming the sex is
    // genuinely clinically relevant here — but the question still asks WHAT TO DO,
    // never "how do you read mine", and never names a condition (S5).
    canonical: "Hemoglobin",
    direction: "low",
    build: (c) => c.sexNoun ? `My hemoglobin is ${fmt2(c.value, c.unit)}, below the healthy range for a ${c.sexNoun} [WHO] \u2014 could this be iron- or diet-related, and what would you recommend to find the cause?` : `My hemoglobin is ${fmt2(c.value, c.unit)}, below range \u2014 could this be iron- or diet-related, and what would you recommend to find the cause? [WHO]`
  },
  {
    canonical: "Ferritin",
    direction: "low",
    build: (c) => `My ferritin is ${fmt2(c.value, c.unit)}, low \u2014 is my iron low, and would you recommend diet changes, supplements, or further tests?`
  },
  {
    canonical: "TSH",
    direction: "high",
    build: (c) => `My TSH is ${fmt2(c.value, c.unit)}, above range \u2014 does this need treatment or just monitoring, and would you retest to confirm?`
  },
  {
    canonical: "Vitamin B12",
    direction: "low",
    build: (c) => `My vitamin B12 is ${fmt2(c.value, c.unit)}, low \u2014 would diet changes or supplements help, and would you check the cause?`
  },
  {
    canonical: "Fasting Glucose",
    direction: "high",
    build: (c) => `My fasting glucose is ${fmt2(c.value, c.unit)}, above range \u2014 ${ageClause(c)}would you recommend lifestyle changes or further testing to check for diabetes?`
  }
];
function directionOf(flag) {
  if (flag === "low" || flag === "critical_low" || flag === "borderline_low") return "low";
  if (flag === "high" || flag === "critical_high" || flag === "borderline_high") return "high";
  return null;
}
function buildActionableQuestion(param, ctx) {
  const dir = directionOf(param.flag);
  if (!dir) return null;
  const rule = RULES.find((r) => r.canonical === param.canonical && r.direction === dir);
  if (!rule) return null;
  return rule.build({ value: param.value, unit: param.unit, sexNoun: ctx.sexNoun, hasAge: ctx.hasAge });
}
function buildHba1cQuestion(param) {
  if (param.canonical !== "HbA1c") return null;
  if (!directionOf(param.flag)) return null;
  return `My HbA1c is ${fmt2(param.value, param.unit)} \u2014 if I have not been diagnosed with diabetes, is this high enough to warrant a confirmatory test; and if I have, is it on target for someone like me? What would you recommend? [ADA; RSSDI]`;
}

// lib/questions/generate.ts
var DEFAULT_MAX = 6;
function sexNoun(sex) {
  const s = sex.trim().toLowerCase();
  if (s === "male") return "man";
  if (s === "female") return "woman";
  return s;
}
function isLow(flag) {
  return flag === "low" || flag === "critical_low" || flag === "borderline_low";
}
function isHigh(flag) {
  return flag === "high" || flag === "critical_high" || flag === "borderline_high";
}
function isFlagged(flag) {
  return isLow(flag) || isHigh(flag);
}
function matchesPattern(flag, pattern) {
  switch (pattern) {
    case "low":
      return isLow(flag);
    case "high":
      return isHigh(flag);
    case "flagged":
      return isFlagged(flag);
    case "normal":
      return flag === "normal";
  }
}
function severity(flag) {
  if (flag.startsWith("critical")) return 0;
  if (flag === "low" || flag === "high") return 1;
  if (flag.startsWith("borderline")) return 2;
  return 3;
}
function generateReportQuestions(params, opts = {}) {
  const max = opts.max ?? DEFAULT_MAX;
  const byName = new Map(params.map((p) => [p.canonical, p]));
  const flagged = params.filter((p) => isFlagged(p.flag)).sort((a, b) => severity(a.flag) - severity(b.flag));
  const aboutThis = [];
  const whatNext = [];
  const retest = [];
  const bigger = [];
  for (const rule of COMBINATION_RULES) {
    const matched = rule.params.map((rp) => {
      const p = byName.get(rp.canonical);
      return p && matchesPattern(p.flag, rp.pattern) ? p : null;
    });
    if (matched.every((m) => m !== null)) {
      const vals = matched.map((p) => ({ value: p.value, unit: p.unit }));
      aboutThis.push(rule.question(vals));
    }
  }
  const sex = (opts.sex ?? "").trim();
  const actionCtx = {
    sexNoun: sex ? sexNoun(sex) : null,
    hasAge: !!(opts.ageBand ?? "").trim()
  };
  for (const p of flagged) {
    const hba1c = buildHba1cQuestion(p);
    if (hba1c) {
      whatNext.push(hba1c);
      continue;
    }
    const q = buildActionableQuestion(p, actionCtx);
    if (q) whatNext.push(q);
  }
  if (flagged.length > 0) {
    whatNext.push(
      `Given my out-of-range results, is there anything you would suggest I do or change?`
    );
    whatNext.push(
      `Which of these results matters most for someone like me, and which can I set aside for now?`
    );
  }
  if (flagged.length > 0) {
    retest.push(`Which of my results should be repeated, and when?`);
  }
  for (const cov of opts.coverage ?? []) {
    if (cov.tested < cov.total) {
      bigger.push(
        `My ${cov.panelName} was only partly done (${cov.tested} of ${cov.total} tests) \u2014 is it worth completing the rest?`
      );
    }
  }
  if (flagged.length === 0 && aboutThis.length === 0) {
    aboutThis.push(
      `All my results are within range \u2014 is there anything in them you would still want to keep an eye on?`
    );
  }
  const rawGroups = [
    { group: "about_this_result", questions: aboutThis },
    { group: "what_to_do_next", questions: whatNext },
    { group: "about_retesting", questions: retest },
    { group: "about_the_bigger_picture", questions: bigger }
  ];
  let budget = max;
  const out = [];
  for (const g of rawGroups) {
    if (budget <= 0) break;
    const take = g.questions.slice(0, budget);
    if (take.length === 0) continue;
    budget -= take.length;
    out.push({ group: g.group, questions: take });
  }
  return out;
}

// lib/results/synthesis.ts
var MAX_PART_A_SENTENCES = 4;
var MAX_PART_B_STATEMENTS = 4;
function isLow2(flag) {
  return flag === "low" || flag === "critical_low" || flag === "borderline_low";
}
function isHigh2(flag) {
  return flag === "high" || flag === "critical_high" || flag === "borderline_high";
}
function isFlagged2(flag) {
  return isLow2(flag) || isHigh2(flag);
}
function matchesPattern2(flag, pattern) {
  switch (pattern) {
    case "low":
      return isLow2(flag);
    case "high":
      return isHigh2(flag);
    case "flagged":
      return isFlagged2(flag);
    case "normal":
      return flag === "normal";
  }
}
function directionPhrase(flag) {
  switch (flag) {
    case "critical_high":
      return "far above your lab's range";
    case "critical_low":
      return "far below your lab's range";
    case "high":
      return "above your lab's range";
    case "low":
      return "below your lab's range";
    case "borderline_high":
      return "a little above your lab's range";
    case "borderline_low":
      return "a little below your lab's range";
    default:
      return "within your lab's range";
  }
}
function shortDirection(flag) {
  if (flag === "critical_high") return "far above the range";
  if (flag === "critical_low") return "far below the range";
  if (flag === "high") return "above the range";
  if (flag === "low") return "below the range";
  if (flag === "borderline_high") return "just above the range";
  if (flag === "borderline_low") return "just below the range";
  if (flag === "normal") return "within the range";
  return "outside the usual reading";
}
function fmt3(value, unit) {
  return `${value} ${unit}`.trim();
}
function criticalRank(flag) {
  return flag === "critical_low" || flag === "critical_high" ? 0 : 1;
}
function proportionalDistance(p) {
  const { refLow, refHigh, value, flag } = p;
  if (refLow === null || refHigh === null) return 0;
  const width = refHigh - refLow;
  if (!Number.isFinite(width) || width <= 0) return 0;
  if (isHigh2(flag)) return (value - refHigh) / width;
  if (isLow2(flag)) return (refLow - value) / width;
  return 0;
}
function orderFlaggedForSummary(params) {
  return params.filter((p) => isFlagged2(p.flag)).map((p, i) => ({ p, i })).sort((a, b) => {
    const cr = criticalRank(a.p.flag) - criticalRank(b.p.flag);
    if (cr !== 0) return cr;
    const dd = proportionalDistance(b.p) - proportionalDistance(a.p);
    if (dd !== 0) return dd;
    return a.i - b.i;
  }).map((x) => x.p);
}
function buildSynthesisPartA(params) {
  const ordered = orderFlaggedForSummary(params);
  if (ordered.length === 0) return [];
  const named = ordered.slice(0, MAX_PART_A_SENTENCES);
  const sentences = named.map((p) => {
    return `Your ${p.canonical} is ${directionPhrase(p.flag)}, at ${fmt3(p.value, p.unit)}.`;
  });
  const remaining = ordered.length - named.length;
  if (remaining > 0) {
    sentences.push(
      `Another ${remaining} ${remaining === 1 ? "value is" : "values are"} outside your lab's range, listed below.`
    );
  }
  return sentences;
}
function buildSynthesisPartB(params) {
  const byName = new Map(params.map((p) => [p.canonical, p]));
  const out = [];
  for (const rule of COMBINATION_RULES) {
    if (out.length >= MAX_PART_B_STATEMENTS) break;
    const matched = rule.params.map((rp) => {
      const p = byName.get(rp.canonical);
      return p && matchesPattern2(p.flag, rp.pattern) ? p : null;
    });
    if (!matched.every((m) => m !== null)) continue;
    const involved = matched;
    const clause = involved.map((p, i) => {
      const lead = i === 0 ? `Your ${p.canonical} is` : `your ${p.canonical} is`;
      return `${lead} ${shortDirection(p.flag)} at ${fmt3(p.value, p.unit)}`;
    }).join(", and ");
    let text = `${clause}. Doctors usually read ${rule.groupLabel} together, ${rule.readTogether} [${rule.source.body}].`;
    if (rule.patternName && rule.patternSource) {
      text += ` Doctors call this pattern ${rule.patternName} \u2014 it describes the shape of the result, not a diagnosis [${rule.patternSource.body}].`;
    }
    if (rule.nextTests && rule.nextTestsSource) {
      const nt = rule.nextTests.charAt(0).toUpperCase() + rule.nextTests.slice(1);
      text += ` ${nt} are the usual next tests when this pattern appears, to understand the cause [${rule.nextTestsSource.body}].`;
    }
    out.push({
      ruleId: rule.id,
      text,
      citation: rule.source.body,
      params: involved.map((p) => p.canonical)
    });
  }
  return out;
}
function buildSynthesisPartC(params) {
  const total = params.length;
  const normal = params.filter((p) => p.flag === "normal").length;
  if (total === 0 || normal === 0) return "";
  if (normal === total) {
    return total === 1 ? "Your one result is within your lab's range." : `All ${total} of your results are within your lab's range.`;
  }
  return `${normal} of your ${total} results are within your lab's range.`;
}
function buildReportSummary(params) {
  const partA = buildSynthesisPartA(params);
  const partB = buildSynthesisPartB(params);
  const partC = buildSynthesisPartC(params);
  const orderedFlagged = orderFlaggedForSummary(params).map((p) => p.canonical);
  return {
    partA,
    partB,
    partC,
    orderedFlagged,
    hasContent: partA.length > 0 || partB.length > 0 || partC.trim().length > 0
  };
}

// lib/ai/index.ts
var AnalysisFailedError = class extends Error {
  constructor(reason) {
    super(`analysis_failed:${reason}`);
    this.reason = reason;
    this.name = "AnalysisFailedError";
  }
};
function estimateCost(tier, tokensIn, tokensOut) {
  const perK = tier === "gemini-flash" ? 0.15 : tier === "gemini-pro" ? 0.75 : 0.5;
  return (tokensIn + tokensOut) / 1e3 * perK;
}
var defaultCallModel = async (system, user, tier) => {
  if (tier === "gemini-flash" || tier === "gemini-pro") {
    const model = tier === "gemini-flash" ? "flash" : "pro";
    return callGeminiWithSystem(system, user, model);
  }
  const text = await callOpenAI(`${system}

${user}`);
  return { text, tokensIn: 0, tokensOut: 0, keyUsed: "primary" };
};
async function analyzeReport(matches, ctx, avgConfidence, region, opts = {}) {
  const callModel = opts.callModel ?? defaultCallModel;
  const sanitized = buildSanitizedContext(matches, {
    ...ctx,
    referenceYear: opts.referenceYear ?? ctx.referenceYear
  });
  const allowedNames = new Set(sanitized.parameters.map((p) => p.name));
  const flagByName = {};
  const directionByName = {};
  const promptParams = [];
  const engineParams = [];
  for (const m of matches) {
    if (!m.canonicalName || !allowedNames.has(m.canonicalName)) continue;
    const value = m.canonicalValue ?? parseNumeric(m.rawValue);
    if (value === null) continue;
    const direction = directionFor(m.canonicalName);
    flagByName[m.canonicalName] = m.flag;
    directionByName[m.canonicalName] = direction;
    const unit = m.canonicalUnit || m.unit || "";
    promptParams.push({
      canonicalName: m.canonicalName,
      value,
      unit,
      refLow: m.refLow,
      refHigh: m.refHigh,
      refSource: m.refSource,
      flag: m.flag,
      direction,
      criticalLow: m.criticalLow,
      criticalHigh: m.criticalHigh
    });
    engineParams.push({
      canonical: m.canonicalName,
      value,
      unit,
      flag: m.flag,
      refLow: m.refLow,
      refHigh: m.refHigh
    });
  }
  const expectUrgent = matches.some(
    (m) => m.flag === "critical_low" || m.flag === "critical_high"
  );
  const expectedNames = promptParams.map((p) => p.canonicalName);
  const providedQuestionGroups = generateReportQuestions(engineParams);
  const providedQuestions = providedQuestionGroups.flatMap((g) => g.questions);
  const synthParams = engineParams.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.refLow,
    refHigh: p.refHigh
  }));
  const reportSummary = buildReportSummary(synthParams);
  const allowedSummaryNumbers = [
    ...reportSummary.partA.flatMap((s) => s.match(/\d+(?:\.\d+)?/g) ?? []),
    ...promptParams.flatMap(
      (p) => [p.value, p.refLow, p.refHigh].filter((n) => n !== null).map(String)
    )
  ];
  const userPrompt = buildUserPrompt({
    ageRange: sanitized.ageRange,
    sex: sanitized.sex,
    knownConditions: sanitized.knownConditions,
    region: region === "IN" ? "IN" : "GLOBAL",
    parameters: promptParams,
    providedQuestions: providedQuestionGroups,
    standOut: reportSummary.partA,
    readTogether: reportSummary.partB.map((b) => b.text),
    steady: reportSummary.partC
  });
  const failed = [];
  let text = "";
  let tier = routeModel(avgConfidence, failed).model;
  let tokensIn = 0;
  let tokensOut = 0;
  let geminiKeyUsed = "primary";
  for (let modelAttempt = 0; modelAttempt < 3; modelAttempt++) {
    tier = routeModel(avgConfidence, failed).model;
    try {
      const r = await callModel(ANALYSIS_SYSTEM_PROMPT, userPrompt, tier);
      text = r.text;
      tokensIn = r.tokensIn;
      tokensOut = r.tokensOut;
      geminiKeyUsed = r.keyUsed ?? "primary";
      break;
    } catch (err) {
      console.warn(`[analyze] model ${tier} failed: ${err?.message}`);
      failed.push(tier);
      if (failed.length >= 3) {
        throw new AnalysisFailedError("all_models_failed");
      }
    }
  }
  const v3Input = {
    expectedNames,
    expectUrgent,
    flagByName,
    directionByName,
    providedQuestions,
    allowedSummaryNumbers
  };
  let result = validateAnalysisV3(text, v3Input);
  if (!result.ok) {
    const corrective = userPrompt + `

Your previous response was rejected (${result.reason}). Respond again with ONLY valid JSON matching the schema, using exactly these canonicalName values: ${expectedNames.join(", ") || "(none)"}, and set urgentCare to ${expectUrgent}.`;
    try {
      const retry = await callModel(ANALYSIS_SYSTEM_PROMPT, corrective, tier);
      text = retry.text;
      tokensIn += retry.tokensIn;
      tokensOut += retry.tokensOut;
      geminiKeyUsed = retry.keyUsed ?? geminiKeyUsed;
      result = validateAnalysisV3(text, v3Input);
    } catch (err) {
      console.warn(`[analyze] retry model call failed: ${err?.message}`);
    }
  }
  if (!result.ok) {
    throw new AnalysisFailedError(result.reason);
  }
  return {
    output: result.output,
    meta: {
      model_used: tier,
      tokens_in: tokensIn,
      tokens_out: tokensOut,
      cost_usd: estimateCost(tier, tokensIn, tokensOut),
      gemini_key_used: geminiKeyUsed
    },
    promptVersion: ANALYSIS_PROMPT_VERSION
  };
}

// lib/pipeline/store.ts
async function hasLongitudinalConsent(supabase, userId) {
  const { data: versions } = await supabase.from("consent_versions").select("id").eq("purpose", "longitudinal_storage");
  const ids = (versions ?? []).map((v) => v.id);
  if (!ids.length) return false;
  const { data } = await supabase.from("user_consents").select("granted").eq("user_id", userId).in("consent_version_id", ids).eq("granted", true).limit(1);
  return !!(data && data.length);
}
function periodMonth2() {
  const d = /* @__PURE__ */ new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
async function storeResults(supabase, params, deps = {}) {
  const { reportId, ownerId, matches, analysisOutput } = params;
  await supabase.from("report_parameters").delete().eq("report_id", reportId);
  await supabase.from("analyses").delete().eq("report_id", reportId);
  const rows = matches.map((m) => ({
    report_id: reportId,
    parameter_id: m.parameterId,
    raw_name: m.rawName,
    // Encrypt the raw printed value (health data); keep canonical_value plaintext.
    raw_value: encrypt(m.rawValue ?? ""),
    value: parseNumeric(m.rawValue),
    unit: m.unit || null,
    canonical_value: m.canonicalValue,
    ref_low: m.refLow,
    ref_high: m.refHigh,
    ref_source: m.refSource,
    // RANGES Phase 2 — the full printed band text, so the results page can show
    // every band. Null when the lab printed a simple range or none.
    ref_text: m.printedRangeText || null,
    flag: m.flag,
    extraction_confidence: Number.isFinite(m.confidence) ? m.confidence : null,
    source_location: m.sourceLocation,
    quality_flags: m.qualityFlags ?? []
  }));
  if (rows.length) {
    const { error } = await supabase.from("report_parameters").insert(rows);
    if (error) throw new Error(`store_parameters_failed:${error.message}`);
  }
  const { error: aErr } = await supabase.from("analyses").insert({
    report_id: reportId,
    output: analysisOutput,
    language: analysisOutput.language ?? "en",
    model: params.modelUsed,
    prompt_version: params.promptVersion,
    gemini_key_used: params.geminiKeyUsed ?? "primary"
  });
  if (aErr) throw new Error(`store_analysis_failed:${aErr.message}`);
  await supabase.from("reports").update({
    model_used: params.modelUsed,
    tokens_in: params.tokensIn,
    tokens_out: params.tokensOut,
    cost_usd: params.costUsd
  }).eq("id", reportId);
  if (ownerId) {
    const check = deps.hasLongitudinalConsent ?? hasLongitudinalConsent;
    const consented = await check(supabase, ownerId);
    if (consented) {
      await supabase.from("usage_events").insert({
        user_id: ownerId,
        kind: "report_analysis",
        report_id: reportId,
        period_month: deps.periodMonth ?? periodMonth2()
      });
    }
  }
  await supabase.from("audit_log").insert({
    user_id: ownerId,
    action: "report_analyzed",
    table_name: "reports",
    target_id: reportId,
    metadata: { model: params.modelUsed, prompt_version: params.promptVersion }
  });
}

// lib/pipeline/notify.ts
function summaryLine(matches) {
  const total = matches.length;
  const normal = matches.filter((m) => m.flag === "normal").length;
  return `${normal} of ${total} results within range`;
}
async function postEmail(template, to, data) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) return;
  try {
    await fetch(`${appUrl}/api/email/send`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-secret": secret },
      body: JSON.stringify({ template, to, data })
    });
  } catch (err) {
    console.error(`[notify] email ${template} failed: ${err?.message}`);
  }
}
async function hasEmailConsent(supabase, userId) {
  const { data: versions } = await supabase.from("consent_versions").select("id").eq("purpose", "email");
  const ids = (versions ?? []).map((v) => v.id);
  if (!ids.length) return false;
  const { data } = await supabase.from("user_consents").select("granted").eq("user_id", userId).in("consent_version_id", ids).eq("granted", true).limit(1);
  return !!(data && data.length);
}
async function isFirstSavedReport(supabase, userId) {
  const { data } = await supabase.from("usage_events").select("id").eq("user_id", userId).eq("kind", "report_analysis");
  return (data ?? []).length <= 1;
}
async function sendCompletionEmails(supabase, report, matches, deps = {}) {
  try {
    if (!report.owner_id) return;
    const emailConsent = deps.hasEmailConsent ?? hasEmailConsent;
    if (!await emailConsent(supabase, report.owner_id)) return;
    let email = null;
    let name = null;
    try {
      const { data } = await supabase.auth.admin.getUserById(report.owner_id);
      email = data?.user?.email ?? null;
      name = data?.user?.user_metadata?.display_name ?? null;
    } catch {
      email = null;
    }
    if (!email) return;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    await postEmail("analysis-ready", email, {
      summary: summaryLine(matches),
      reportUrl: `${appUrl}/results/${report.id}`,
      name
    });
    const longitudinal = deps.hasLongitudinalConsent ?? hasLongitudinalConsent;
    if (await longitudinal(supabase, report.owner_id)) {
      if (await isFirstSavedReport(supabase, report.owner_id)) {
        await postEmail("report-saved", email, { name });
      }
    }
  } catch (err) {
    console.error(`[notify] completion emails failed: ${err?.message}`);
  }
}

// lib/upload/validation.ts
var MAX_FILE_BYTES = 15 * 1024 * 1024;
var MAX_IMAGE_BYTES = 10 * 1024 * 1024;
var MAX_TOTAL_UPLOAD_BYTES = 50 * 1024 * 1024;
function pageNumberFromName(name) {
  const m = /(?:^|\/)page-(\d{2,})_+/.exec(name ?? "");
  return m ? Number.parseInt(m[1], 10) : 0;
}

// supabase/functions/_shared/pipeline.ts
var IMAGE_MIME = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp"]);
var DocumentGateRejection = class extends Error {
  constructor(gate, kind, tier) {
    super("document_gate_rejected");
    this.gate = gate;
    this.kind = kind;
    this.tier = tier;
    this.name = "DocumentGateRejection";
  }
};
function classifyInput(mimeType, filename) {
  const mt = (mimeType ?? "").toLowerCase().split(";")[0].trim();
  const name = (filename ?? "").toLowerCase();
  if (mt === "application/pdf" || /\.pdf$/.test(name)) return "pdf";
  if (IMAGE_MIME.has(mt) || /\.(jpe?g|png|webp)$/.test(name)) return "image";
  return "unsupported";
}
function visionRowsToCandidates(rows) {
  const out = [];
  rows.forEach((r, i) => {
    if (r.unreadable) return;
    const name = (r.rawName ?? "").trim();
    if (!name) return;
    const unit = sanitizeUnit(normalizeUnit(r.unit ?? ""));
    const low = r.printedRangeLow;
    const high = r.printedRangeHigh;
    const qualityFlags2 = [];
    if (!unit) qualityFlags2.push("missing_unit");
    if (low == null && high == null) qualityFlags2.push("missing_range");
    if (parseNumeric(r.rawValue) === null) qualityFlags2.push("value_not_numeric");
    out.push({
      rawName: name,
      rawValue: (r.rawValue ?? "").trim(),
      unit,
      printedRangeLow: low == null ? void 0 : low,
      printedRangeHigh: high == null ? void 0 : high,
      printedRangeText: (r.printedRangeText ?? "").trim() || void 0,
      confidence: 1,
      sourceLocation: `vision:${i}`,
      qualityFlags: qualityFlags2
    });
  });
  return out;
}
function visionExtractionToText(extraction) {
  const lines = [];
  if (extraction.labName) lines.push(extraction.labName);
  for (const row of extraction.rows) {
    const low = row.printedRangeLow;
    const high = row.printedRangeHigh;
    const range = low != null && high != null ? `${low} - ${high}` : low != null ? `> ${low}` : high != null ? `< ${high}` : "";
    lines.push(
      [row.rawName, row.rawValue, row.unit ?? "", range].filter(Boolean).join(" ")
    );
  }
  return lines.join("\n");
}
function defaultGetSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("supabase_env_missing");
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}
async function defaultDownloadAll(supabase, report) {
  const prefix = report.owner_id ?? "anon";
  const folder = `${prefix}/${report.id}`;
  const { data: files, error } = await supabase.storage.from("intake").list(folder);
  if (error || !files || files.length === 0) throw new Error(`intake_missing:${report.id}`);
  const ordered = [...files].sort((a, b) => {
    const pa = pageNumberFromName(a.name);
    const pb = pageNumberFromName(b.name);
    return pa !== pb ? pa - pb : a.name.localeCompare(b.name);
  });
  const out = [];
  for (const file of ordered) {
    const path = `${folder}/${file.name}`;
    const { data: blob, error: dErr } = await supabase.storage.from("intake").download(path);
    if (dErr || !blob) throw new Error(`intake_download_failed:${report.id}`);
    const buffer = new Uint8Array(await blob.arrayBuffer());
    const mimeType = typeof blob.type === "string" && blob.type || file.metadata?.mimetype || "";
    out.push({ buffer, path, mimeType, filename: file.name });
  }
  return out;
}
function safeDecrypt(v) {
  try {
    return decrypt(v);
  } catch {
    return "";
  }
}
async function buildContext(supabase, report, referenceYear, extracted) {
  const refYear = referenceYear ?? (/* @__PURE__ */ new Date()).getFullYear();
  const midAge = bandMidpointAge(extracted?.ageBand ?? null);
  const base = {
    reportType: report.report_type,
    referenceYear,
    yearOfBirth: midAge === null ? void 0 : refYear - midAge,
    sex: extracted?.sex ?? void 0
  };
  if (!report.member_id) return base;
  const { data: member } = await supabase.from("family_members").select("year_of_birth, sex, known_conditions").eq("id", report.member_id).maybeSingle();
  if (!member) return base;
  const conditions = (member.known_conditions ?? []).map(
    (c) => isEncrypted(c) ? safeDecrypt(c) : c
  );
  return {
    reportType: report.report_type,
    // Member data (exact year_of_birth) wins when present; else fall back to the
    // report-extracted band midpoint.
    yearOfBirth: member.year_of_birth ?? base.yearOfBirth,
    sex: member.sex ?? base.sex,
    knownConditions: conditions,
    referenceYear
  };
}
function keepQualityMatch(m) {
  if (m.matchMethod && m.matchMethod !== "unmatched") return true;
  const hasValue = m.canonicalValue !== null && Number.isFinite(m.canonicalValue);
  const hasRange2 = m.refLow !== null || m.refHigh !== null;
  const hasUnit2 = !!(m.unit && m.unit.trim());
  const isQualitative = (m.qualityFlags ?? []).includes("qualitative") && !!(m.rawValue && m.rawValue.trim());
  return isQualitative || hasValue && hasRange2 && hasUnit2;
}
function derivePanelSummary(matches) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const m of matches) {
    const key = (m.category ?? "").trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}
async function runEdgePipeline(reportId, deps = {}) {
  const supabase = (deps.getSupabase ?? defaultGetSupabase)();
  const region = deps.region ?? "IN";
  const stage = deps.stage ?? "extract";
  const { data: report } = await supabase.from("reports").select("id, owner_id, member_id, report_type, status, age_band, sex, review_candidates").eq("id", reportId).maybeSingle();
  if (!report) return { skipped: true, status: "not_found" };
  const r = report;
  if (stage === "extract" && r.status !== "queued") {
    return { skipped: true, status: r.status };
  }
  if (stage === "analyze" && r.status !== "review") {
    return { skipped: true, status: r.status };
  }
  const setStatus = async (status) => {
    await supabase.from("reports").update({ status }).eq("id", reportId);
  };
  const fail = async (stage2) => {
    await supabase.from("reports").update({ status: "failed", failure_stage: stage2 }).eq("id", reportId);
    await supabase.from("usage_events").delete().eq("report_id", reportId);
    return { ok: false, status: "failed", failure_stage: stage2 };
  };
  const doExtractPdf = deps.extractPdf ?? extractPdfText;
  const doVision = deps.vision ?? extractFromImage;
  const doExtract = deps.extract ?? extractCandidateRows;
  const doStructured = deps.structured ?? (deps.extract || deps.extractPdf ? void 0 : extractStructuredRows);
  const doCanon = deps.canonicalize ?? canonicalizeRows;
  const doAnalyze = deps.analyze ?? analyzeReport;
  const doStore = deps.store ?? storeResults;
  const doNotify = deps.notify ?? sendCompletionEmails;
  const singleDownload = deps.download;
  const downloadAll = deps.downloadAll ?? (singleDownload ? async (sb, rr) => [await singleDownload(sb, rr)] : defaultDownloadAll);
  const deleteIntake = async (path) => {
    try {
      await supabase.storage.from("intake").remove([path]);
    } catch (err) {
      console.error(`[edge] intake delete failed report=${reportId}: ${err?.message}`);
    }
  };
  let intakePaths = [];
  const failDocumentType = async () => {
    await supabase.from("reports").update({ status: "failed", failure_stage: "document_type" }).eq("id", reportId);
    await supabase.from("usage_events").delete().eq("report_id", reportId);
    try {
      await supabase.from("usage_events").insert({
        user_id: r.owner_id,
        kind: "report_rejected",
        report_id: reportId,
        period_month: periodMonth()
      });
    } catch (err) {
      console.error(
        `[edge] rejection meter failed report=${reportId}: ${err?.message}`
      );
    }
    for (const p of intakePaths) await deleteIntake(p);
    return { ok: false, status: "failed", failure_stage: "document_type" };
  };
  const analyzeAndComplete = async (matches, ctxMeta, visionUsage) => {
    await setStatus("analyzing");
    let analysis;
    try {
      const ctx = await buildContext(supabase, r, deps.referenceYear, ctxMeta);
      analysis = await doAnalyze(matches, ctx, 1, region, {
        referenceYear: deps.referenceYear
      });
    } catch (err) {
      console.error(`[edge] analysis failed report=${reportId}: ${err?.message}`);
      return await fail("analysis");
    }
    await doStore(supabase, {
      reportId,
      ownerId: r.owner_id,
      matches,
      analysisOutput: analysis.output,
      modelUsed: analysis.meta.model_used,
      tokensIn: analysis.meta.tokens_in,
      tokensOut: analysis.meta.tokens_out,
      costUsd: analysis.meta.cost_usd,
      promptVersion: analysis.promptVersion,
      geminiKeyUsed: analysis.meta.gemini_key_used
    });
    const totalTokensIn = analysis.meta.tokens_in + (visionUsage?.tokensIn ?? 0);
    const totalTokensOut = analysis.meta.tokens_out + (visionUsage?.tokensOut ?? 0);
    const visionCost = visionUsage ? estimateCost("gemini-flash", visionUsage.tokensIn, visionUsage.tokensOut) : 0;
    await supabase.from("reports").update({
      tokens_in: totalTokensIn,
      tokens_out: totalTokensOut,
      cost_usd: analysis.meta.cost_usd + visionCost,
      // Clear the transient candidates — the final rows now live in
      // report_parameters; no duplicate health data is retained.
      review_candidates: null
    }).eq("id", reportId);
    await setStatus("complete");
    try {
      await doNotify(supabase, { id: r.id, owner_id: r.owner_id }, matches);
    } catch (err) {
      console.error(`[edge] onComplete emails failed report=${reportId}: ${err?.message}`);
    }
    return { ok: true, status: "complete" };
  };
  if (stage === "analyze") {
    const rc = r.review_candidates;
    const matches = rc?.matches ?? [];
    if (!matches.length) {
      console.error(`[edge] analyze stage with no candidates report=${reportId}`);
      return await fail("extraction");
    }
    return await analyzeAndComplete(
      matches,
      { ageBand: r.age_band ?? null, sex: r.sex ?? null },
      rc?.visionUsage ?? null
    );
  }
  try {
    await setStatus("ocr");
    let rows;
    let reportDate = null;
    let labName = null;
    let patientName = null;
    let ageBand2 = null;
    let sex = null;
    let inputKind = "pdf";
    let visionUsage;
    try {
      const files = await downloadAll(supabase, r);
      if (files.length === 0) throw new Error(`intake_missing:${reportId}`);
      intakePaths = files.map((f) => f.path);
      const kind = classifyInput(files[0].mimeType, files[0].filename);
      if (kind === "pdf") {
        inputKind = "pdf";
        const file = files[0];
        const extracted = await doExtractPdf(file.buffer);
        if (!extracted.rawText || extracted.rawText.trim().length === 0) {
          throw new Error(`no_text_extracted:${reportId}`);
        }
        const gate = checkLabReportStructure(extracted.rawText);
        if (!gate.isLabReport) {
          throw new DocumentGateRejection(gate, "pdf", "structure");
        }
        reportDate = extractReportDate(extracted.rawText);
        labName = extractLabName(extracted.rawText);
        patientName = extractPatientName(extracted.rawText);
        const as = extractAgeSex(extracted.rawText);
        ageBand2 = as.ageBand;
        sex = as.sex;
        await deleteIntake(file.path);
        const ocr = { rawText: extracted.rawText, pages: [], avgConfidence: 1 };
        let structuredRows = null;
        if (doStructured) {
          try {
            const scrubbed = scrubForExtraction(extracted.rawText, patientName);
            structuredRows = await doStructured(scrubbed);
          } catch (sErr) {
            console.error(`[extract2] structured path threw report=${reportId}: ${sErr?.message}`);
            structuredRows = null;
          }
        }
        if (structuredRows && structuredRows.length > 0) {
          rows = structuredRows;
          console.log(`[extract2][path=structured] report=${reportId} rows=${rows.length}`);
        } else {
          rows = doExtract(ocr);
          console.log(`[extract2][path=regex] report=${reportId} rows=${rows.length}`);
        }
      } else if (kind === "image") {
        inputKind = "image";
        const perPage = [];
        const candidateRows = [];
        let usageIn = 0;
        let usageOut = 0;
        let usageModel = "";
        for (let idx = 0; idx < files.length; idx++) {
          const file = files[idx];
          const pageNo = idx + 1;
          const onlyPage = files.length === 1;
          if (file.buffer.byteLength > MAX_IMAGE_BYTES) {
            if (onlyPage) throw new Error(`image_too_large:${file.buffer.byteLength}`);
            await deleteIntake(file.path);
            continue;
          }
          const heuristic = imageHeuristicGate(file.buffer, file.mimeType);
          if (!heuristic.ok) {
            if (onlyPage) {
              throw new DocumentGateRejection(
                { signals: heuristic.signals },
                "image",
                "image_heuristic"
              );
            }
            await deleteIntake(file.path);
            continue;
          }
          let extraction;
          try {
            extraction = await doVision(file.buffer, file.mimeType);
          } catch (visErr) {
            if (onlyPage) throw visErr;
            await deleteIntake(file.path);
            continue;
          }
          await deleteIntake(file.path);
          perPage.push(extraction);
          usageIn += extraction.usage?.tokensIn ?? 0;
          usageOut += extraction.usage?.tokensOut ?? 0;
          usageModel = extraction.usage?.model ?? usageModel;
          if (!reportDate && extraction.reportDate) {
            reportDate = parseDateToken(extraction.reportDate);
          }
          if (!labName && extraction.labName) {
            labName = sanitizeLabName(extraction.labName);
          }
          if (!patientName && extraction.patientName) patientName = extraction.patientName;
          if (ageBand2 === null) {
            const ageNum = parseAgeYears(extraction.age);
            if (ageNum !== null) ageBand2 = ageToBand(ageNum);
          }
          if (!sex) sex = normalizeSexPrinted(extraction.sex);
          for (const c of visionRowsToCandidates(extraction.rows)) {
            candidateRows.push({ ...c, sourcePage: pageNo });
          }
        }
        if (perPage.length === 0) throw new Error(`all_pages_unreadable:${reportId}`);
        const mergedText = perPage.map(visionExtractionToText).join("\n");
        const visionGate = checkLabReportStructure(mergedText);
        if (!visionGate.isLabReport) {
          throw new DocumentGateRejection(visionGate, "image", "structure");
        }
        visionUsage = { tokensIn: usageIn, tokensOut: usageOut, model: usageModel || "gemini-flash" };
        rows = candidateRows;
      } else {
        throw new Error(`unsupported_input:${files[0].mimeType || files[0].filename}`);
      }
    } catch (err) {
      if (err instanceof DocumentGateRejection) {
        console.error(
          `[edge] document rejected report=${reportId} kind=${err.kind} tier=${err.tier}: ${err.gate.signals.join(",")}`
        );
        return await failDocumentType();
      }
      console.error(`[edge] ocr failed report=${reportId}: ${err?.message}`);
      return await fail("ocr");
    }
    await setStatus("extracting");
    let matches;
    let panelSummary = [];
    try {
      const allMatches = await doCanon(rows, supabase, region);
      matches = dedupeMatches(allMatches.filter(keepQualityMatch));
      if (!matches.length) throw new Error("no_parameters_extracted");
      panelSummary = derivePanelSummary(matches);
    } catch (err) {
      console.error(`[edge] extraction failed report=${reportId}: ${err?.message}`);
      return await fail("extraction");
    }
    await supabase.from("reports").update({
      report_date: reportDate,
      lab_name: labName,
      panel_summary: panelSummary,
      patient_name: patientName ? encrypt(patientName) : null,
      // Phase 4 — the age BAND (never the exact age) + sex, or null when absent.
      age_band: ageBand2,
      sex,
      input_kind: inputKind
    }).eq("id", reportId);
    if (inputKind === "image") {
      await supabase.from("reports").update({
        review_candidates: { matches, visionUsage: visionUsage ?? null },
        status: "review"
      }).eq("id", reportId);
      return { ok: true, status: "review" };
    }
    return await analyzeAndComplete(matches, { ageBand: ageBand2, sex }, visionUsage);
  } catch (err) {
    console.error(`[edge] unexpected failure report=${reportId}: ${err?.message}`);
    return await fail("pipeline");
  }
}
function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" }
  });
}
async function handleRequest(req, deps = {}) {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  const provided = req.headers.get("x-internal-secret");
  const expected = deps.internalSecret ?? process.env.INTERNAL_API_SECRET;
  if (!expected || provided !== expected) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid body" }, 400);
  }
  const reportId = body?.reportId;
  if (!reportId || typeof reportId !== "string") {
    return jsonResponse({ error: "reportId required" }, 400);
  }
  const stage = body?.stage === "analyze" ? "analyze" : deps.stage;
  const result = await runEdgePipeline(reportId, { ...deps, stage });
  return jsonResponse(result, 200);
}
export {
  DocumentGateRejection,
  classifyInput,
  derivePanelSummary,
  handleRequest,
  keepQualityMatch,
  runEdgePipeline,
  visionExtractionToText,
  visionRowsToCandidates
};
