/**
 * lib/upload/validation.ts — file validation + storage path (pure, testable).
 * Shared by the client upload form and the /api/reports route.
 */
export const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15MB
export const ALLOWED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;
export const MAX_PDF_PAGES = 10;

export type FileMeta = { type: string; size: number };
export type FileValidation =
  | { ok: true }
  | { ok: false; reason: "missing" | "type" | "size" };

export function validateUpload(file?: FileMeta | null): FileValidation {
  if (!file) return { ok: false, reason: "missing" };
  if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) {
    return { ok: false, reason: "type" };
  }
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: "size" };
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
