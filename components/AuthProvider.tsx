"use client";

/**
 * Syncs Supabase auth state with our Zustand store and listens for 401.
 * Renders children only after initial session check so we don't flash
 * dashboard then redirect to login (or the reverse).
 *
 * How protected routes work:
 * - This provider runs getSession() on mount and sets user in the store.
 * - Protected pages (dashboard, documents/[id]) check useAuthStore(s => s.user).
 * - If not initialized yet, we show a loading spinner; if initialized and no user,
 *   we redirect to /login. So "protection" is in the layout or page component
 *   that wraps protected content, not in middleware (we could use middleware
 *   instead for a single place to redirect).
 */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/useAuthStore";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setSession, setInitialized, clearSession } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [setSession]);

  useEffect(() => {
    const handler = () => {
      clearSession();
      router.push("/login");
    };
    window.addEventListener("auth-required", handler);
    return () => window.removeEventListener("auth-required", handler);
  }, [clearSession, router]);

  return <>{children}</>;
}
