"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { brand } from "@/lib/brand";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useSignedIn } from "@/hooks/use-signed-in";
import { useSidebar } from "@/components/sidebar/SidebarContext";
import type { HomeLang } from "@/lib/i18n/home-lang";

export interface NativeHeaderLabels {
  tests: string;
  languages: string;
  families: string;
  pricing: string;
  signIn: string;
  upload: string;
  openMenu: string;
  closeMenu: string;
  chooseLanguage: string;
}

/**
 * NativeHeader — the short header of a native homepage. Only links whose label we
 * can say in that language. Signed-in visitors keep the sidebar hamburger.
 */
export function NativeHeader({ lang, labels }: { lang: HomeLang; labels: NativeHeaderLabels }) {
  const { view } = useSignedIn();
  const { openDrawer } = useSidebar();
  const [open, setOpen] = useState(false);
  const links = [
    { href: `/${lang}/parameters`, label: labels.tests },
    { href: "/languages", label: labels.languages },
    { href: "/parents-health", label: labels.families },
    { href: "/pricing", label: labels.pricing },
    ...(view === "signed-out" ? [{ href: "/login", label: labels.signIn }] : []),
  ];
  const signedIn = view === "signed-in";

  return (
    <div className="border-b border-hairline" data-testid="native-header">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href={`/${lang}`} data-testid="brand-lockup" className="flex items-center gap-2 text-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" aria-hidden="true" width={28} height={28} className="size-7 shrink-0" />
          <span dir="ltr" className="font-serif text-lg font-semibold tracking-tight">{brand.name}</span>
        </Link>
        <div className="flex items-center gap-3 lg:gap-5">
          <nav className="hidden items-center gap-5 text-sm lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="whitespace-nowrap text-muted hover:text-ink">
                {l.label}
              </Link>
            ))}
          </nav>
          <LanguageSelector label={labels.chooseLanguage} />
          <Link href="/upload" className="hidden shrink-0 whitespace-nowrap rounded-md bg-brand px-3 py-2 text-sm font-medium text-brand-foreground hover:opacity-95 sm:inline-flex">
            {labels.upload}
          </Link>
          <button
            type="button"
            aria-label={labels.openMenu}
            aria-expanded={open}
            onClick={signedIn ? openDrawer : () => setOpen((v) => !v)}
            className={`inline-flex size-11 items-center justify-center rounded-md border border-hairline text-ink ${signedIn ? "md:hidden" : "lg:hidden"}`}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-hairline px-4 py-2 lg:hidden" data-testid="native-menu">
          <ul>
            {[...links, { href: "/upload", label: labels.upload }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-surface">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
