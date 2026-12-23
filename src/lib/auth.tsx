"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { api, setSessionExpiredHandler } from "./api";
import { clearTokens, getRefreshToken, setTokens, subscribeTokens } from "./tokens";
import type { AuthResponse, RegisterInput, User } from "./types";

type AuthStatus = "loading" | "authenticated" | "guest";

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  isAdmin: boolean;
  /** POST /auth/login/ — the backend fires the `login` trigger. */
  login(email: string, password: string): Promise<User>;
  register(data: RegisterInput): Promise<User>;
  /** POST /auth/logout/ first (backend fires `logout`), then clear local state. */
  logout(): Promise<void>;
  /** GET /auth/me/ — also marks the user as active for inactivity triggers. */
  refreshUser(): Promise<User | null>;
  setUser(user: User): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
export const ME_KEY = ["me"] as const;

/** Re-check /auth/me/ on window focus at most this often (keeps last_seen fresh). */
const ME_STALE_MS = 5 * 60_000;

/** true / false in the browser; null while prerendering and hydrating (unknown). */
function useHasSession(): boolean | null {
  return useSyncExternalStore(
    subscribeTokens,
    () => getRefreshToken() !== null,
    () => null,
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const hasSession = useHasSession();

  const me = useQuery({
    queryKey: ME_KEY,
    queryFn: () => api<User>("/auth/me/"),
    enabled: hasSession === true,
    staleTime: ME_STALE_MS,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const user = hasSession ? (me.data ?? null) : null;
  let status: AuthStatus;
  if (hasSession === null) status = "loading";
  else if (!hasSession) status = "guest";
  else if (user) status = "authenticated";
  else status = me.isError ? "guest" : "loading";

  const becomeGuest = useCallback(() => {
    clearTokens();
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      becomeGuest();
      const here = window.location.pathname + window.location.search;
      if (!here.startsWith("/login")) router.replace(`/login?next=${encodeURIComponent(here)}`);
    });
    return () => setSessionExpiredHandler(null);
  }, [becomeGuest, router]);

  const acceptSession = useCallback(
    (data: AuthResponse) => {
      queryClient.clear();
      queryClient.setQueryData(ME_KEY, data.user); // before the token flips `enabled`
      setTokens(data);
      return data.user;
    },
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string) =>
      acceptSession(
        await api<AuthResponse>("/auth/login/", {
          method: "POST",
          auth: false,
          json: { email, password },
        }),
      ),
    [acceptSession],
  );

  const register = useCallback(
    async (data: RegisterInput) =>
      acceptSession(
        await api<AuthResponse>("/auth/register/", { method: "POST", auth: false, json: data }),
      ),
    [acceptSession],
  );

  const logout = useCallback(async () => {
    try {
      // While the token is still valid, so the backend can fire `logout`. The body is
      // built per attempt: if the access token has expired, api() refreshes first,
      // which rotates (and blacklists) the old refresh token, so the retry must send
      // the new one or the backend ignores the logout and no goodbye is sent.
      if (getRefreshToken()) {
        await api<void>("/auth/logout/", {
          method: "POST",
          json: () => ({ refresh: getRefreshToken() }),
        });
      }
    } finally {
      // OneSignal stays linked on purpose: goodbye and "we miss you" pushes still arrive.
      becomeGuest();
    }
  }, [becomeGuest]);

  const refreshUser = useCallback(async () => {
    if (!getRefreshToken()) return null;
    return queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: () => api<User>("/auth/me/") });
  }, [queryClient]);

  const setUser = useCallback(
    (next: User) => queryClient.setQueryData(ME_KEY, next),
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAdmin: Boolean(user?.is_staff),
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, status, login, register, logout, refreshUser, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
