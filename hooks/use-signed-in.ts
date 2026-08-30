"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  decideAuthView,
  parseAuthCookie,
  type AuthView,
} from "@/lib/auth/auth-cookie";

/**
 * useSignedIn — the header's signed-in state, without racing hydration.
 *
 * The server can't read the readable cookie without opting every page into
 * dynamic rendering (which would break the static content site), so SSR renders
 * the neutral `loading` state. To avoid a hydration mismatch the client's FIRST
 * render must match SSR — so the cookie is read in the mount effect, not the
 * useState initializer. That read is SYNCHRONOUS (the middleware set the cookie
 * on this request — no getUser() network wait), so a signed-in user resolves to
 * the account state on the very first commit after mount, and the "Sign in"
 * fallback is NEVER shown while loading (the loading state is a neutral
 * placeholder). onAuthStateChange keeps it live; errors never force signed-out.
 */
export function useSignedIn(): {
  view: AuthView;
  ready: boolean;
  signedIn: boolean;
} {
  // Start in `loading` on BOTH server and client so hydration matches exactly.
  const [state, setState] = useState<{ ready: boolean; signedIn: boolean }>({
    ready: false,
    signedIn: false,
  });
  const pathname = usePathname();

  // Re-read the readable cookie on EVERY navigation. The header lives in the
  // persistent layout, so after a server-action login the RSC navigation to
  // /dashboard does NOT remount it — a mount-only read would keep the stale
  // pre-login value and show "Sign in" forever (finding 1). The middleware
  // stamps rmr_auth on every request, so re-reading per pathname picks up the
  // signed-in flag as soon as the navigation lands. Never demotes to signed-out
  // on an absent cookie (stays whatever it was) — only a definite 0/1 updates.
  useEffect(() => {
    const flag = parseAuthCookie(document.cookie);
    if (flag !== null) setState({ ready: true, signedIn: flag });
  }, [pathname]);

  useEffect(() => {
    // A definite initial read on mount (covers a first load with no navigation).
    const flag = parseAuthCookie(document.cookie);
    if (flag !== null) setState({ ready: true, signedIn: flag });

    let unsub: (() => void) | undefined;
    try {
      const supabase = createClient();
      // The `rmr_auth` cookie is the AUTHORITATIVE browser-side signal: the
      // Supabase session cookies are httpOnly, so the browser client cannot read
      // them and its INITIAL_SESSION fires with `null` even for a signed-in user.
      // We therefore NEVER demote from an onAuthStateChange event (that would
      // wrongly show "Sign in" — finding 1) and NEVER call the flaky client
      // getUser(). We only react to an EXPLICIT SIGNED_OUT, and let SIGNED_IN /
      // refresh PROMOTE to signed-in. The cookie (set by the server's
      // authoritative getUser / the login action) drives everything else.
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") {
          setState({ ready: true, signedIn: false });
        } else if (session?.user) {
          setState({ ready: true, signedIn: true });
        }
      });
      unsub = () => data.subscription.unsubscribe();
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
