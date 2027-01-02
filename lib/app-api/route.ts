/**
 * lib/app-api/route.ts — the one door for every /api/app/* address.
 *
 * - Authorization: Bearer <Supabase access token> is REQUIRED and is verified
 *   with Supabase on every call (never just decoded). Cookies are ignored, so
 *   another website can not use a signed-in browser against these addresses.
 * - `consent: true` refuses health-data work until the required consent is on
 *   record. This is checked here, on the server, not only in the app.
 * - `loadOwnReport` answers 404 for anything that is not the caller's report.
 * - Nothing from a request body, report or token is ever logged.
 */
import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";
import { hasCompletedOnboardingConsent } from "@/lib/consent/write";
import { runAsApp } from "@/lib/app-api/context";
import { bearerClient } from "@/lib/app-api/bearer";

/** The app's pages are served inside the phone from this origin (Capacitor). */
const APP_ORIGINS = new Set(["https://localhost"]);
const TOKEN = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function originAllowed(origin: string): boolean {
  if (APP_ORIGINS.has(origin)) return true;
  // Local test runs only; never in a production build.
  return process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

function withCors(request: NextRequest, response: NextResponse): NextResponse {
  const origin = request.headers.get("origin");
  if (origin && originAllowed(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Headers", "authorization, content-type, x-app-lang");
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    response.headers.set("Access-Control-Max-Age", "600");
  }
  response.headers.append("Vary", "Origin");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/** CORS preflight — every app route exports this as OPTIONS. */
export function appOptions(request: NextRequest): NextResponse {
  return withCors(request, new NextResponse(null, { status: 204 }));
}

export const appError = (error: string, status: number) => NextResponse.json({ error }, { status });

export interface AppContext<P> {
  user: User;
  /** Acts as the user; row level security applies. */
  supabase: SupabaseClient;
  service: SupabaseClient;
  lang: "en" | "hi";
  params: P;
}

export function appRoute<P = Record<string, never>>(
  handler: (request: NextRequest, ctx: AppContext<P>) => Promise<NextResponse>,
  options: { consent?: boolean } = {},
) {
  return async (request: NextRequest, route: { params: Promise<P> }): Promise<NextResponse> => {
    try {
      const token = TOKEN.exec(request.headers.get("authorization") ?? "")?.[1];
      if (!token) return withCors(request, appError("unauthenticated", 401));
      const supabase = bearerClient(token);
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data.user) return withCors(request, appError("unauthenticated", 401));
      const user = data.user;
      if (options.consent && !(await hasCompletedOnboardingConsent(supabase, user.id))) {
        return withCors(request, appError("consent_required", 403));
      }
      const lang = request.headers.get("x-app-lang") === "hi" ? "hi" : "en";
      const params = ((await route?.params) ?? {}) as P;
      const response = await runAsApp({ token, lang }, () =>
        handler(request, { user, supabase, service: createServiceClient(), lang, params }),
      );
      return withCors(request, response);
    } catch (err) {
      console.error(`[app-api] ${request.method} failed: ${(err as Error)?.name ?? "error"}`);
      return withCors(request, appError("server_error", 500));
    }
  };
}

/** The caller's own report, or null (wrong id, someone else's, or a guest's). */
export async function loadOwnReport<T extends { owner_id: string | null }>(
  service: SupabaseClient,
  userId: string,
  reportId: string,
  columns: string,
): Promise<T | null> {
  if (!UUID_RE.test(reportId)) return null;
  const { data, error } = await service.from("reports").select(columns).eq("id", reportId).maybeSingle();
  if (error) throw new Error("report lookup failed");
  const report = data as unknown as T | null;
  return report && report.owner_id === userId ? report : null;
}
