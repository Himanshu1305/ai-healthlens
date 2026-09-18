import Link from "next/link";
import { brand } from "@/lib/brand";
import { HeaderNav } from "@/components/HeaderNav";
import { getNavPanels } from "@/lib/nav-panels";

/**
 * Minimal, warm header. The lockup composes the mark (an image) and the
 * wordmark (LIVE text in Fraunces) separately — deliberately no lockup SVG, so
 * the name stays selectable, scalable and read once by screen readers. The mark
 * is decorative (`aria-hidden`, empty alt): the adjacent wordmark already names
 * the brand, so a screen reader must not hear "ReadMyReport" twice. If the SVG
 * fails to load the wordmark still identifies the product. Identity strings come
 * only from lib/brand.ts.
 */
export function SiteHeader() {
  return (
    <header className="border-b border-hairline">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          data-testid="brand-lockup"
          className="flex items-center gap-2 text-ink"
        >
          {/* Decorative mark — the wordmark beside it carries the accessible name. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.svg"
            alt=""
            aria-hidden="true"
            width={28}
            height={28}
            className="size-7 shrink-0"
          />
          <span className="font-serif text-lg font-semibold tracking-tight">
            {brand.name}
          </span>
        </Link>
        <HeaderNav navPanels={getNavPanels()} />
      </div>
    </header>
  );
}
