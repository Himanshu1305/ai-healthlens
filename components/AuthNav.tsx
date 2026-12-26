"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { useSignedIn } from "@/hooks/use-signed-in";
import { usePlan } from "@/hooks/use-plan";
import { proTagVisible, adminLinkVisible } from "@/lib/auth/plan-cookie";
import { ProTag } from "@/components/ProTag";

/**
 * Auth-aware nav as a CLIENT island so the shared header stays static-friendly
 * (server components in the layout must not force dynamic rendering, which would
 * break the legal pages' build-time file reads on Workers).
 *
 * Signed-in state comes from `useSignedIn`, which reads the readable cookie the
 * middleware stamped on this request — synchronous, so this never renders the
 * "Sign in" link while loading (finding 1). A neutral placeholder holds the slot
 * until the state is known so the header layout does not shift.
 *
 * The Pro tag and Admin link (Phase 1) come from `usePlan`, which reads the
 * readable plan cookie the same way — never a client-side auth call (the FIXES3
 * finding). Both fail closed: no plan → no tag, no link.
 */
export function AuthNav() {
  const t = useTranslations("nav");
  const { view } = useSignedIn();
  const { plan, ready: planReady } = usePlan();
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
    // FIX-10 ROOT CAUSE: the server route cleared the httpOnly Supabase cookies
    // and the readable rmr_auth flag, but the BROWSER Supabase client persists its
    // own session in localStorage. That survived the server sign-out, so on the
    // next load onAuthStateChange fired with the stale session and RE-PROMOTED the
    // header to signed-in (useSignedIn promotes on any session?.user). Incognito
    // had no persisted session, which is why it "worked" there. Clear the client
    // session first (fires SIGNED_OUT → the dropdown disappears immediately), then
    // the server session, then hard-navigate so every RSC re-reads the cleared state.
    try {
      await createClient().auth.signOut();
    } catch {
      /* ignore — still clear the server session below */
    }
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

  // Plan-derived affordances (Phase 1). Painted only once the readable plan
  // cookie has been read (planReady) so a free user never flashes a Pro tag
  // during hydration; both fail closed to hidden when the plan is unknown.
  const showProTag = planReady && proTagVisible(plan);
  const showAdmin = planReady && adminLinkVisible(plan);

  return (
    <div className="flex items-center gap-4">
      {/* Authenticated nav: Ask Meera for every signed-in user (free users reach
          the upsell on /meera, never a broken state — OVERNIGHT Phase 3 / N5). */}
      <Link
        href="/meera"
        data-testid="nav-ask-meera"
        className="text-muted hover:text-ink"
      >
        {t("askMeera")}
      </Link>
      {showProTag && <ProTag />}
      {showAdmin && (
        <Link
          href="/admin"
          data-testid="nav-admin"
          className="text-muted hover:text-ink"
        >
          {t("admin")}
        </Link>
      )}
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
          <div className="absolute right-0 z-20 w-56 translate-y-2 rounded-md border border-hairline bg-surface py-1 shadow-sm">
            {/* Finding F: the Dashboard was reachable only by typing the URL.
                Surface it for every signed-in user, first in the account menu. */}
            {/* Close the menu on selection — the dropdown lives in the persistent
                layout, so client-side navigation does not remount it; without this
                the menu would stay open after clicking an item. */}
            <Link
              href="/dashboard"
              data-testid="nav-dashboard"
              onClick={() => setOpen(false)}
              className="block px-3 py-2 text-sm text-ink hover:bg-paper"
            >
              {t("dashboard")}
            </Link>
            <Link
              href="/dashboard/questions"
              data-testid="nav-questions"
              onClick={() => setOpen(false)}
              className="block px-3 py-2 text-sm text-ink hover:bg-paper"
            >
              {t("questionsNotebook")}
            </Link>
            <Link
              href="/profile"
              data-testid="nav-profile"
              onClick={() => setOpen(false)}
              className="block px-3 py-2 text-sm text-ink hover:bg-paper"
            >
              {t("profile")}
            </Link>
            <Link
              href="/settings"
              data-testid="nav-settings"
              onClick={() => setOpen(false)}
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
    </div>
  );
}
