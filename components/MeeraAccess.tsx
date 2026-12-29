"use client";

import Link from "next/link";
import { Sparkles, UserPlus } from "lucide-react";
import { useSignedIn } from "@/hooks/use-signed-in";
import { usePlan } from "@/hooks/use-plan";
import { hasProAccess, isPaid } from "@/lib/entitlements";

/**
 * MeeraAccess — SIDEBAR_PRICING Fix 2. A thin client wrapper around the /meera
 * page's static Pro callout that tailors the message to the visitor without making
 * the page dynamic (it stays a server component; this island reads the readable
 * auth/plan cookies client-side, the same pattern as the header/sidebar):
 *
 *   • signed-out  → the static Pro callout (children) PLUS a sign-up prompt
 *                   ("Ask Meera is available for Pro users. Sign up free to get
 *                   started.") → /signup. Never a broken/silent state.
 *   • free        → the static Pro callout (children) — that IS the upgrade nudge
 *                   (approved copy: "Meera is available on the Pro plan … upgrade
 *                   to Pro"). No fabricated "unlimited questions" claim.
 *   • pro/etc.    → a direct-entry callout ("You're on Pro — start with your
 *                   results.") → /upload, and the upgrade callout is hidden (no
 *                   nudge for someone who already has access).
 *
 * SSR + the first client render (view === "loading") render `children` unchanged,
 * so crawlers and the no-JS path always get the indexed Pro callout and there is
 * no hydration flash.
 */
export function MeeraAccess({ children }: { children: React.ReactNode }) {
  const { view } = useSignedIn();
  const { plan, ready: planReady } = usePlan();

  // Pro / unlimited / admin — direct entry, no upgrade nudge. (D4: no mt-* in
  // components — the page wrapper owns the top margin; inner spacing via space-y.)
  if (view === "signed-in" && planReady && hasProAccess(plan)) {
    return (
      <section
        data-testid="meera-pro-direct"
        className="space-y-2 rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-4 sm:p-5"
      >
        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
          <Sparkles className="size-5 shrink-0 text-brand" aria-hidden />
          {isPaid(plan) ? <>You&rsquo;re on Pro</> : <>Pro is free during the beta</>}
        </h2>
        <p className="text-sm text-muted">
          Ask Meera about any report you&rsquo;ve uploaded — start from your results.
        </p>
        <Link
          href="/upload"
          data-testid="meera-direct-cta"
          className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Start with your results →
        </Link>
      </section>
    );
  }

  // Signed-out and free (and the loading/SSR default) keep the static Pro callout.
  // space-y-3 separates the callout from the sign-up prompt (no mt-* — D4).
  return (
    <div className="space-y-3">
      {children}
      {view === "signed-out" && (
        <section
          data-testid="meera-signup-prompt"
          className="space-y-2 rounded-xl border border-hairline bg-surface p-4 sm:p-5"
        >
          <h2 className="flex items-center gap-2 font-serif text-base font-semibold text-ink">
            <UserPlus className="size-5 shrink-0 text-brand" aria-hidden />
            New to ReadMyReport?
          </h2>
          <p className="text-sm text-muted">
            Ask Meera is available for Pro users. Sign up free to get started.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/signup"
              data-testid="meera-signup-cta"
              className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
            >
              Sign up free →
            </Link>
            <Link
              href="/login"
              data-testid="meera-login-cta"
              className="inline-flex min-h-11 items-center rounded-md border border-hairline px-5 py-3 text-sm font-medium text-ink hover:bg-paper"
            >
              Log in
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
