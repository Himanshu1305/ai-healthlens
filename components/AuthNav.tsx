"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

/**
 * Auth-aware nav as a CLIENT island so the shared header stays static-friendly
 * (server components in the layout must not force dynamic rendering, which would
 * break the legal pages' build-time file reads on Workers).
 */
export function AuthNav() {
  const t = useTranslations("nav");
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    try {
      const supabase = createClient();
      supabase.auth
        .getUser()
        .then(({ data }) => {
          setSignedIn(!!data.user);
          setReady(true);
        })
        .catch(() => setReady(true));
      const { data } = supabase.auth.onAuthStateChange((_e, session) =>
        setSignedIn(!!session?.user),
      );
      unsub = () => data.subscription.unsubscribe();
    } catch {
      setReady(true);
    }
    return () => unsub?.();
  }, []);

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

  if (!ready || !signedIn) {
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
