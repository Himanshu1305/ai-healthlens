/**
 * lib/upload/validation.ts — file validation + storage path (pure, testable).
 * Shared by the client upload form and the /api/reports route.
 */
export const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15MB (PDFs)
// Images are gated tighter than PDFs: a phone photo is typically 2–8MB, and a
// very large image costs more vision tokens and is likelier to time out. 10MB is
// a generous ceiling that keeps cost + timeout risk bounded; over it we ask the
// user to reduce the resolution (or upload the PDF instead).
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB (photographs)

export const ALLOWED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

// iPhones photograph in HEIC by default. Gemini vision cannot reliably read it,
// so rather than accept it and fail silently we reject it with a message telling
// the user how to convert (Settings → Camera → Formats → Most Compatible, or take
// a screenshot). Detected by mime OR extension (browsers vary on the HEIC mime).
export const HEIC_MIME = ["image/heic", "image/heif"];

export type FileMeta = { type: string; size: number; name?: string };
export type FileValidation =
  | { ok: true }
  | { ok: false; reason: "missing" | "type" | "size" | "heic" };

function isImage(type: string): boolean {
  return type.startsWith("image/");
}

export function validateUpload(file?: FileMeta | null): FileValidation {
  if (!file) return { ok: false, reason: "missing" };
  const name = (file.name ?? "").toLowerCase();
  if (HEIC_MIME.includes(file.type) || /\.(heic|heif)$/.test(name)) {
    return { ok: false, reason: "heic" };
  }
  if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) {
    return { ok: false, reason: "type" };
  }
  // Per-type size ceiling: images are capped tighter than PDFs.
  const cap = isImage(file.type) ? MAX_IMAGE_BYTES : MAX_FILE_BYTES;
  if (file.size > cap) return { ok: false, reason: "size" };
  return { ok: true };
}

/** Make a filename safe for a storage key; never empty. */
export function sanitizeFilename(name: string): string {
  const cleaned = (name || "")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_.]+/, "")
    .slice(0, 120);
  return cleaned || "upload";
}

/** Storage key: `{userId}/{reportId}/{file}` or `anon/{reportId}/{file}`. */
export function buildStoragePath(
  ownerId: string | null,
  reportId: string,
  filename: string,
): string {
  const prefix = ownerId ?? "anon";
  return `${prefix}/${reportId}/${sanitizeFilename(filename)}`;
}

// --- Multi-page image uploads (MULTIPAGE Part B) ------------------------------
/**
 * A cap of 10 images per upload. This is a COST + LATENCY ceiling, not a UX best
 * practice: each image is its own vision (Gemini) call — meaningfully more
 * expensive than free PDF text extraction — and ten sequential vision calls is
 * already a long processing wait inside the Edge Function's time budget.
 */
export const MAX_PAGES = 10;

/**
 * A total-size ceiling across all pages of one upload. Ten images at the 10MB
 * per-image cap would be 100MB — too much to move + transcribe within the Edge
 * Function's time limit. 50MB comfortably fits ten typical phone photos (2–5MB
 * each) while bounding the worst case. The per-image 10MB cap still applies to
 * each page individually.
 */
export const MAX_TOTAL_UPLOAD_BYTES = 50 * 1024 * 1024;

export type MultiValidation =
  | { ok: true; count: number }
  | { ok: false; reason: "missing" | "type" | "size" | "heic" | "too_many" | "total_size"; index?: number };

/**
 * Validate a set of page files for ONE report. Every file must pass the
 * single-file rules; the set must not exceed MAX_PAGES or MAX_TOTAL_UPLOAD_BYTES.
 * PDFs are single-file only (multi-page lives inside the one PDF), so a set with
 * more than one file must be all images.
 */
export function validateUploadSet(files: FileMeta[]): MultiValidation {
  if (!files || files.length === 0) return { ok: false, reason: "missing" };
  if (files.length > MAX_PAGES) return { ok: false, reason: "too_many" };
  // A multi-file set must be all images (a PDF is always a single upload).
  if (files.length > 1 && files.some((f) => !isImage(f.type))) {
    return { ok: false, reason: "type" };
  }
  let total = 0;
  for (let i = 0; i < files.length; i++) {
    const v = validateUpload(files[i]);
    if (!v.ok) return { ok: false, reason: v.reason, index: i };
    total += files[i].size;
  }
  if (total > MAX_TOTAL_UPLOAD_BYTES) return { ok: false, reason: "total_size" };
  return { ok: true, count: files.length };
}

/**
 * Storage key for page `index` (0-based) of a multi-image report. A zero-padded
 * `page-NN__` prefix makes `storage.list()` sorted by name yield the pages in
 * capture order — the order is recorded in the key itself, so no separate table
 * is needed (intake files are transient and deleted after extraction).
 */
export function buildPageStoragePath(
  ownerId: string | null,
  reportId: string,
  index: number,
  filename: string,
): string {
  const padded = String(index + 1).padStart(2, "0");
  return buildStoragePath(ownerId, reportId, `page-${padded}__${filename}`);
}

/**
 * Recover the 1-based page number from a `page-NN__…` storage name (else 0).
 * `sanitizeFilename` collapses the `__` delimiter to a single `_`, so match one
 * or more underscores after the digits.
 */
export function pageNumberFromName(name: string): number {
  const m = /(?:^|\/)page-(\d{2,})_+/.exec(name ?? "");
  return m ? Number.parseInt(m[1], 10) : 0;
}
