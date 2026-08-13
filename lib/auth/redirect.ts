/**
 * lib/auth/redirect.ts — open-redirect prevention (pure, testable).
 *
 * A `next` redirect target is only safe if it is a same-origin absolute PATH:
 * it must start with a single "/", must not be protocol-relative ("//" or "/\"),
 * and must not smuggle a scheme ("://"). Everything else is rejected.
 */
export function isSafeNext(next: string | null | undefined): next is string {
  if (!next || typeof next !== "string") return false;
  if (!next.startsWith("/")) return false;
  if (next.startsWith("//") || next.startsWith("/\\")) return false;
  if (next.includes("://")) return false;
  if (next.includes("\\")) return false;
  return true;
}

export function sanitizeNext(
  next: string | null | undefined,
  fallback = "/dashboard",
): string {
  return isSafeNext(next) ? next : fallback;
}
