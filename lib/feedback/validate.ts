/**
 * Pure validation for POST /api/feedback (kept separate so it is unit-tested
 * without a server). Never trusts the client: every field is length-capped,
 * control characters are removed, and anything unexpected is dropped.
 */
export type FeedbackKind = "report" | "general";
export type FeedbackRating = "up" | "down";

export interface FeedbackInput {
  kind: FeedbackKind;
  rating: FeedbackRating | null;
  message: string | null;
  reportId: string | null;
  page: string | null;
  locale: string | null;
  email: string | null;
}

export const MAX_MESSAGE = 2000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const LOCALE = /^[a-z]{2}(-[A-Za-z]{2})?$/;

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(CONTROL, "").trim();
  return s ? s.slice(0, max) : null;
}

export function parseFeedback(body: unknown): { ok: true; value: FeedbackInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "bad_body" };
  const b = body as Record<string, unknown>;
  const kind: FeedbackKind = b.kind === "report" ? "report" : "general";
  const rating: FeedbackRating | null = b.rating === "up" || b.rating === "down" ? b.rating : null;
  const message = cleanText(b.message, MAX_MESSAGE);
  if (!rating && !message) return { ok: false, error: "empty" };
  const reportId = typeof b.reportId === "string" && UUID.test(b.reportId) ? b.reportId.toLowerCase() : null;
  if (kind === "report" && !reportId) return { ok: false, error: "bad_report" };
  const rawPage = cleanText(b.page, 300);
  const page = rawPage && rawPage.startsWith("/") && !rawPage.startsWith("//") ? rawPage : null;
  const loc = cleanText(b.locale, 10);
  const locale = loc && LOCALE.test(loc) ? loc : null;
  const em = cleanText(b.email, 254);
  const email = em && EMAIL.test(em) ? em : null;
  return { ok: true, value: { kind, rating, message, reportId, page, locale, email } };
}
