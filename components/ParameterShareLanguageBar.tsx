import Link from "next/link";
import { WhatsAppShareButton } from "@/components/WhatsAppShareButton";

/**
 * ParameterShareLanguageBar — UX FIX 2. A prominent, bold two-row bar placed
 * immediately below the answer-first block on every parameter page:
 *   Row 1 — "Share this page:" + WhatsApp share (language-specific URL/message).
 *   Row 2 — "Read in your language:" + a pill per language that ACTUALLY has a page
 *           for this parameter (so no pill ever 404s); the current page is marked
 *           active. Uses existing design tokens; RTL-aware via the `dir` prop.
 */
export interface ShareLanguage {
  code: string;
  native: string;
  href: string;
}

export function ParameterShareLanguageBar({
  shareMessage,
  shareLabel,
  shareRowLabel = "Share this page",
  langRowLabel = "Read in your language",
  languages,
  activeCode,
  dir = "ltr",
}: {
  shareMessage: string;
  shareLabel: string;
  shareRowLabel?: string;
  langRowLabel?: string;
  languages: ShareLanguage[];
  activeCode: string;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div
      data-testid="param-share-lang-bar"
      dir={dir}
      // D4: no mt-* in components — callers own vertical spacing (space-y parent
      // or an explicit wrapper on the mt-convention pages).
      className="space-y-3 rounded-xl border border-hairline bg-surface p-4"
    >
      {/* Row 1 — share */}
      <div className="flex flex-wrap items-center gap-2" data-testid="share-row">
        <span className="text-sm font-semibold text-ink">{shareRowLabel}:</span>
        <WhatsAppShareButton message={shareMessage} label={shareLabel} lang={dir === "rtl" ? "ar" : undefined} />
      </div>

      {/* Row 2 — languages (only the ones that have a page for this parameter) */}
      {languages.length > 1 && (
        <div className="flex flex-wrap items-center gap-2" data-testid="lang-row">
          <span className="text-sm font-semibold text-ink">{langRowLabel}:</span>
          <ul className="flex flex-wrap gap-1.5">
            {languages.map((l) => {
              const active = l.code === activeCode;
              return (
                <li key={l.code}>
                  <Link
                    href={l.href}
                    hrefLang={l.code}
                    lang={l.code}
                    aria-current={active ? "page" : undefined}
                    data-testid={`lang-pill-${l.code}`}
                    data-active={active ? "true" : undefined}
                    className={
                      active
                        ? "inline-flex rounded-full border border-brand bg-brand/10 px-3 py-1 text-sm font-bold text-brand"
                        : "inline-flex rounded-full border border-hairline px-3 py-1 text-sm font-medium text-ink hover:border-brand/50"
                    }
                  >
                    {l.native}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
