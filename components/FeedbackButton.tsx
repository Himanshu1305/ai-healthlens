"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare } from "lucide-react";

/**
 * Small "Feedback" pill fixed to the bottom corner of every page (beta). It
 * links to /feedback and remembers which page it came from. Hidden on the
 * feedback page itself, on shared report links, and when printing. The label
 * comes from the server (root layout) so native homepages get their language.
 */
export function FeedbackButton({ label }: { label: string }) {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/feedback") || pathname.startsWith("/share/")) return null;
  return (
    <Link
      href={`/feedback?from=${encodeURIComponent(pathname)}`}
      data-testid="feedback-button"
      data-print-hide
      className="fixed bottom-4 end-4 z-30 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink shadow-md hover:bg-brand-wash print:hidden"
    >
      <MessageSquare className="size-4 text-brand" aria-hidden />
      {label}
    </Link>
  );
}
