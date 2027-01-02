import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { cookieDomainForHost } from "@/lib/auth/cookie-domain";
import { currentAppCall } from "@/lib/app-api/context";
import { bearerClient } from "@/lib/app-api/bearer";

/**
 * Server Supabase client (Server Components, Route Handlers, Server Actions).
 *
 * Cookie operations are wrapped in try/catch: in Server Components the cookie
 * store is read-only (setAll throws) and the OpenNext/Workers runtime can have
 * subtle differences — we log and continue rather than crash. See PROJECT_CONTEXT
 * lesson on OpenNext compatibility.
 */
export async function createClient() {
  // The Android app's own addresses (/api/app/*) run inside an app context that
  // carries an already verified token. Website requests never have one.
  const app = currentAppCall();
  if (app) return bearerClient(app.token);

  const cookieStore = await cookies();

  // Scope auth cookies to the registrable domain (apex + www share the session).
  // Reading the host can't fail the request — fall back to host-only on error.
  let cookieDomain: string | undefined;
  try {
    const h = await headers();
    cookieDomain = cookieDomainForHost(
      h.get("x-forwarded-host") ?? h.get("host"),
    );
  } catch {
    cookieDomain = undefined;
  }

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          try {
            return cookieStore.getAll();
          } catch (err) {
            console.error(
              "[supabase/server] cookie getAll failed:",
              (err as Error)?.message,
            );
            return [];
          }
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, {
                ...options,
                ...(cookieDomain ? { domain: cookieDomain } : {}),
              }),
            );
          } catch (err) {
            // Called from a Server Component (read-only store) — safe to ignore;
            // the session is refreshed by middleware instead.
            console.error(
              "[supabase/server] cookie setAll ignored:",
              (err as Error)?.message,
            );
          }
        },
      },
    },
  );
}

/**
 * Service-role client for privileged, server-only operations (cascade delete,
 * consent version upsert, admin tasks). NEVER expose to the browser.
 */
export function createServiceClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: { getAll: () => [], setAll: () => {} },
    },
  );
}
