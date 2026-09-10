"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Languages, X } from "lucide-react";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";

/**
 * LanguagePreferenceBanner — Session 4 Task 2. On an English parameter page, when
 * the reader has set a language preference AND a version of THIS page exists in
 * that language, offer a calm one-line switch. NEVER auto-redirects — the switch
 * is always user-initiated. Dismissible; the dismissal is per-session
 * (sessionStorage), keyed by slug, so it does not nag on the same page again.
 *
 * `available` is the list of live non-English versions for this slug (computed on
 * the server via liveLanguagesFor); the client matches it against the stored
 * preference. Shows nothing for an "en" preference or when no version matches.
 */
export function LanguagePreferenceBanner({
  slug,
  available,
}: {
  slug: string;
  /** Live non-English versions for this slug: code → { native, href }. */
  available: Array<{ code: string; native: string; href: string }>;
}) {
  const { lang, ready, setLang } = useLanguagePreference();
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);

  const match = available.find((a) => a.code === lang);

  useEffect(() => {
    if (!ready || lang === "en" || !match) return;
    try {
      setDismissed(sessionStorage.getItem(`rmr_lang_banner_dismissed_${slug}`) === "1");
    } catch {
      setDismissed(false);
    }
  }, [ready, lang, match, slug]);

  // SSR + pre-ready + English preference + no matching version → render nothing.
  if (!ready || lang === "en" || !match || dismissed) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(`rmr_lang_banner_dismissed_${slug}`, "1");
    } catch {
      /* ignore */
    }
    setDismissed(true);
  };

  const onSwitch = () => {
    setLang(match.code); // persist the choice they just acted on
    router.push(match.href);
  };

  return (
    <div
      data-testid="lang-pref-banner"
      data-lang={match.code}
      className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-brand/20 bg-brand/5 p-3 text-sm"
    >
      <span className="flex items-center gap-2 text-ink/80">
        <Languages className="size-4 shrink-0 text-brand" aria-hidden />
        This page is available in{" "}
        <span lang={match.code} className="font-medium text-ink">
          {match.native}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onSwitch}
          data-testid="lang-pref-switch"
          className="rounded-md bg-brand px-3 py-1.5 font-medium text-brand-foreground hover:opacity-95"
        >
          Switch
        </button>
        <button
          type="button"
          onClick={dismiss}
          data-testid="lang-pref-dismiss"
          aria-label="Dismiss"
          className="rounded-md p-1.5 text-muted hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      </span>
    </div>
  );
}
