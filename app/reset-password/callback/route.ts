import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Password-recovery callback. Supabase's reset email links here with a `code`.
 * We exchange it for a session, then send the user to the new-password form.
 * (Kept at /reset-password/callback so it doesn't collide with the
 * /reset-password/confirm page — a segment can't be both a route and a page.)
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? url.origin;

  if (!code) {
    return NextResponse.redirect(new URL("/reset-password?error=invalid", origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/reset-password?error=expired", origin));
  }

  return NextResponse.redirect(new URL("/reset-password/confirm", origin));
}
