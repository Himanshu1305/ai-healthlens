import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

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
): Promise<{ response: NextResponse; user: unknown | null }> {
  let response = NextResponse.next({ request });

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
              response.cookies.set(name, value, options),
            );
          },
        },
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    return { response, user };
  } catch (err) {
    console.error(
      "[updateSession] cookie/auth error:",
      (err as Error)?.message,
    );
    return { response, user: null };
  }
}
