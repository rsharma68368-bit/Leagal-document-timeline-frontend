/**
 * Auth state with Zustand.
 *
 * Why Zustand:
 * - Minimal boilerplate; no providers wrapping the tree.
 * - We only need: session (user + token), setSession, clearSession, and a way to
 *   know "is initialized" so we don't flash login before we've checked the session.
 * - Selectors (e.g. useAuthStore(s => s.user)) prevent unnecessary re-renders:
 *   only components that use the selected slice re-render when that slice changes.
 *
 * JWT storage: We do NOT store the JWT in Zustand. Supabase stores the session
 * (including access_token) in localStorage. We only store a minimal "user" shape
 * and isAuthenticated for quick UI checks. The actual token is read in api.ts
 * via getSessionToken() from Supabase. This keeps a single source of truth for
 * the token and avoids syncing token expiry with our store.
 */

import { create } from "zustand";
import type { User } from "@supabase/supabase-js";

interface AuthState {
  /** Set after first session check; prevents flash of wrong route */
  isInitialized: boolean;
  /** Supabase user (email, id); null when signed out */
  user: User | null;
  /** Set to true after we've run getSession() once */
  setInitialized: (value: boolean) => void;
  setSession: (user: User | null) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isInitialized: false,
  user: null,
  setInitialized: (value) => set({ isInitialized: value }),
  setSession: (user) => set({ user, isInitialized: true }),
  clearSession: () => set({ user: null }),
}));
