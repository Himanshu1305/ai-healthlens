import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieDomainForHost } from "@/lib/auth/cookie-domain";

/**
 * updateSession — refreshes the Supabase auth token on every request and
 * propagates refreshed cookies onto the response. Returns both the response and
 * the resolved user so the middleware can gate protected routes.
 *
 * All cookie/auth work is wrapped in try/catch: on the Workers runtime a cookie
 * access can behave differently, and we must never crash the request — we log
 * and fall back to an unauthenticated response.
 */
export async function updateSession(
  request: NextRequest,
): Promise<{ response: NextResponse; user: unknown | null; plan: string | null }> {
  let response = NextResponse.next({ request });

  // Scope refreshed auth cookies to the registrable domain so a session set on
  // the apex is readable on `www` and vice versa (see lib/auth/cookie-domain).
  const cookieDomain = cookieDomainForHost(
    request.headers.get("host") ?? request.nextUrl.host,
  );

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value),
            );
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, {
                ...options,
                ...(cookieDomain ? { domain: cookieDomain } : {}),
              }),
            );
          },
        },
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Resolve the plan server-side (Phase 1) so the middleware can stamp the
    // readable plan flag — the header's Pro tag / Admin link never make a
    // client-side auth read (the FIXES3 finding). Only for a signed-in user (an
    // anonymous content-page request pays nothing). Reads the caller's OWN row
    // under RLS; any failure fails closed to `free`.
    let plan: string | null = null;
    if (user) {
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("plan")
          .eq("id", (user as { id: string }).id)
          .maybeSingle();
        plan = (profile as { plan?: string } | null)?.plan ?? "free";
      } catch {
        plan = "free";
      }
    }

    return { response, user, plan };
  } catch (err) {
    console.error(
      "[updateSession] cookie/auth error:",
      (err as Error)?.message,
    );
    return { response, user: null, plan: null };
  }
}
