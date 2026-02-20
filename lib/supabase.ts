/**
 * Supabase client for browser-side auth only.
 *
 * We use Supabase Auth to sign in/sign up; the JWT is then sent to our backend
 * in the Authorization header. The backend validates the JWT with SUPABASE_JWT_SECRET
 * and does not use Supabase's database. User records are stored in our own DB (MongoDB).
 *
 * JWT storage: Supabase JS client stores the session in localStorage by default.
 * We read the access_token from the session and pass it to our API client (axios).
 * No need to manually persist the JWT—Supabase handles refresh and storage.
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Auth will not work."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Get the current session's JWT for use with our backend.
 * Returns null if not logged in or session expired.
 */
export async function getSessionToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}
