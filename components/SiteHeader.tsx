import Link from "next/link";
import { brand } from "@/lib/brand";
import { HeaderNav } from "@/components/HeaderNav";

/** Minimal, warm header. Brand identity comes only from lib/brand.ts. */
export function SiteHeader() {
  return (
    <header className="border-b border-hairline">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="font-serif text-lg font-semibold tracking-tight text-ink"
        >
          {brand.name}
        </Link>
        <HeaderNav />
      </div>
    </header>
  );
}
