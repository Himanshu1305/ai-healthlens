import { createClient as createSupabase, type SupabaseClient } from "@supabase/supabase-js";

/** A Supabase client acting as the caller (row level security applies). */
export function bearerClient(token: string): SupabaseClient {
  const client = createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  // Shared handlers call getUser() with no argument; here that means this token.
  const getUser = client.auth.getUser.bind(client.auth);
  client.auth.getUser = (jwt?: string) => getUser(jwt ?? token);
  return client;
}
