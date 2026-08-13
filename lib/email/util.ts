/** lib/email/util.ts — email helpers (pure). */

export function emailPrefix(email?: string | null): string | undefined {
  if (!email) return undefined;
  const at = email.indexOf("@");
  return at > 0 ? email.slice(0, at) : undefined;
}

/** Name fallback: displayName → email prefix → "there". */
export function resolveName(
  displayName?: string | null,
  email?: string | null,
): string {
  const dn = displayName?.trim();
  if (dn) return dn;
  return emailPrefix(email) ?? "there";
}

/** Escape user-provided values before inserting into email HTML (no XSS). */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Domain only — for privacy-safe logging (never log the full recipient). */
export function recipientDomain(email: string): string {
  const at = email.indexOf("@");
  return at >= 0 ? email.slice(at + 1) : "unknown";
}
