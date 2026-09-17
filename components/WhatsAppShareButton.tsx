import { MessageCircle } from "lucide-react";

/**
 * WhatsAppShareButton — NIGHT5 Task 21. A plain WhatsApp share link (wa.me) — no
 * JS, so it works on mobile (opens the app) and desktop (opens WhatsApp Web). The
 * caller passes the already-composed message (in the page's language) and the
 * absolute URL; special characters are encoded here. Not a native share sheet.
 */
export function WhatsAppShareButton({
  message,
  label,
  lang,
}: {
  /** The full pre-fill message INCLUDING the URL, in the page's language. */
  message: string;
  /** The visible button label, in the page's language. */
  label: string;
  lang?: string;
}) {
  const href = `https://wa.me/?text=${encodeURIComponent(message)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="whatsapp-share"
      lang={lang}
      className="inline-flex items-center gap-1.5 rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink hover:bg-surface"
    >
      <MessageCircle className="size-4 text-brand" aria-hidden />
      {label}
    </a>
  );
}
