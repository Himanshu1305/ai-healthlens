import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isProtectedPath } from "@/lib/auth/routes";
import { consentGateTarget } from "@/lib/auth/consent-gate";
import { cookieDomainForHost } from "@/lib/auth/cookie-domain";
import { AUTH_COOKIE } from "@/lib/auth/auth-cookie";
import { PLAN_COOKIE } from "@/lib/auth/plan-cookie";
import { isHomeLang } from "@/lib/i18n/home-lang";
import { LANG_COOKIE } from "@/lib/i18n/lang-cookie";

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

/**
 * GSC FIX #2 — noindex on non-standard ports (:2096 / :2083 dev/staging).
 *
 * Google crawled dev/staging environments running on ports 2096 and 2083,
 * accumulating hundreds of wasted impressions (e.g. :2096/parameters/hemoglobin
 * had 675 impressions, diluting ranking signals for the canonical URLs).
 *
 * These environments are NOT real production pages — add X-Robots-Tag: noindex
 * and serve a 200 with that header so Googlebot immediately de-indexes them on
 * next crawl. A 410 Gone would be ideal but these servers aren't ours to modify;
 * when the middleware does run on those ports (the Worker proxies both), we at
 * least stamp noindex on the response.
 */
const STANDARD_PORTS = new Set(["", "80", "443"]);

function isNonStandardPort(request: NextRequest): boolean {
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const port = host.split(":")[1] ?? "";
  return !STANDARD_PORTS.has(port);
}

/**
 * Canonical host — ONE permanent redirect to https://readmyreport.com<path>.
 *
 * Jan 2027: Search Console listed 551 "Redirect error" URLs. The old www → apex
 * redirect kept the port, so https://www.readmyreport.com:2083/x went to
 * https://readmyreport.com:2083/x, which does not load. Now www AND any
 * non-standard port go straight to the clean address in a single hop.
 * Only on the real production domain (never workers.dev / localhost).
 */
export function canonicalHostTarget(rawHost: string, pathAndQuery: string): string | null {
  const [hostname, port = ""] = rawHost.toLowerCase().split(":");
  if (!/(^|\.)readmyreport\.com$/.test(hostname)) return null;
  const isWww = hostname.startsWith("www.");
  if (!isWww && STANDARD_PORTS.has(port)) return null;
  return `https://readmyreport.com${pathAndQuery}`;
}

function canonicalHostRedirect(request: NextRequest): NextResponse | null {
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const to = canonicalHostTarget(host, request.nextUrl.pathname + request.nextUrl.search);
  return to ? NextResponse.redirect(to, { status: 301 }) : null;
}

/** 301 to the same URL without Unicode private-use characters (U+E000–U+F8FF), or null. */
function stripPrivateUseChars(request: NextRequest): NextResponse | null {
  let path: string;
  try {
    path = decodeURIComponent(request.nextUrl.pathname);
  } catch {
    return null;
  }
  if (!/[\uE000-\uF8FF]/.test(path)) return null;
  const url = request.nextUrl.clone();
  url.pathname = path.replace(/[\uE000-\uF8FF]/g, "") || "/";
  return NextResponse.redirect(url, 301);
}

/**
 * Dec 2026 — someone who chose a language before and opens "/" goes to that
 * language's homepage. Only with the cookie (crawlers have none, so "/" stays
 * the English page for them). Never cached: the answer depends on the cookie.
 */
function savedLanguageRedirect(request: NextRequest): NextResponse | null {
  if (request.nextUrl.pathname !== "/") return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const lang = request.cookies.get(LANG_COOKIE)?.value;
  if (!isHomeLang(lang)) return null;
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}`;
  const redirect = NextResponse.redirect(url, 307);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

export async function middleware(request: NextRequest) {
  // Dec 2026 — Search Console found URLs with invisible private-use characters
  // stuck on the end (e.g. /upload%EE%85%8D…). Strip them with a 301.
  const junkFree = stripPrivateUseChars(request);
  if (junkFree) return junkFree;

  // www / non-standard port → https://readmyreport.com, one hop, before any
  // auth logic so crawlers are bounced cheaply.
  const hostRedir = canonicalHostRedirect(request);
  if (hostRedir) return hostRedir;

  // GSC FIX #2 — stamp noindex on responses from non-standard ports so Google
  // de-indexes dev/staging environments (:2096, :2083) on next crawl.
  const onDevPort = isNonStandardPort(request);

  const langRedirect = savedLanguageRedirect(request);
  if (langRedirect) return langRedirect;

  const { pathname } = request.nextUrl;

  const { response, user, plan, consentComplete } = await updateSession(request);

  if (onDevPort) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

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

  // Consent gate (finding B): a signed-in user who has not recorded the required
  // onboarding consent is sent to /consent before any protected surface — so the
  // consents are PRESENTED on the flow the user actually walks, not only via the
  // unreliable confirmation callback. /consent is not a protected path (no loop).
  const consentTarget = consentGateTarget(pathname, !!user, consentComplete);
  if (consentTarget) {
    const url = request.nextUrl.clone();
    const [path, query] = consentTarget.split("?");
    url.pathname = path;
    url.search = query ? `?${query}` : "";
    const redirect = NextResponse.redirect(url);
    stampAuthCookie(request, redirect, true);
    stampPlanCookie(request, redirect, plan);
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
