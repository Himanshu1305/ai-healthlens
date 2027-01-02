import { createClient } from "@supabase/supabase-js";
import { SITE, SUPABASE_KEY, SUPABASE_URL } from "./config";
import { vault } from "./native";

/** Same accounts as the website. The session lives only in the encrypted vault. */
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: vault, storageKey: "rmr-session", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" },
});

export type AuthProblem = "wrong" | "unconfirmed" | "exists" | "weak" | "busy" | "offline" | "unknown";

function problem(e: { message?: string; code?: string; status?: number; name?: string }): AuthProblem {
  const m = `${e.code ?? ""} ${e.message ?? ""}`.toLowerCase();
  if (/not.?confirmed/.test(m)) return "unconfirmed";
  if (/invalid.*(credential|login)/.test(m)) return "wrong";
  if (/already|exists/.test(m)) return "exists";
  if (/weak|password should|pwned/.test(m)) return "weak";
  if (e.status === 429 || /rate/.test(m)) return "busy";
  if (/fetch|network/.test(m) || e.name === "AuthRetryableFetchError") return "offline";
  return "unknown";
}

export async function signIn(email: string, password: string): Promise<AuthProblem | null> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  return error ? problem(error) : null;
}

export async function signUp(email: string, password: string): Promise<AuthProblem | null> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: `${SITE}/auth/callback?next=%2Fdashboard` },
  });
  if (error) return problem(error);
  // Supabase hides "already registered" behind an empty identity list.
  if (data.user && data.user.identities?.length === 0) return "exists";
  return null;
}

/** Ends this phone's session only; the website stays signed in. */
export const signOut = () => supabase.auth.signOut({ scope: "local" });
