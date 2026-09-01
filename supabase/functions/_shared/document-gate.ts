/**
 * supabase/functions/_shared/document-gate.ts — the shared, ZERO-COST structural
 * detector that decides whether extracted text is a blood/urine LAB REPORT before
 * the pipeline spends money on canonicalisation + the Gemini analysis call.
 *
 * WHY (economic design): classification must gate extraction, never follow it.
 * On the PDF path this runs on FREE unpdf text, so a non-lab-report costs nothing.
 * On the image path this runs on the vision TRANSCRIPTION (after the unavoidable
 * transcription call) but BEFORE the expensive analysis call. The SAME function
 * serves both paths so their behaviour can never diverge.
 *
 * CALIBRATED against the real report text seen in this project's fixtures — the
 * units (g/dL, mg/dL, %, fL, million/µL, mmol/L, ng/mL, mIU/L, µIU/mL, …) and the
 * range shapes ("13.0 - 17.0", "4.0 - 5.7", "12 to 15", "< 5.7") that actually
 * appear, not guessed thresholds.
 *
 * PRINCIPLE (1.3): this is a REJECTOR of obviously-wrong documents, NOT a strict
 * validator. When signals are ambiguous it returns `low` confidence and PASSES —
 * a borderline case failing further downstream (0 parameters matched) is an
 * already-handled outcome, and is far better than rejecting a legitimate report
 * in an unfamiliar format. Pure function: no I/O, no model, no PII stored.
 *
 * Runs in BOTH Deno (Edge Function) and Node (vitest): no Deno-only globals, no
 * `.ts` extensions, imports only via the `@/…` alias if needed (none here).
 */

export interface GateResult {
  /** Whether the text carries the structural signature of a lab report. */
  isLabReport: boolean;
  /** `low` = borderline PASS (logged for review); `high` = a confident decision. */
  confidence: "high" | "low";
  /** Human-readable signal breakdown, for debugging/logging (never PII). */
  signals: string[];
}

/**
 * Lab units that embed a slash (mg/dL, IU/L, million/µL, …). These are highly
 * specific — a slash-unit almost never appears in narrative prose — so each match
 * is a strong lab signal. Ordered longest-first only for readability; the count
 * is by occurrence, overlaps are fine.
 */
const SLASH_UNIT_RE =
  /(mg\/dl|mg\/l|g\/dl|gm\/dl|µg\/dl|ug\/dl|ng\/ml|ng\/dl|pg\/ml|µg\/l|ug\/l|mmol\/l|µmol\/l|umol\/l|miu\/ml|µiu\/ml|uiu\/ml|miu\/l|iu\/l|u\/l|meq\/l|ml\/min|cells\/µl|cells\/ul|million\/µl|million\/ul|lakh[s]?\/µl|lakh[s]?\/ul|\/µl|\/ul|\/hpf|\/cumm|\/cmm)/gi;

/**
 * Bare (slash-less) lab units — weaker individually (a stray "%" appears in
 * non-lab text) but meaningful in aggregate (a CBC differential is dense in %,
 * fL, pg). Counted toward the unit total, but the decision rules never let a
 * SINGLE bare unit alone pass.
 */
const BARE_UNIT_RE = /(\bfl\b|\bpg\b|\bfemtoliters?\b|%)/gi;

/** A numeric reference range: "13.0 - 17.0", "12–15", "3.5-5.5" (both sides numeric). */
const RANGE_DASH_RE = /\d+(?:\.\d+)?\s*[-–—]\s*\d+(?:\.\d+)?/g;
/** "12 to 15" worded ranges. */
const RANGE_TO_RE = /\d+(?:\.\d+)?\s+to\s+\d+(?:\.\d+)?/gi;
/** One-sided thresholds printed as a range: "< 5.7", "> 40", "≤ 200". */
const RANGE_THRESHOLD_RE = /[<>≤≥]\s*\d+(?:\.\d+)?/g;
/** Explicit range/interval vocabulary. */
const RANGE_KEYWORD_RE =
  /(reference\s*range|reference\s*interval|ref\.?\s*range|normal\s*range|bio\.?\s*ref\.?\s*interval|reference\s*value|normal\s*:|reference\s*:)/gi;

/**
 * Lab-report vocabulary — helps a value/range table that uses an unfamiliar unit
 * still read as a lab report. Never REQUIRED, only a corroborating signal.
 */
const LAB_VOCAB_RE =
  /(h[ae]moglobin|h[ae]matocrit|leucocyte|leukocyte|erythrocyte|platelet|cholesterol|triglyceride|glucose|creatinine|bilirubin|albumin|globulin|thyroid|\bt[s]?h\b|\bhba1c\b|\bwbc\b|\brbc\b|\bmcv\b|\bmch\b|\bldl\b|\bhdl\b|serum|plasma|specimen|\bcbc\b|complete blood count|lipid profile|differential count|\bresult\b|\bunits?\b|\bflag\b)/gi;

function countMatches(text: string, re: RegExp): number {
  const m = text.match(re);
  return m ? m.length : 0;
}

/** A token that is numeric-only (optionally a comparator prefix, no letters). */
const NUMERIC_TOKEN_RE = /^[<>≤≥]?\d[\d.,:%/–—-]*$/;

/**
 * Decide whether `rawText` has the structural signature of a lab report.
 *
 * Thresholds (calibrated against the real fixtures):
 *   - STRONG (isLabReport, `high`): two or more unit tokens AND at least one
 *     range pattern; OR three+ unit tokens; OR a dense value/range table
 *     (≥3 ranges AND numeric density ≥0.18). These are unmistakably lab reports —
 *     every real fixture (single- and multi-panel) lands here.
 *   - WEAK (isLabReport, `low`): a plausible-but-thin combination — ≥2 units, or
 *     one unit WITH a range, or one unit in number-dense text, or ≥2 ranges in
 *     number-dense text. Borderline → PASS + `low` (1.3), logged for review.
 *   - REJECT (`high`): none of the above — no lab signature. Empty/near-empty
 *     text, or narrative prose with at most an incidental number, lands here.
 */
export function checkLabReportStructure(rawText: string): GateResult {
  const text = (rawText ?? "").trim();
  const tokens = text.length ? text.split(/\s+/) : [];

  // Empty / near-empty — never a lab report.
  if (text.length < 12 || tokens.length < 5) {
    return {
      isLabReport: false,
      confidence: "high",
      signals: [`empty:len=${text.length},tokens=${tokens.length}`],
    };
  }

  const lower = text.toLowerCase();
  const unitCount = countMatches(lower, SLASH_UNIT_RE) + countMatches(lower, BARE_UNIT_RE);
  const rangeCount =
    countMatches(text, RANGE_DASH_RE) +
    countMatches(text, RANGE_TO_RE) +
    countMatches(text, RANGE_THRESHOLD_RE) +
    countMatches(lower, RANGE_KEYWORD_RE);
  const vocabCount = countMatches(lower, LAB_VOCAB_RE);
  const numericTokens = tokens.filter((t) => NUMERIC_TOKEN_RE.test(t)).length;
  const numericDensity = numericTokens / tokens.length;

  const signals = [
    `units:${unitCount}`,
    `ranges:${rangeCount}`,
    `labVocab:${vocabCount}`,
    `numericDensity:${numericDensity.toFixed(2)}`,
    `tokens:${tokens.length}`,
  ];

  const strong =
    (unitCount >= 2 && rangeCount >= 1) ||
    unitCount >= 3 ||
    (rangeCount >= 3 && numericDensity >= 0.18);

  if (strong) {
    return { isLabReport: true, confidence: "high", signals };
  }

  const weak =
    unitCount >= 2 ||
    (unitCount >= 1 && rangeCount >= 1) ||
    (unitCount >= 1 && numericDensity >= 0.15) ||
    (rangeCount >= 2 && numericDensity >= 0.15 && vocabCount >= 1);

  if (weak) {
    return { isLabReport: true, confidence: "low", signals };
  }

  return { isLabReport: false, confidence: "high", signals };
}

// -----------------------------------------------------------------------------
// IMAGE TIER-ONE HEURISTIC (no Gemini call) — Phase 3.1
// -----------------------------------------------------------------------------

export interface ImageHeuristicResult {
  /** false → reject at tier one, BEFORE any (paid) vision transcription call. */
  ok: boolean;
  signals: string[];
}

/**
 * Read an image's pixel dimensions from its header bytes only (PNG / JPEG /
 * WebP). No decoding, no library, no allocation of the pixel buffer — this is a
 * few header reads. Returns null when the dimensions cannot be determined (an
 * unknown container), in which case the heuristic PASSES conservatively.
 */
/** True when the bytes begin with a recognised image container magic (PNG/JPEG/WebP). */
export function hasImageSignature(bytes: Uint8Array): boolean {
  if (!bytes || bytes.length < 4) return false;
  // PNG
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return true;
  // WebP (RIFF????WEBP)
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return true;
  return false;
}

export function readImageSize(
  bytes: Uint8Array,
): { width: number; height: number } | null {
  if (!bytes || bytes.length < 24) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A, then IHDR with width@16, height@20 (BE uint32).
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    const width = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
    const height = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
    if (width > 0 && height > 0) return { width: width >>> 0, height: height >>> 0 };
    return null;
  }

  // JPEG: starts FF D8; scan the marker segments for a Start-Of-Frame.
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = bytes[i + 1];
      // SOF0..SOF15 carry the frame dimensions (excluding DHT=C4, JPG=C8, DAC=CC).
      if (
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc
      ) {
        const height = (bytes[i + 5] << 8) | bytes[i + 6];
        const width = (bytes[i + 7] << 8) | bytes[i + 8];
        if (width > 0 && height > 0) return { width, height };
        return null;
      }
      // Skip to the next marker using this segment's length.
      const len = (bytes[i + 2] << 8) | bytes[i + 3];
      if (len < 2) return null;
      i += 2 + len;
    }
    return null;
  }

  // WebP: "RIFF"????"WEBP". VP8X (extended) carries canvas size at offset 24.
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    const fourcc = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (fourcc === "VP8X" && bytes.length >= 30) {
      const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      return { width, height };
    }
    if (fourcc === "VP8 " && bytes.length >= 30) {
      // Lossy VP8: 16-bit width/height at offset 26/28 (14 low bits each).
      const width = ((bytes[27] << 8) | bytes[26]) & 0x3fff;
      const height = ((bytes[29] << 8) | bytes[28]) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    }
    return null;
  }

  return null;
}

/**
 * Tier-one image heuristic (Phase 3.1). Rejects ONLY the obviously-wrong case —
 * something that is not a document page at all — with NO Gemini call:
 *   - an extreme aspect ratio (a strip/panorama, or a photo of an object/person
 *     in an odd frame) — a printed page is roughly A4 (~1:1.41), never > 5:1
 *   - a page too small on its long edge to carry readable printed text
 *   - a large canvas that compressed to almost nothing (a solid colour / blank
 *     image) — near-zero bytes-per-pixel
 *
 * Conservative by design: when dimensions are unknown, or anything is
 * ambiguous, it PASSES to tier two (the vision + structural check). It must
 * never reject a skewed or imperfectly-framed real document photo.
 */
export function imageHeuristicGate(
  bytes: Uint8Array,
  mimeType?: string,
): ImageHeuristicResult {
  const mime = (mimeType ?? "").toLowerCase().split(";")[0].trim();
  const size = readImageSize(bytes);
  if (!size) {
    // A buffer that carries a real image SIGNATURE (PNG/JPEG/WebP magic) but is
    // impossibly small to be a genuine photo is corrupt — reject it. A buffer with
    // NO recognised signature is left alone (an unfamiliar-but-larger container, or
    // an upstream-handled case) — do not reject on a guess.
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
    `bpp:${bpp.toFixed(3)}`,
  ];

  // Extreme aspect ratio — not a document page.
  if (aspect > 5) {
    return { ok: false, signals: [...signals, "reject:aspect"] };
  }
  // Too small on the long edge to carry a readable printed report.
  if (longEdge < 200) {
    return { ok: false, signals: [...signals, "reject:tiny"] };
  }
  // A large canvas that compressed to almost nothing is a blank/solid image.
  if (pixels > 200_000 && bpp < 0.02) {
    return { ok: false, signals: [...signals, "reject:blank"] };
  }
  return { ok: true, signals };
}
