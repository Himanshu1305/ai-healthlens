/**
 * lib/share/token.ts — NIGHT5 Task 20. Pure logic for the time-limited shareable
 * doctor link. No I/O — the routes do the Supabase reads/writes and call these.
 */

/** A shared link lives for 72 hours from creation. */
export const SHARE_LINK_TTL_HOURS = 72;

/** The expiry ISO for a link created at `nowISO` (now + 72h). */
export function shareLinkExpiry(nowISO: string): string {
  return new Date(new Date(nowISO).getTime() + SHARE_LINK_TTL_HOURS * 3600 * 1000).toISOString();
}

export type SharedLinkVerdict = "valid" | "expired" | "not_found";

/**
 * Decide what a `/share/[token]` request should render. `found` is false when the
 * token does not exist (or the table is absent — dormant-safe). `expiresAtISO` is
 * the stored expiry. A link is valid strictly BEFORE its expiry instant.
 */
export function decideSharedLink(args: {
  found: boolean;
  expiresAtISO?: string | null;
  nowISO: string;
}): SharedLinkVerdict {
  if (!args.found || !args.expiresAtISO) return "not_found";
  const now = new Date(args.nowISO).getTime();
  const exp = new Date(args.expiresAtISO).getTime();
  if (!Number.isFinite(exp)) return "not_found";
  return now < exp ? "valid" : "expired";
}

/** A UUID token (v4 shape). Server-supplied; validated before any DB hit. */
export function isValidShareToken(token: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);
}

/** The absolute share URL for a token. */
export function buildShareUrl(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/\/$/, "")}/share/${token}`;
}

/** The WhatsApp pre-filled message (encoded) linking to a share URL. */
export function whatsappShareMessage(shareUrl: string): string {
  const text = `Here is my blood test summary for our appointment: ${shareUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
