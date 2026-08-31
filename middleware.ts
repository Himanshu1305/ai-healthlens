import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isProtectedPath } from "@/lib/auth/routes";
import { cookieDomainForHost } from "@/lib/auth/cookie-domain";
import { AUTH_COOKIE } from "@/lib/auth/auth-cookie";
import { PLAN_COOKIE } from "@/lib/auth/plan-cookie";

/**
 * Stamp the readable signed-in flag (finding 1). The middleware has the
 * authoritative session; the client header reads this cookie synchronously so it
 * never flashes "Sign in" while a network getUser() is in flight. Scoped to the
 * same registrable domain as the session cookie so it survives apex↔www.
 */
function stampAuthCookie(
  request: NextRequest,
  response: NextResponse,
  signedIn: boolean,
): void {
  response.cookies.set(AUTH_COOKIE, signedIn ? "1" : "0", {
    domain: cookieDomainForHost(
      request.headers.get("host") ?? request.nextUrl.host,
    ),
    path: "/",
    sameSite: "lax",
    httpOnly: false, // readable by the client header island — this is the point
    secure: request.nextUrl.protocol === "https:",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/**
 * Stamp the readable plan flag (Phase 1). Same registrable-domain scope and
 * readable (non-httpOnly) shape as the auth flag: the client header paints the
 * Pro badge / Admin link from it synchronously. An empty value (signed out /
 * unknown plan) reads back as free — fail closed.
 */
function stampPlanCookie(
  request: NextRequest,
  response: NextResponse,
  plan: string | null,
): void {
  response.cookies.set(PLAN_COOKIE, plan ?? "", {
    domain: cookieDomainForHost(
      request.headers.get("host") ?? request.nextUrl.host,
    ),
    path: "/",
    sameSite: "lax",
    httpOnly: false, // readable by the client header island — this is the point
    secure: request.nextUrl.protocol === "https:",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function middleware(request: NextRequest) {
  const { response, user, plan } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (isProtectedPath(pathname) && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname); // encodes → next=%2Fdashboard
    const redirect = NextResponse.redirect(url);
    stampAuthCookie(request, redirect, false);
    stampPlanCookie(request, redirect, null);
    return redirect;
  }

  stampAuthCookie(request, response, !!user);
  stampPlanCookie(request, response, user ? plan : null);
  return response;
}

export const config = {
  // Run on everything except API routes (they handle their own auth and can
  // receive large upload bodies), Next internals, and static assets.
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
