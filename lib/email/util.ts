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

/**
 * Derive a readable plain-text alternative from an email's HTML (B7). Gmail and
 * Outlook treat a text part as a positive deliverability signal, and some
 * clients render it exclusively. Links are preserved as "label (url)" so the
 * text version is genuinely actionable, not just stripped markup.
 */
export function htmlToText(html: string): string {
  return (
    html
      // Drop the hidden preheader span and <style>/<head> noise entirely.
      .replace(/<span[^>]*display:none[^>]*>[\s\S]*?<\/span>/gi, "")
      .replace(/<(head|style|title)[\s\S]*?<\/\1>/gi, "")
      // Preserve anchors as "label (href)".
      .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href, label) => {
        const text = label.replace(/<[^>]+>/g, "").trim();
        return text && text !== href ? `${text} (${href})` : href;
      })
      // Block-level ends → newlines; <br> → newline.
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|table)>/gi, "\n")
      // Bullets for list items.
      .replace(/<li\b[^>]*>/gi, "• ")
      // Strip every remaining tag.
      .replace(/<[^>]+>/g, "")
      // Decode the entities we emit.
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ")
      // Tidy whitespace.
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim()
  );
}
