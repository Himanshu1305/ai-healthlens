"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSignedIn } from "@/hooks/use-signed-in";

/**
 * Auth-aware nav as a CLIENT island so the shared header stays static-friendly
 * (server components in the layout must not force dynamic rendering, which would
 * break the legal pages' build-time file reads on Workers).
 *
 * Signed-in state comes from `useSignedIn`, which reads the readable cookie the
 * middleware stamped on this request — synchronous, so this never renders the
 * "Sign in" link while loading (finding 1). A neutral placeholder holds the slot
 * until the state is known so the header layout does not shift.
 */
export function AuthNav() {
  const t = useTranslations("nav");
  const { view } = useSignedIn();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  async function signOut() {
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {
      /* ignore */
    }
    window.location.href = "/";
  }

  // Never default to "Sign in" while the state is unknown — hold a neutral slot.
  if (view === "loading") {
    return (
      <span
        data-testid="nav-auth-loading"
        aria-hidden
        className="inline-block h-5 w-14 rounded bg-surface"
      />
    );
  }

  if (view === "signed-out") {
    return (
      <Link
        href="/login"
        data-testid="nav-signin"
        className="text-muted hover:text-ink"
      >
        {t("signIn")}
      </Link>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        data-testid="nav-account"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 text-muted hover:text-ink"
      >
        {t("account")}
        <ChevronDown className="size-4" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 z-20 w-40 translate-y-2 rounded-md border border-hairline bg-surface py-1 shadow-sm">
          <Link
            href="/profile"
            data-testid="nav-profile"
            className="block px-3 py-2 text-sm text-ink hover:bg-paper"
          >
            {t("profile")}
          </Link>
          <Link
            href="/settings"
            className="block px-3 py-2 text-sm text-ink hover:bg-paper"
          >
            {t("settings")}
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-paper"
          >
            {t("signOut")}
          </button>
        </div>
      )}
    </div>
  );
}
