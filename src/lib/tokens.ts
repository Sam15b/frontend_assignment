/**
 * JWT storage.
 *
 * - access: memory, mirrored to sessionStorage so a reload in the same tab keeps it
 * - refresh: localStorage (key `sc_refresh`) so the session survives new tabs
 *
 * Trade-off (see README): httpOnly cookies behind a proxy would be safer, but the
 * API lives on another domain (Render) and this is a demo. Short access lifetime +
 * refresh rotation on the backend limit the exposure.
 */

const ACCESS_KEY = "sc_access";
const REFRESH_KEY = "sc_refresh";

let accessToken: string | null = null;

function storage(kind: "session" | "local"): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null; // storage disabled (privacy mode)
  }
}

export function getAccessToken(): string | null {
  accessToken ??= storage("session")?.getItem(ACCESS_KEY) ?? null;
  return accessToken;
}

export function getRefreshToken(): string | null {
  return storage("local")?.getItem(REFRESH_KEY) ?? null;
}

export function setTokens(tokens: { access: string; refresh?: string }) {
  accessToken = tokens.access;
  storage("session")?.setItem(ACCESS_KEY, tokens.access);
  if (tokens.refresh) storage("local")?.setItem(REFRESH_KEY, tokens.refresh);
  notify();
}

export function clearTokens() {
  accessToken = null;
  storage("session")?.removeItem(ACCESS_KEY);
  storage("local")?.removeItem(REFRESH_KEY);
  notify();
}

// ----------------------------------------------------------------------------- subscriptions
// Lets React read "is there a stored session?" with useSyncExternalStore.

const listeners = new Set<() => void>();

export function subscribeTokens(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === REFRESH_KEY) listener(); // login/logout in another tab
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}
