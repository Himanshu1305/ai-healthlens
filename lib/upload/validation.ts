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
