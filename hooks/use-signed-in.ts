"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  decideAuthView,
  initialAuthState,
  parseAuthCookie,
  type AuthView,
} from "@/lib/auth/auth-cookie";

/**
 * useSignedIn — the header's signed-in state, without racing hydration.
 *
 * First render reads the readable `rmr_auth` cookie the middleware stamped on
 * this very request (synchronous, no network), so a signed-in user is correct
 * immediately and the "Sign in" fallback is NEVER shown while loading. The mount
 * effect re-reads the cookie (covers the SSR→client handoff) and subscribes to
 * Supabase auth changes so a sign-in/out anywhere updates the header live. It
 * never falls back to signed-out on error — an unknown stays `loading`.
 */
export function useSignedIn(): {
  view: AuthView;
  ready: boolean;
  signedIn: boolean;
} {
  const [state, setState] = useState<{ ready: boolean; signedIn: boolean }>(
    () =>
      initialAuthState(
        typeof document === "undefined" ? null : document.cookie,
      ),
  );

  useEffect(() => {
    // Synchronous re-read: the middleware set the cookie on this request, so by
    // the time we mount it is present and correct — no getUser() network wait.
    const flag = parseAuthCookie(document.cookie);
    if (flag !== null) setState({ ready: true, signedIn: flag });

    let unsub: (() => void) | undefined;
    try {
      const supabase = createClient();
      const { data } = supabase.auth.onAuthStateChange((_e, session) =>
        setState({ ready: true, signedIn: !!session?.user }),
      );
      unsub = () => data.subscription.unsubscribe();
      // Validate in the background; only ever promotes to a known state.
      supabase.auth
        .getUser()
        .then(({ data: u }) => setState({ ready: true, signedIn: !!u.user }))
        .catch(() => {
          /* keep whatever the cookie told us; never force signed-out */
        });
    } catch {
      /* supabase unavailable — keep the cookie-derived state */
    }
    return () => unsub?.();
  }, []);

  return {
    view: decideAuthView(state),
    ready: state.ready,
    signedIn: state.signedIn,
  };
}
